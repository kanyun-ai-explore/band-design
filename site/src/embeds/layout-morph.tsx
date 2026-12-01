// 项目页示意图：按真实像素摆出外壳侧栏、项目头、三栏、回合栏，在几个场景之间移动，演示布局怎么换、
// 屏幕变窄时怎么让位。每两小节换一个场景；点场景按钮停在那一个，再点播放接着走。
// 访客开了「减少动态效果」时不自动换、块不做过渡。
// React 版，原件是旧 VitePress 站的 LayoutMorph.vue，渲染出的文字与它逐字一致。
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Ellipsis,
  FileText,
  Folder,
  Menu,
  MessageSquareText,
  PanelLeft,
  Plus,
  Square,
  X,
} from "lucide-react";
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
const ORDER: BlockId[] = ["side", "head", "left", "center", "right", "scrim", "sheet"];
// 抽屉与底部抽屉压在遮罩上面
const Z: Partial<Record<BlockId, number>> = { scrim: 5, side: 6, sheet: 6 };
const LABEL: Partial<Record<BlockId, string>> = {
  side: "侧栏",
  head: "项目页头",
  left: "流程栏",
  center: "主区",
  right: "对话",
  sheet: "进度和产物",
};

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
            className={k(`frame ${frame.phone ? "phone" : ""} ${scene.touch ? "touch" : ""}`)}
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
                <Swap
                  swapKey={`${x.b.kind}${x.b.working ? "w" : ""}${x.b.progress ? "p" : ""}${x.b.old ? "o" : ""}${x.b.collapsed ? "c" : ""}`}
                >
                  <BlockBody b={x.b} />
                </Swap>
                {LABEL[x.id] && x.b.kind !== "scrim" && x.b.kind !== "rail" && (
                  <span className={k("tag-l")}>
                    {x.b.kind === "chat" ? "对话" : LABEL[x.id]}
                    {x.b.dim && <b> · {x.b.dim}</b>}
                  </span>
                )}
              </div>
            ))}
            {(scene.marks ?? []).map((m) => (
              <span
                key={scene.id + m.text}
                className={k(`mark-n side-${m.side ?? "up"}`)}
                style={{ left: `${m.x}px`, top: `${m.y}px` }}
              >
                {m.text}
              </span>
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

/** 线构图标：示意图里只用 lucide，和产品里同一套。 */
const ic = { size: 18, strokeWidth: 2.1, "aria-hidden": true } as const;

/** 一颗控件：高跟档走（鼠标 32，触屏 36，靠 CSS 变量），触屏时外面画出 44 的命中区。 */
function Ctl({ children, cls = "" }: { children: ReactNode; cls?: string }) {
  return <i className={k(`ctl ${cls}`)}>{children}</i>;
}

function Head({ b }: { b: Block }) {
  return (
    <>
      <div className={k("hz who")}>
        {b.collapsed && (
          <Ctl cls="icon">
            <PanelLeft {...ic} />
          </Ctl>
        )}
        <i className={k("ws")} />
        <i className={k("ln w12")} />
        <ChevronRight {...ic} className={k("chev")} />
        <i className={k("ln w18 bold")} />
        <div className={k("avs")}>
          <i />
          <i />
          <i />
        </div>
      </div>
      <div className={k("hz cur")}>
        <Ctl cls="ghost comment">
          <MessageSquareText {...ic} />
          <i className={k("ln t")} />
          <i className={k("badge")}>4</i>
        </Ctl>
      </div>
      <div className={k("hz proj")}>
        <Ctl cls="ghost">
          <Folder {...ic} />
          <i className={k("ln t")} />
        </Ctl>
        <Ctl cls="icon">
          <Ellipsis {...ic} />
        </Ctl>
      </div>
    </>
  );
}

function PhoneHead() {
  return (
    <>
      <Ctl cls="icon">
        <Menu {...ic} />
      </Ctl>
      <i className={k("bars")}>
        <i />
        <i />
        <i />
      </i>
      <i className={k("ln w40 bold")} />
      <ChevronDown {...ic} className={k("chev")} />
      <i className={k("sp")} />
      <Ctl cls="icon">
        <Ellipsis {...ic} />
      </Ctl>
    </>
  );
}

function Flow() {
  const stages = [
    { s: "done", arts: 1 },
    { s: "done", arts: 1 },
    { s: "cur", arts: 3 },
    { s: "pend", arts: 0 },
    { s: "pend", arts: 1 },
  ];
  return (
    <>
      <i className={k("cap ln w20")} />
      {stages.map((st, n) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 静态骨架，条数固定
        <i key={n} className={k(`stg ${st.s}`)}>
          <i className={k("srow")}>
            <i className={k("dot")}>{st.s === "done" && <Check size={11} strokeWidth={3} />}</i>
            <i className={k("ln w40 bold")} />
            <i className={k("ln w20 r")} />
          </i>
          {Array.from({ length: st.arts }, (_, a) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 静态骨架
            <i key={a} className={k(`art ${st.s === "cur" && a === 2 ? "sel" : ""}`)}>
              <FileText size={15} strokeWidth={2.1} aria-hidden />
              <i className={k("ln w45")} />
              <i className={k("v")}>v{a + 1}</i>
            </i>
          ))}
        </i>
      ))}
    </>
  );
}

function Rail() {
  return (
    <>
      <i className={k("rdot done")} />
      <i className={k("rdot done")} />
      <i className={k("rdot cur")} />
      <i className={k("rdot")} />
      <i className={k("rdot")} />
    </>
  );
}

function Viewer({ b }: { b: Block }) {
  return (
    <>
      <div className={k("vtool")}>
        <i className={k("seg3")}>
          <i className={k("on")} />
          <i />
          <i />
        </i>
        <i className={k("sp")} />
        <i className={k(`vpager ${b.old ? "old" : ""}`)}>
          {b.old && <i className={k("latest")}>最新 v3</i>}
          <ChevronLeft size={15} strokeWidth={2.1} aria-hidden />
          <b>{b.old ? "v2" : "v3"}</b>
          <span>/ 3</span>
          <ChevronRight size={15} strokeWidth={2.1} aria-hidden />
        </i>
      </div>
      <div className={k("sheet-paper")}>
        <i className={k("ln title")} />
        <i className={k("ln w55")} />
        <i className={k(`hero ${b.old ? "old" : ""}`)}>
          <i className={k("moon")} />
          <i className={k("hill a")} />
          <i className={k("hill b")} />
          {!b.old && <i className={k("pin")}>1</i>}
        </i>
        <i className={k("ln w80")} />
        <i className={k("ln w70")} />
        <i className={k("ln w45")} />
      </div>
      {b.old && (
        <i className={k("dock")}>
          <i className={k("dbtn ink")}>发起新版</i>
        </i>
      )}
    </>
  );
}

function Chat({ b }: { b: Block }) {
  return (
    <>
      <div className={k("ctabs")}>
        <i className={k("on")}>对话</i>
        <i>意见 4</i>
        <i className={k("wide-only")}>动态</i>
      </div>
      <div className={k("stream")}>
        <i className={k("cm")}>
          <i className={k("who2")}>
            <i className={k("av a1")} />
            <i className={k("ln w20 bold")} />
          </i>
          <i className={k("ln w85")} />
          <i className={k("ln w50")} />
        </i>
        <i className={k("cm")}>
          <i className={k("who2")}>
            <i className={k("av rondo")} />
            <i className={k("ln w20 bold")} />
          </i>
          <i className={k("ln w80")} />
          <i className={k("artc")}>
            <FileText size={16} strokeWidth={2.1} aria-hidden />
            <i className={k("ln w40")} />
          </i>
        </i>
        {b.working ? (
          <>
            <i className={k("cm me")}>
              <i className={k("ln w70")} />
            </i>
            <i className={k("rcard")}>
              <i className={k("who2")}>
                <i className={k("av rondo")} />
                <i className={k("ln w45 acc")} />
                <i className={k("lvl")}>
                  <i />
                  <i />
                  <i />
                </i>
              </i>
              <i className={k("todo done")}>
                <Check size={12} strokeWidth={3} aria-hidden />
                <i className={k("ln w30")} />
              </i>
              <i className={k("todo cur")}>
                <i className={k("spin")} />
                <i className={k("ln w40")} />
              </i>
              <i className={k("todo")}>
                <i className={k("ring")} />
                <i className={k("ln w30")} />
              </i>
              <i className={k("todo")}>
                <i className={k("ring")} />
                <i className={k("ln w20")} />
              </i>
              <i className={k("trace")}>执行过程</i>
            </i>
            <i className={k("qhead")}>排队 · 这一回合结束后依次开始</i>
            <i className={k("cm q")}>
              <i className={k("who2")}>
                <i className={k("av a2")} />
                <i className={k("ln w20 bold")} />
              </i>
              <i className={k("ln w75")} />
              <i className={k("qact")}>
                <i className={k("pos")}>第 1 位</i>
                <i className={k("sp")} />
                <i className={k("lnk")}>立即发送</i>
                <i className={k("lnk")}>撤回</i>
              </i>
            </i>
          </>
        ) : (
          <i className={k("wait")}>等 李然 确认</i>
        )}
      </div>
      <div className={k("foot")}>
        {b.progress && (
          <i className={k("prog")}>
            <i className={k("bars")}>
              <i />
              <i />
              <i />
            </i>
            <i className={k("ln w25 bold")} />
            <i className={k("segs")}>
              <i className={k("ok")} />
              <i className={k("ok")} />
              <i className={k("acc")} />
              <i />
            </i>
            <ChevronUp size={15} strokeWidth={2.1} aria-hidden />
          </i>
        )}
        <i className={k("composer2")}>
          <i className={k("ln w55")} />
          <i className={k("crow")}>
            <Plus {...ic} />
            <i className={k("sp")} />
            <i className={k(`key ${b.working ? "stop" : ""}`)}>
              {b.working ? (
                <Square size={13} strokeWidth={0} fill="currentColor" aria-hidden />
              ) : (
                <ArrowUp size={17} strokeWidth={2.4} aria-hidden />
              )}
            </i>
          </i>
        </i>
      </div>
    </>
  );
}

function SheetBody() {
  const groups = [
    { t: "w25", s: "ok", n: 1 },
    { t: "w20", s: "ok", n: 1 },
    { t: "w30", s: "acc", n: 3 },
  ];
  return (
    <>
      <i className={k("handle")} />
      <i className={k("shead")}>
        <i className={k("ln w35 bold")} />
        <i className={k("sp")} />
        <X {...ic} />
      </i>
      {groups.map((g, n) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 静态骨架
        <i key={n} className={k("sgrp")}>
          <i className={k("srow2")}>
            <i className={k(`sdot ${g.s}`)} />
            <i className={k(`ln ${g.t} bold`)} />
            <i className={k("ln w15 r")} />
          </i>
          {Array.from({ length: g.n }, (_, a) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 静态骨架
            <i key={a} className={k("srow3")}>
              <FileText size={16} strokeWidth={2.1} aria-hidden />
              <i className={k("ln w40")} />
              <i className={k("ln w15 r")} />
              <ChevronRight size={15} strokeWidth={2.1} aria-hidden />
            </i>
          ))}
        </i>
      ))}
    </>
  );
}

function Side() {
  return (
    <>
      <div className={k("logo")}>
        <i className={k("mk")} />
        <i className={k("ln w40")} />
      </div>
      <i className={k("pill search")} />
      <i className={k("row")}>
        <i className={k("ln w40")} />
      </i>
      <i className={k("row")}>
        <i className={k("ln w25")} />
      </i>
      <i className={k("row")}>
        <i className={k("ln w30")} />
      </i>
      <i className={k("gh")}>
        <i className={k("ln w25")} />
      </i>
      <i className={k("row")}>
        <i className={k("ln w45")} />
      </i>
      <i className={k("row")}>
        <i className={k("ln w55")} />
      </i>
      <i className={k("gh")}>
        <i className={k("ln w30")} />
      </i>
      <i className={k("row sel")}>
        <i className={k("ln w50")} />
      </i>
      <i className={k("row")}>
        <i className={k("ln w40")} />
      </i>
    </>
  );
}

function BlockBody({ b }: { b: Block }) {
  switch (b.kind) {
    case "side":
      return <Side />;
    case "head":
      return <Head b={b} />;
    case "phead":
      return <PhoneHead />;
    case "flow":
      return <Flow />;
    case "rail":
      return <Rail />;
    case "viewer":
      return <Viewer b={b} />;
    case "chat":
      return <Chat b={b} />;
    case "sheet":
      return <SheetBody />;
    default:
      return null;
  }
}
