// 项目页示意图：按真实像素摆出外壳侧栏、项目头、三栏、回合栏，在几个场景之间移动，演示布局怎么换、
// 屏幕变窄时怎么让位。每两小节换一个场景；点场景按钮停在那一个，再点播放接着走。
// 访客开了「减少动态效果」时不自动换、块不做过渡。
// React 版，原件是旧 VitePress 站的 LayoutMorph.vue，渲染出的文字与它逐字一致。
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type Block, type BlockId, LEGEND, SCENES, type Scene } from "./layout-scenes";
import { BEAT, useInView, usePaused, useReduced } from "./motion";
import "./layout-morph.css";

/** 类名都带 `ds-lm-` 前缀（全局样式里 .main、.card、.seg 这类名字已被占用）。 */
const k = (names: string) =>
  names
    .split(" ")
    .filter(Boolean)
    .map((n) => `ds-lm-${n}`)
    .join(" ");

const STAGE_W = 1440;
const STAGE_H = 900;
const ORDER: BlockId[] = [
  "side",
  "mhead",
  "head",
  "seg",
  "left",
  "center",
  "top",
  "right",
  "turn",
  "scrim",
];
// 抽屉压在遮罩上面
const Z: Partial<Record<BlockId, number>> = { scrim: 5, side: 6, top: 3 };
const LABEL: Partial<Record<BlockId, string>> = {
  side: "侧栏",
  head: "项目头",
  left: "左栏",
  center: "主区",
  right: "右栏",
  top: "流程条",
  turn: "回合栏",
  seg: "分段切换",
};
const TABS = ["流程", "产物", "意见"];

export function LayoutMorph({
  only,
  start,
  legend = true,
}: {
  only?: string[];
  start?: string;
  legend?: boolean;
}) {
  const onlyKey = only?.join("\n");
  // biome-ignore lint/correctness/useExhaustiveDependencies: 按内容比较，父组件每次传新数组也不重算
  const scenes = useMemo(
    () => (only ? SCENES.filter((s) => only.includes(s.id)) : SCENES),
    [onlyKey],
  );
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      scenes.findIndex((s) => s.id === start),
    ),
  );
  const scene = (scenes[index] ?? SCENES[0]) as Scene;
  const [held, setHeld] = useState(false);
  const paused = usePaused();
  const reduced = useReduced();

  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(STAGE_W * 0.6);
  const scale = width / STAGE_W;
  const { visible } = useInView(wrap, 0.25);

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const running = visible && !paused && !reduced && !held && scenes.length > 1;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % scenes.length), BEAT * 8);
    return () => clearInterval(t);
  }, [running, scenes.length]);

  function pick(i: number) {
    setIndex(i);
    setHeld(true);
  }

  const frame = {
    ...scene.frame,
    x: (STAGE_W - scene.frame.w) / 2,
    y: (STAGE_H - scene.frame.h) / 2,
  };
  // 每一块：看得见时用场景里的位置；收起时留在上一次的位置淡出，下次出现时不会从角落飞进来
  const lastRef = useRef(new Map<BlockId, Block>());
  const last = useMemo(() => {
    const next = new Map(lastRef.current);
    for (const id of ORDER) {
      const b = scene.blocks[id];
      if (b) next.set(id, b);
    }
    lastRef.current = next;
    return next;
  }, [scene]);
  const blocks = ORDER.map((id) => {
    const b = scene.blocks[id];
    return { id, on: Boolean(b), b: b ?? last.get(id) };
  }).filter((x): x is { id: BlockId; on: boolean; b: Block } => x.b !== undefined);
  const shown = new Set<string>(Object.keys(scene.blocks));

  const rootCls = ["ds-lm", scale < 0.42 && k("small"), reduced && k("still")]
    .filter(Boolean)
    .join(" ");

  return (
    <figure className={rootCls}>
      {legend && (
        <div className={k("legend")} aria-hidden="true">
          {LEGEND.map((l) => (
            <span key={l.id} className={k(`key ${shown.has(l.id) ? "on" : ""}`)}>
              {l.label}
            </span>
          ))}
        </div>
      )}
      <div ref={wrap} className={k("wrap")} style={{ height: `${STAGE_H * scale}px` }}>
        <div className={k("stage")} style={{ transform: `scale(${scale})` }} aria-hidden="true">
          <div
            className={k(`frame ${frame.phone ? "phone" : ""}`)}
            style={{
              left: `${frame.x}px`,
              top: `${frame.y}px`,
              width: `${frame.w}px`,
              height: `${frame.h}px`,
            }}
          >
            <div
              className={k(`paper ${frame.phone || !shown.has("side") ? "flat" : ""}`)}
              style={
                frame.phone
                  ? { left: 0, top: 0, right: 0, bottom: 0 }
                  : shown.has("side")
                    ? {}
                    : { left: "12px" }
              }
            />
            {blocks.map((x) => (
              <div
                key={x.id}
                className={k(`blk k-${x.b.kind} ${x.on ? "" : "off"}`)}
                data-id={x.id}
                style={{
                  left: `${x.b.x}px`,
                  top: `${x.b.y}px`,
                  width: `${x.b.w}px`,
                  height: `${x.b.h}px`,
                  zIndex: Z[x.id] ?? 1,
                }}
              >
                <Swap swapKey={x.b.kind + (x.b.pick ?? "")}>
                  <BlockBody b={x.b} low={shown.has("top")} />
                </Swap>
                {LABEL[x.id] && x.b.kind !== "scrim" && (
                  <span className={k("tag-l")}>
                    {LABEL[x.id]}
                    {x.b.dim && <b> · {x.b.dim}</b>}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <figcaption>
        <p className={k("cap-t")} aria-live={held ? "polite" : "off"}>
          {scene.caption}
        </p>
        {scenes.length > 1 && (
          <div className={k("ctl")}>
            {/* biome-ignore lint/a11y/useSemanticElements: 照搬原版的按钮组，不是表单字段组 */}
            <div className={k("tabs-row")} role="group" aria-label="场景">
              {scenes.map((s, i) => (
                <button key={s.id} type="button" aria-pressed={i === index} onClick={() => pick(i)}>
                  {s.tab}
                </button>
              ))}
            </div>
            {!reduced && (
              <button
                type="button"
                className={k("play")}
                disabled={paused}
                title={paused ? "全站动效已暂停" : undefined}
                aria-label={held || paused ? "接着播放" : "停在这一个"}
                onClick={() => setHeld((h) => !h)}
              >
                {held || paused ? (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M5 3.5v9l7.5-4.5z" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M5 3.5h2v9H5zM9.5 3.5h2v9h-2z" />
                  </svg>
                )}
              </button>
            )}
          </div>
        )}
      </figcaption>
    </figure>
  );
}

type Phase = "idle" | "enter-from" | "enter";

/** 过渡时长：取元素算出来的 transition-duration + delay 里最长的一项（毫秒）。 */
function transitionMs(el: Element | null): number {
  if (!el) return 0;
  const cs = getComputedStyle(el);
  const secs = (v: string) => v.split(",").map((s) => Number.parseFloat(s) || 0);
  const d = secs(cs.transitionDuration);
  const l = secs(cs.transitionDelay);
  return Math.max(0, ...d.map((x, i) => (x + (l[i % l.length] ?? 0)) * 1000));
}

/**
 * 块里的内容换了种类时先淡出旧的、再淡入新的（Vue `<Transition mode="out-in">` 的做法）。
 * 淡出期间画的是上一次提交的内容，不跟着新的块走；首次出现不做入场。
 */
function Swap({ swapKey, children }: { swapKey: string; children: ReactNode }) {
  const [shownKey, setShownKey] = useState(swapKey);
  const [phase, setPhase] = useState<Phase>("idle");
  const el = useRef<HTMLDivElement>(null);
  const live = useRef<ReactNode>(children);
  const latestKey = useRef(swapKey);
  latestKey.current = swapKey;
  const leaving = swapKey !== shownKey;

  useLayoutEffect(() => {
    if (!leaving) live.current = children;
  });

  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => {
      setShownKey(latestKey.current);
      setPhase("enter-from");
    }, transitionMs(el.current));
    return () => clearTimeout(t);
  }, [leaving]);

  useEffect(() => {
    if (leaving || phase === "idle") return;
    if (phase === "enter-from") {
      let r2 = 0;
      const r1 = requestAnimationFrame(() => {
        r2 = requestAnimationFrame(() => setPhase("enter"));
      });
      return () => {
        cancelAnimationFrame(r1);
        cancelAnimationFrame(r2);
      };
    }
    const t = setTimeout(() => setPhase("idle"), transitionMs(el.current));
    return () => clearTimeout(t);
  }, [leaving, phase]);

  const cls = leaving
    ? "in swap-leave-active swap-leave-to"
    : phase === "enter-from"
      ? "in swap-enter-active swap-enter-from"
      : phase === "enter"
        ? "in swap-enter-active"
        : "in";
  return (
    <div key={shownKey} ref={el} className={k(cls)}>
      {leaving ? live.current : children}
    </div>
  );
}

function BlockBody({ b, low }: { b: Block; low: boolean }) {
  switch (b.kind) {
    case "side":
      return (
        <>
          <div className={k("logo")}>
            <i className={k("mk")} />
            <i className={k("ln w40")} />
          </div>
          <i className={k("pill search")} />
          <i className={k("row active")}>
            <i className={k("ln w50")} />
          </i>
          <i className={k("row")}>
            <i className={k("ln w30")} />
          </i>
          <i className={k("row")}>
            <i className={k("ln w25")} />
          </i>
          <i className={k("gh")}>
            <i className={k("ln w30")} />
          </i>
          <i className={k("row")}>
            <i className={k("ln w45")} />
          </i>
          <i className={k("row sel")}>
            <i className={k("ln w40")} />
          </i>
          <i className={k("gh")}>
            <i className={k("ln w25")} />
          </i>
          <i className={k("row")}>
            <i className={k("ln w55")} />
          </i>
          <i className={k("gh")}>
            <i className={k("ln w35")} />
          </i>
          <i className={k("row")}>
            <i className={k("ln w45")} />
          </i>
        </>
      );
    case "mhead":
      return (
        <>
          <i className={k("burger")}>
            <i />
            <i />
            <i />
          </i>
          <i className={k("ln w30 bold")} />
        </>
      );
    case "head":
      return (
        <>
          <div className={k("crumb")}>
            <i className={k("ln w20")} />
            <i className={k("ln w30 mono")} />
          </div>
          <i className={k("ln title")} />
          <div className={k("avs")}>
            <i />
            <i />
            <i />
            <i className={k("bot")} />
          </div>
          <div className={k("seg2")}>
            <i className={k("on")} />
            <i />
          </div>
        </>
      );
    case "seg":
      return (
        <>
          {TABS.map((t, i) => (
            <span key={t} className={b.pick === i ? k("on") : undefined}>
              {t}
            </span>
          ))}
        </>
      );
    case "flow":
      return (
        <>
          <i className={k("cap ln w15")} />
          {[1, 2, 3, 4, 5].map((n) => (
            <i key={n} className={k(`stage-row ${n === 3 ? "cur" : ""} ${n < 3 ? "done" : ""}`)}>
              <i className={k("dot")} />
              <i className={k("ln w45")} />
              <i className={k("ln w20 r")} />
            </i>
          ))}
          <i className={k("gate")}>
            <i className={k("ln w45 bold")} />
            <i className={k("ln w55")} />
            <i className={k("ln w50")} />
            <i className={k("go")} />
          </i>
          <i className={k("cap ln w15")} />
          <i className={k("art sel")}>
            <i className={k("ln w30")} />
          </i>
          <i className={k("art")}>
            <i className={k("ln w40")} />
          </i>
        </>
      );
    case "chat":
      return (
        <>
          <i className={k("cap ln w15")} />
          <i className={k("msg")}>
            <i className={k("av")} />
            <i className={k("bub")}>
              <i className={k("ln w80")} />
            </i>
          </i>
          <i className={k("msg bot")}>
            <i className={k("av")} />
            <i className={k("ln w70")} />
            <i className={k("ln w40 mono")} />
          </i>
          <i className={k("msg")}>
            <i className={k("av")} />
            <i className={k("bub")}>
              <i className={k("ln w60")} />
            </i>
          </i>
          <i className={k("msg bot")}>
            <i className={k("av")} />
            <i className={k("ln w75")} />
            <i className={k("ln w45 mono")} />
          </i>
          <i className={k("msg")}>
            <i className={k("av")} />
            <i className={k("bub")}>
              <i className={k("ln w85")} />
              <i className={k("ln w40")} />
            </i>
          </i>
          <i className={k("composer")}>
            <i className={k("ln w60")} />
            <i className={k("send")} />
          </i>
        </>
      );
    case "strip":
      return (
        <>
          <i className={k("step on")}>
            <i className={k("dot")} />
            <i className={k("ln w50")} />
          </i>
          <i className={k("join")} />
          <i className={k("step")}>
            <i className={k("dot")} />
            <i className={k("ln w50")} />
          </i>
        </>
      );
    case "viewer":
    case "board":
      return (
        <>
          <div className={k(`tool ${low ? "low" : ""}`)}>
            <i className={k("seg2")}>
              <i className={k("on")} />
              <i />
            </i>
            <i className={k("ic")} />
            <i className={k("ic")} />
            <i className={k("ic")} />
            <i className={k("addr")} />
            <i className={k("sp")} />
            <i className={k("pill2")} />
            <i className={k("pill2")} />
          </div>
          {b.kind === "viewer" ? (
            <div className={k("page")}>
              <i className={k("ln title")} />
              <i className={k("ln w80")} />
              <i className={k("ln w55")} />
              <i className={k("hero")} />
              <div className={k("cards")}>
                <i />
                <i />
                <i />
              </div>
              <div className={k("btns")}>
                <i className={k("ink")} />
                <i className={k("ink")} />
                <i />
              </div>
              <i className={k("ln w80")} />
              <i className={k("ln w70")} />
              <i className={k("ln w55")} />
              <i className={k("ln w80")} />
              <i className={k("ln w40")} />
            </div>
          ) : (
            <div className={k("cols")}>
              {[1, 2, 3].map((c) => (
                <div key={c} className={k("col")}>
                  <i className={k("ln w40 bold")} />
                  {Array.from({ length: 4 - c + 1 }, (_, n) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: 静态骨架，条数固定
                    <i key={n} className={k("card")}>
                      <i className={k("thumb")} />
                      <i className={k("ln w70")} />
                      <i className={k("ln w40")} />
                    </i>
                  ))}
                </div>
              ))}
            </div>
          )}
        </>
      );
    case "threads":
      return (
        <>
          <div className={k("tabs")}>
            <i className={k("on")}>
              <i className={k("ln")} />
            </i>
            <i>
              <i className={k("ln")} />
            </i>
          </div>
          <i className={k("th")}>
            <i className={k("hd")}>
              <i className={k("mark")} />
              <i className={k("chip wait")} />
              <i className={k("tag")} />
            </i>
            <i className={k("who")}>
              <i className={k("av")} />
              <i className={k("ln w30")} />
            </i>
            <i className={k("ln w85")} />
            <i className={k("rc")}>
              <i className={k("ln w40 acc")} />
              <i className={k("ln w80")} />
              <i className={k("ln w55 mono")} />
            </i>
          </i>
          <i className={k("th")}>
            <i className={k("hd")}>
              <i className={k("mark")} />
              <i className={k("chip acc")} />
              <i className={k("tag")} />
            </i>
            <i className={k("who")}>
              <i className={k("av a2")} />
              <i className={k("ln w25")} />
            </i>
            <i className={k("ln w90")} />
            <i className={k("ln w50")} />
          </i>
          <i className={k("th")}>
            <i className={k("hd")}>
              <i className={k("mark")} />
              <i className={k("chip ok")} />
              <i className={k("tag")} />
            </i>
            <i className={k("who")}>
              <i className={k("av a3")} />
              <i className={k("ln w35")} />
            </i>
            <i className={k("ln w75")} />
          </i>
        </>
      );
    case "turn":
      return (
        <>
          <i className={k("tchip")} />
          <i className={k("ln w40")} />
        </>
      );
    default:
      return null;
  }
}
