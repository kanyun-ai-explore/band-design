import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Icon } from "../icon";
/**
 * 栏缝：两栏之间那道可以拖的缝。平时只是空白；指针进来，在指针那一行浮起一颗小胶囊，
 * 按下变墨色拉长，拖过头变成一颗带方向的小圆（松手就收起）。触屏上缝宽 16、胶囊常驻。
 *
 * 行为按 WAI-ARIA 的 window splitter 写（`role="separator"` 可聚焦）：@ui-sdk/react 没有分隔条，所以这里自己写，
 * 只管「缝」：宽度存在哪（`pane-width.ts`）、栏怎么用这个宽度（各页自己的 CSS）都不在这里。
 * 拖动时不重渲染：位置直接走回调改 CSS 变量，页面自己重排；状态（按下、过头、吸住）写在元素的 data 属性上。
 */
import { withImeGuard } from "../ime";
import "./gutter.css";
import {
  PANES,
  type PaneId,
  cancelPanePreview,
  resetPaneWidth,
  setPaneWidth,
  usePaneWidth,
} from "./pane-width";

export interface GutterProps {
  /** 读屏名，写这条缝调的是哪一栏（「对话栏宽度」）。 */
  label: string;
  value: number;
  min: number;
  max: number;
  def: number;
  /** 拖到比它窄就算收起；不写这一栏没有收起。 */
  fold?: number;
  /** 栏在缝的哪一边：`start`（缝左边的栏，往右拖变宽）或 `end`（缝右边的栏，往左拖变宽）。 */
  side: "start" | "end";
  /**
   * 栏现在收着（只剩竖栏）：往外拖过 `fold` 展开，键盘 ← → / Enter 展开。
   * @default false
   */
  collapsed?: boolean;
  /** 拖动途中 `commit: false`，松手、按键、双击 `commit: true`。 */
  onChange: (width: number, commit: boolean) => void;
  /** 撤回途中的预览（折叠结束、卸载、pointercancel）：不提交；不写时退回 `onChange(起始宽, false)`。 */
  onCancel?: () => void;
  /** 双击：回默认。不写时 `onChange(def, true)`。 */
  onReset?: () => void;
  onFold?: () => void;
  onExpand?: () => void;
  /** 拖过头 / 退回来：使用处给栏内容淡到 .38。 */
  onFolding?: (folding: boolean) => void;
  /** 此刻放得下的最大宽度（按容器收）；返回值会截在 `max` 内。缝的父元素是容器。 */
  maxOf?: (container: HTMLElement) => number;
  className?: string;
}

const SNAP = 6;
const STEP = 16;
const STEP_BIG = 64;

export function Gutter({
  label,
  value,
  min,
  max,
  def,
  fold,
  side,
  collapsed = false,
  onChange,
  onCancel,
  onReset,
  onFold,
  onExpand,
  onFolding,
  maxOf,
  className,
}: GutterProps) {
  const el = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    w: number;
    snapped: boolean;
    folding: boolean;
    /** 只管让 `onExpand` 在一次拖动里触发一次；不参与提交判据（提交只看宽度有没有真改）。 */
    expanded: boolean;
    /** 按下时已提交的宽度：过头收起、没动过时用它还原，不让预览值留在内存里。 */
    start: number;
    last: number;
  } | null>(null);
  const [limit, setLimit] = useState(max);
  // 屏幕上实际的宽度：记下的宽度大于容器此刻放得下的，显示的是上限。拖动、按键都从这里起算，
  // 只有真改了宽才提交，别把容器压出来的上限当成用户的意图写回去
  const shown = Math.max(min, Math.min(limit, value));
  const dir = side === "start" ? 1 : -1;

  const measure = useCallback((): number => {
    const parent = el.current?.parentElement;
    if (!parent || !maxOf) return max;
    const v = maxOf(parent);
    // 量不到（测试环境、还没排版）就用静态上限；放得下的也不低于 min
    return Number.isFinite(v) && v > 0 ? Math.max(min, Math.min(max, Math.floor(v))) : max;
  }, [maxOf, max, min]);

  useLayoutEffect(() => {
    setLimit(measure());
    const parent = el.current?.parentElement;
    if (!parent || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setLimit(measure()));
    ro.observe(parent);
    return () => ro.disconnect();
  }, [measure]);

  const follow = (e: PointerEvent) => {
    const g = el.current;
    if (!g) return;
    const r = g.getBoundingClientRect();
    const y = Math.max(30, Math.min(r.height - 30, e.clientY - r.top));
    if (Number.isFinite(y)) g.style.setProperty("--cy", `${y}px`);
  };

  // 撤回途中的预览并结束这一栏的预览态（没动过也无妨：回到存储里的值）
  const cancelPreview = (d: { start: number; last: number }) => {
    if (onCancel) onCancel();
    else if (d.last !== d.start) onChange(d.start, false);
  };

  // 结束一次拖动的共同收尾：清拖动态与整页的拖动类，释放指针捕获（卸载时没有元素与事件）
  const resetDrag = (g?: HTMLDivElement | null, e?: PointerEvent) => {
    drag.current = null;
    if (g) {
      delete g.dataset.active;
      delete g.dataset.fold;
      delete g.dataset.tick;
      if (e && g.hasPointerCapture?.(e.pointerId)) g.releasePointerCapture(e.pointerId);
    }
    document.documentElement.classList.remove("band-gutter-dragging");
  };

  const end = (e: PointerEvent) => {
    const g = el.current;
    const d = drag.current;
    if (!g || !d) return;
    resetDrag(g, e);
    if (d.folding) {
      // 只收起：拖动途中预览过的宽度撤回，展开时用的还是原来记的
      cancelPreview(d);
      onFolding?.(false);
      onFold?.();
    } else if (d.last !== d.start) {
      onChange(d.last, true);
    } else {
      // 净零（拖出去又拖回起点）：没有要提交的，但途中预览过，要把这一栏的预览态结束掉
      cancelPreview(d);
    }
  };

  // 拖动被系统打断（触屏手势接管等）：不是用户松手，撤回预览、不提交，折叠态也不收起
  const cancel = (e: PointerEvent) => {
    const g = el.current;
    const d = drag.current;
    if (!g || !d) return;
    resetDrag(g, e);
    cancelPreview(d);
    if (d.folding) onFolding?.(false);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const g = el.current;
    if (!g) return;
    e.preventDefault();
    g.setPointerCapture?.(e.pointerId);
    drag.current = {
      x: e.clientX,
      w: collapsed ? 0 : shown,
      snapped: false,
      folding: false,
      expanded: false,
      start: shown,
      last: shown,
    };
    g.dataset.active = "";
    document.documentElement.classList.add("band-gutter-dragging");
    follow(e);
  };

  const onPointerMove = (e: PointerEvent) => {
    follow(e);
    const d = drag.current;
    const g = el.current;
    if (!d || !g) return;
    let v = d.w + dir * (e.clientX - d.x);
    if (fold !== undefined && v < fold) {
      // 拖过头：宽度停在下限、内容变淡，松手收起。收着开始拖的话只是还没拖够，不算
      if (!d.folding && !collapsed) {
        d.folding = true;
        g.dataset.fold = "";
        onFolding?.(true);
      }
      return;
    }
    if (d.folding) {
      d.folding = false;
      delete g.dataset.fold;
      onFolding?.(false);
    }
    if (collapsed && !d.expanded) {
      d.expanded = true;
      onExpand?.();
    }
    // 容器放不下可调的区间（上限被收到下限）：拖动不改任何东西，免得把记下的宽度截成下限存回去
    if (limit <= min) return;
    v = Math.max(min, Math.min(limit, v));
    // 默认宽在可调区间之外（容器压得比默认宽还窄）就不吸，免得吸附又突破刚夹好的上限
    if (def <= limit && Math.abs(v - def) <= SNAP) {
      v = def;
      if (!d.snapped) {
        d.snapped = true;
        g.dataset.tick = "";
        // 重新触发那一下弹
        void g.offsetWidth;
      }
    } else if (d.snapped) {
      d.snapped = false;
      delete g.dataset.tick;
    }
    d.last = Math.round(v);
    onChange(d.last, false);
  };

  const onKeyDown = withImeGuard((e: KeyboardEvent) => {
    const step = e.shiftKey ? STEP_BIG : STEP;
    const grow = (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0) * dir;
    const roomless = limit <= min;
    if (grow !== 0) {
      e.preventDefault();
      if (collapsed) {
        if (grow > 0) onExpand?.();
        return;
      }
      if (roomless) return;
      const next = Math.max(min, Math.min(limit, shown + grow * step));
      if (next !== shown) onChange(next, true);
    } else if (e.key === "Home") {
      e.preventDefault();
      if (collapsed) onExpand?.();
      if (!roomless && min !== shown) onChange(min, true);
    } else if (e.key === "End") {
      e.preventDefault();
      if (collapsed) onExpand?.();
      if (!roomless && limit !== shown) onChange(limit, true);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (collapsed) onExpand?.();
      else onFold?.();
    }
  });

  const onDoubleClick = () => {
    if (collapsed) onExpand?.();
    if (onReset) onReset();
    else onChange(def, true);
    const g = el.current;
    if (g) {
      g.dataset.tick = "";
      void g.offsetWidth;
      setTimeout(() => delete g.dataset.tick, 400);
    }
  };

  // 卸载时若还在拖（Esc 关了弹窗、栏被页面换掉）：撤回途中预览的宽度，再把整页的拖动态撤掉
  const undo = useRef<() => void>(() => {});
  undo.current = () => {
    const d = drag.current;
    if (!d) return;
    resetDrag(el.current);
    cancelPreview(d);
    if (d.folding) onFolding?.(false);
  };
  useEffect(() => () => undo.current(), []);

  // 收起时箭头指向展开的方向：栏在缝左边（start），展开 = 向右
  const towardsFold = side === "start" ? ChevronLeft : ChevronRight;
  const towardsOpen = side === "start" ? ChevronRight : ChevronLeft;

  return (
    <div
      ref={el}
      className={className ? `band-gutter ${className}` : "band-gutter"}
      // biome-ignore lint/a11y/useSemanticElements: window splitter 的标准写法是 role="separator" 加 tabindex，<hr> 不能聚焦
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={collapsed ? 0 : shown}
      aria-valuemin={min}
      aria-valuemax={limit}
      aria-valuetext={collapsed ? "已收起" : `${shown} 像素`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={cancel}
      onDoubleClick={onDoubleClick}
      onKeyDown={onKeyDown}
    >
      <span className="band-gutter-cap" aria-hidden="true">
        <Icon icon={collapsed ? towardsOpen : towardsFold} />
      </span>
    </div>
  );
}

export interface PaneGutterProps
  extends Pick<
    GutterProps,
    "label" | "side" | "collapsed" | "onFold" | "onExpand" | "onFolding" | "maxOf" | "className"
  > {
  pane: PaneId;
}

/** 绑定到栏宽记录（`pane-width.ts`）的栏缝：栏页面直接用它。没写 `onFold` 的栏不收起。 */
export function PaneGutter({ pane, onFold, ...rest }: PaneGutterProps) {
  const spec = PANES[pane];
  const value = usePaneWidth(pane);
  return (
    <Gutter
      {...rest}
      value={value}
      min={spec.min}
      max={spec.max}
      def={spec.def}
      {...(onFold && spec.fold !== undefined ? { fold: spec.fold, onFold } : {})}
      onChange={(w, commit) => setPaneWidth(pane, w, commit)}
      onCancel={() => cancelPanePreview(pane)}
      onReset={() => resetPaneWidth(pane)}
    />
  );
}
