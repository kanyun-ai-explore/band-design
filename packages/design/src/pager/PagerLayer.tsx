/**
 * 手机全屏播放层的翻页层（更新页「播放本次更新」、年度回顾共用）：
 * 窄屏（调用方按 plugin-sdk 的 `NARROW_QUERY` 判，经 `narrow` 传入）上把「上一屏 / 下一屏」两个按钮铺成透明点按区（左 34% / 右 66%），
 * 加左右滑动、按住暂停、位置提示，并在播放层上拦下安卓长按系统菜单（链接与按钮除外）；
 * 宽屏照旧画两侧的圆形翻页按钮。dialog、自动播放计时与键盘由使用方管理，这里只管翻页与手势。
 * 屏内容放进 children：窄屏上它不接点按（`pointer-events: none`），其中 a / button 恢复，点在文字上也能翻页。
 * 样式见 `./pager.css`，手势判定与常量见 `./gesture`。
 */
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { Icon } from "../icon";
import { HOLD_TO_PAUSE_MS, TAP_SLOP_PX, clampIndex, classifySwipe } from "./gesture";
import "./pager.css";

export interface PagerLayerProps {
  /** 是不是窄屏（手机、粗指针）：调用方用 plugin-sdk 的 `isNarrow` / `narrowMedia` 给，判据只有那一份；本件在 `components` 子路径上不能 import 协议包根入口。 */
  narrow: boolean;
  /** 当前屏，从 0 数。 */
  index: number;
  /** 一共几屏。 */
  count: number;
  /** 翻到哪一屏（已夹在范围内）。 */
  onGo: (next: number) => void;
  /** 自动播放是不是暂停着；按住暂停与松开继续经 `onPausedChange` 回写。 */
  paused: boolean;
  onPausedChange: (paused: boolean) => void;
  /** 第一屏页脚右侧的操作提示，翻页后隐藏；不传不显示。 */
  hint?: string;
  /** 两个翻页按钮的读屏名称，缺省「上一屏」「下一屏」。 */
  ariaLabels?: { prev: string; next: string };
  /** 结束页：窄屏上移除右侧点按区，左侧只留窄边，按钮之间的空白不会误触。 */
  endGuard?: boolean;
  className?: string;
  children?: ReactNode;
}

/** 点在链接与按钮上（翻页点按区除外）：执行它们自己的动作，不翻页、不拦长按菜单。 */
function onOwnControl(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const el = target.closest("a[href], button");
  return el !== null && !el.classList.contains("band-pager-zone");
}

export function PagerLayer({
  narrow,
  index,
  count,
  onGo,
  paused,
  onPausedChange,
  hint,
  ariaLabels = { prev: "上一屏", next: "下一屏" },
  endGuard = false,
  className,
  children,
}: PagerLayerProps) {
  const [holding, setHolding] = useState(false);
  const press = useRef<{
    x: number;
    y: number;
    timer: ReturnType<typeof setTimeout> | undefined;
    held: boolean;
    pausedByUs: boolean;
  } | null>(null);
  const swallowClick = useRef(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const onPausedRef = useRef(onPausedChange);
  onPausedRef.current = onPausedChange;

  const stopWatch = useRef<(() => void) | null>(null);

  const endPress = () => {
    stopWatch.current?.();
    stopWatch.current = null;
    const p = press.current;
    if (!p) return null;
    if (p.timer) clearTimeout(p.timer);
    press.current = null;
    if (p.held) {
      setHolding(false);
      if (p.pausedByUs) onPausedRef.current(false);
    }
    return p;
  };

  // 换屏（键盘、自动播放到下一屏）与卸载都要结束进行中的按住：计时器、压暗、暂停都不残留
  const endPressRef = useRef(endPress);
  endPressRef.current = endPress;
  // biome-ignore lint/correctness/useExhaustiveDependencies: index 变了就是换屏，要结束按住
  useEffect(() => () => void endPressRef.current(), [index]);

  const go = (next: number) => onGo(clampIndex(next, count));

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!narrow || (e.pointerType === "mouse" && e.button !== 0) || onOwnControl(e.target)) return;
    endPress();
    const p = {
      x: e.clientX,
      y: e.clientY,
      timer: undefined as ReturnType<typeof setTimeout> | undefined,
      held: false,
      pausedByUs: false,
    };
    p.timer = setTimeout(() => {
      p.held = true;
      p.pausedByUs = !pausedRef.current;
      setHolding(true);
      if (p.pausedByUs) onPausedRef.current(true);
    }, HOLD_TO_PAUSE_MS);
    press.current = p;
    // 松手可能发生在翻页层之外（鼠标拖出去、手指滑出窗口）或窗口失焦：用窗口级监听兜底，临时暂停一定会结束
    const end = () => void endPress();
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    window.addEventListener("blur", end);
    stopWatch.current = () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("blur", end);
    };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (!p || p.held) return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > TAP_SLOP_PX && p.timer) {
      clearTimeout(p.timer);
      p.timer = undefined;
    }
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = endPress();
    if (!p) return;
    const swipe = classifySwipe(e.clientX - p.x, e.clientY - p.y);
    if (p.held || swipe) {
      // 按住或滑动之后浏览器还会补发一次 click：吞掉，免得多翻一屏
      swallowClick.current = true;
      setTimeout(() => {
        swallowClick.current = false;
      }, 0);
    }
    if (swipe === "next") go(index + 1);
    else if (swipe === "prev") go(index - 1);
  };

  const zoneClick = (next: number, off: boolean) => () => {
    if (swallowClick.current || off) return;
    go(next);
  };

  const first = index === 0;
  const last = index === count - 1;
  // 首尾只标 aria-disabled、不用 disabled：按钮留在原处，键盘焦点不会因翻到头尾而掉出播放层。
  // 窄屏结束页的右侧点按区同样标成不可用（`endGuard`），空白处点按不会误翻。
  const prevOff = first;
  const nextOff = last || (narrow && endGuard);

  return (
    <div
      className={`band-pager${narrow ? " is-narrow" : ""}${holding ? " is-holding" : ""}${endGuard ? " is-end" : ""}${className ? ` ${className}` : ""}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => endPress()}
      onContextMenu={(e) => {
        if (narrow && !onOwnControl(e.target)) e.preventDefault();
      }}
    >
      <div className="band-pager-body">{children}</div>
      <button
        type="button"
        className={`band-pager-zone is-prev${prevOff ? " is-off" : ""}`}
        aria-label={ariaLabels.prev}
        aria-disabled={prevOff}
        onClick={zoneClick(index - 1, prevOff)}
      >
        <Icon icon={ChevronLeft} size={20} />
      </button>
      <button
        type="button"
        className={`band-pager-zone is-next${nextOff ? " is-off" : ""}`}
        aria-label={ariaLabels.next}
        aria-disabled={nextOff}
        onClick={zoneClick(index + 1, nextOff)}
      >
        <Icon icon={ChevronRight} size={20} />
      </button>
      {narrow ? (
        <div className="band-pager-foot" aria-hidden="true">
          <span>
            {index + 1} / {count}
          </span>
          {first && hint ? <span className="band-pager-hint">{hint}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
