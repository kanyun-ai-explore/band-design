/**
 * 工坊模板的整页示意：和首页「项目页拆解」同一种画法——页面底加光晕、一张纸、各块里画骨架内容，
 * 每块挂一个蓝色标签写名字与宽度（取自布局预设：左栏 260、右栏 352、对话流 372、主区至少 400）。
 * 主区按模板的产物画不同的查看器（文稿、分镜、Web 应用、阶段产物、对话），所以五个模板一眼分得开。
 * 按 1200×700 的设计尺寸画，外面按容器宽度整体缩放；模板总览的卡片缩略图与模板页顶上用同一份。
 */
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import type { LayoutTemplate } from "../templates";
import "./template-sketch.css";

const W = 1200;
const H = 700;

const PANEL_ZH: Readonly<Record<string, string>> = {
  stages: "流程",
  artifacts: "产物",
  threads: "意见",
  activity: "动态",
  chat: "对话",
};
const panelId = (p: string | Readonly<Record<string, unknown>>) =>
  typeof p === "string" ? p : (Object.keys(p)[0] ?? "");

/** 缩放外壳：里面按 W×H 画，外面量容器宽度整体缩放。 */
function Scaled({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(W * 0.5);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const s = w / W;
  return (
    <div ref={ref} className="ds-tsk-wrap" style={{ height: `${H * s}px` }}>
      <div className="ds-tsk-stage" style={{ transform: `scale(${s})` }}>
        {children}
      </div>
    </div>
  );
}

const Bar = ({ w, tone = "" }: { w: number | string; tone?: string }) => (
  <i className={`ds-tsk-bar ${tone}`} style={{ width: typeof w === "number" ? `${w}px` : w }} />
);

function Tag({
  name,
  dim,
  ids,
  bottom = false,
}: { name: string; dim?: string; ids?: string; bottom?: boolean }) {
  return (
    <span className={`ds-tsk-tag${bottom ? " low" : ""}`}>
      {name}
      {dim ? <b> · {dim}</b> : null}
      {ids ? <code>{ids}</code> : null}
    </span>
  );
}

/** 流程：阶段一行一个，产物挂在交出它的阶段下面（一份一张小卡、版本胶囊），最后一行是素材。 */
function StagesPanel({ files }: { files: boolean }) {
  const rows: [string, number, number[]][] = [
    ["done", 120, [96]],
    ["done", 96, [84]],
    ["cur", 132, [104, 88]],
    ["todo", 108, []],
  ];
  return (
    <div className="ds-tsk-list">
      {rows.map(([s, w, fs], i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 固定几行
        <div key={i} className={`ds-tsk-st${s === "cur" ? " on" : ""}`}>
          <div className="ds-tsk-row">
            <i className={`ds-tsk-dot ${s}`} />
            <Bar w={w} />
            <Bar w={40} tone="faint" />
          </div>
          {files
            ? fs.map((fw, j) => (
                <div key={fw} className={`ds-tsk-file${s === "cur" && j === 0 ? " sel" : ""}`}>
                  <i className="ds-tsk-fic" />
                  <Bar w={fw} />
                  <span className="ds-tsk-ver">v{[2, 1, 4, 1][i + j] ?? 1}</span>
                </div>
              ))
            : null}
        </div>
      ))}
    </div>
  );
}

function ArtifactsPanel() {
  return (
    <div className="ds-tsk-list">
      {[132, 104, 118].map((w, i) => (
        <div key={w} className={`ds-tsk-row${i === 0 ? " on" : ""}`}>
          <Bar w={w} />
          <span className="ds-tsk-ver">v{4 - i}</span>
        </div>
      ))}
    </div>
  );
}

/** 主区：按模板画对应的查看器。 */
function Viewer({ id }: { id: LayoutTemplate["id"] }) {
  if (id === "storyboard")
    return (
      <div className="ds-tsk-frames">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className={`ds-tsk-shot${n === 2 ? " pinned" : ""}`}>
            <span>00:0{n}</span>
            {n === 2 ? <span className="pin open ds-tsk-pin">2</span> : null}
          </div>
        ))}
      </div>
    );
  if (id === "app-walk")
    return (
      <div className="ds-tsk-browser">
        <div className="ds-tsk-chrome">
          <i />
          <i />
          <i />
          <Bar w={260} tone="faint" />
        </div>
        <div className="ds-tsk-app">
          <div className="ds-tsk-hero">
            <Bar w={200} />
            <Bar w={140} tone="faint" />
            <span className="pin open ds-tsk-pin">1</span>
          </div>
          <div className="ds-tsk-tiles">
            <i />
            <i />
            <i />
          </div>
        </div>
      </div>
    );
  if (id === "staged")
    return (
      <div className="ds-tsk-staged">
        {["脚本", "分镜", "成片"].map((x, i) => (
          <div key={x} className={`ds-tsk-stagecard${i === 1 ? " on" : ""}`}>
            <b>{x}</b>
            <Bar w="80%" />
            <Bar w="60%" tone="faint" />
            <div className="ds-tsk-thumb" />
          </div>
        ))}
      </div>
    );
  // review / chat：文稿
  return (
    <div className="ds-tsk-doc">
      <Bar w={240} tone="ink" />
      <Bar w="94%" />
      <Bar w="88%" />
      <div className="ds-tsk-mark">
        <Bar w="72%" tone="hl" />
        <span className="pin open ds-tsk-pin">3</span>
      </div>
      <Bar w="90%" />
      <Bar w="62%" />
      <div className="ds-tsk-gap" />
      <Bar w={180} tone="ink" />
      <Bar w="92%" />
      <Bar w="84%" />
      <Bar w="70%" />
    </div>
  );
}

/** 右栏的对话：意见并进对话，一条意见带编号，Rondo 的回执是一张卡。 */
function RailChat() {
  return (
    <div className="ds-tsk-railchat">
      {(["warn", "accent"] as const).map((t) => (
        <div key={t} className="ds-tsk-rmsg">
          <div className="ds-tsk-cardline">
            <i className={`ds-tsk-av ${t === "accent" ? "agent" : ""}`} />
            <Bar w={60} tone="faint" />
          </div>
          {t === "warn" ? <span className="pin open ds-tsk-pin ds-tsk-pin-in">3</span> : null}
          <Bar w="92%" />
          <Bar w="64%" />
          {t === "accent" ? <div className="ds-tsk-receipt" /> : null}
        </div>
      ))}
      <div className="ds-tsk-composer">
        <Bar w="58%" tone="faint" />
        <i className="ds-tsk-send" />
      </div>
    </div>
  );
}

function ChatColumn() {
  return (
    <div className="ds-tsk-chat">
      <div className="ds-tsk-msg them">
        <Bar w="86%" />
        <Bar w="60%" />
      </div>
      <div className="ds-tsk-msg me">
        <Bar w="70%" tone="light" />
      </div>
      <div className="ds-tsk-msg them">
        <Bar w="90%" />
        <Bar w="76%" />
        <Bar w="40%" />
      </div>
      <div className="ds-tsk-composer">
        <Bar w="58%" tone="faint" />
        <i className="ds-tsk-send" />
      </div>
    </div>
  );
}

export function TemplateSketch({
  t,
  defaults,
  tags = true,
}: {
  t: LayoutTemplate;
  defaults: { left: readonly string[]; right: readonly string[] };
  tags?: boolean;
}) {
  const chat = t.layout === "chat";
  const left = (t.panels?.left ?? (chat ? [] : defaults.left)).map(panelId);
  const rightRaw = (t.panels?.right ?? (chat ? [] : defaults.right)).map(panelId);
  // 右栏第一个标签总是「对话」（宿主自带）；工坊写了 chat 就是它，不重复
  const right = chat ? [] : ["chat", ...rightRaw.filter((p) => p !== "chat")];
  const merged = !right.includes("threads");
  return (
    <Scaled>
      <div
        className={`ds-tsk${tags ? "" : " ds-tsk-notags"}`}
        role="img"
        aria-label={`${t.zh}整页示意`}
      >
        <div className="ds-tsk-paper">
          {/* 项目页头一行 48：身份（工坊、项目名、头像、第 N 版）｜ 提意见 | 未解决数 ⌄ · 分享 · 资料库 · ⋯ */}
          <div className="ds-tsk-head">
            <div className="ds-tsk-headl">
              <i className="ds-tsk-ws" />
              <Bar w={70} tone="faint" />
              <Bar w={150} tone="ink" />
              <i className="ds-tsk-av av1" />
              <i className="ds-tsk-av av2" />
              <i className="ds-tsk-av av3" />
              <span className="ds-tsk-ver">第 3 版</span>
            </div>
            <div className="ds-tsk-headr">
              <span className="ds-tsk-hbtn" />
              <i className="ds-tsk-hsep" />
              <span className="ds-tsk-count">3</span>
              <span className="ds-tsk-hbtn" />
              <span className="ds-tsk-hbtn" />
              <span className="ds-tsk-more">···</span>
            </div>
            <Tag name="项目页头" dim="48" />
          </div>
          <div
            className="ds-tsk-body"
            style={{
              gridTemplateColumns: chat
                ? "372px minmax(0, 1fr)"
                : `${left.length ? "252px " : ""}minmax(0, 1fr)${right.length ? " 344px" : ""}`,
            }}
          >
            {chat ? (
              <div className="ds-tsk-col">
                <ChatColumn />
                <Tag name="对话流" dim="372" />
              </div>
            ) : left.length ? (
              <div className="ds-tsk-col">
                {left
                  .filter((p) => !(p === "artifacts" && left.includes("stages")))
                  .map((p) => (
                    <div key={p} className="ds-tsk-sec">
                      <small>{PANEL_ZH[p] ?? p}</small>
                      {p === "stages" ? (
                        <StagesPanel files={left.includes("artifacts")} />
                      ) : (
                        <ArtifactsPanel />
                      )}
                    </div>
                  ))}
                <Tag name="左栏" dim="260" ids={left.join(" · ")} />
              </div>
            ) : null}
            {/* 主区：灰底里只有一张白纸，四边 12；标题行在纸里。chat 布局的流程条在纸上方的灰底上 */}
            <div className={`ds-tsk-main${chat ? " strip" : ""}`}>
              {chat ? (
                <div className="ds-tsk-strip">
                  <span className="ds-tsk-stagechip">需求</span>
                  <i className="ds-tsk-arrow" />
                  <span className="ds-tsk-stagechip on">
                    <b>生成</b>已完成
                  </span>
                </div>
              ) : null}
              <div className="ds-tsk-sheet">
                <div className="ds-tsk-vtitle">
                  <Bar w={120} tone="ink" />
                  <span className="ds-tsk-grow" />
                  <span className="ds-tsk-vpager">‹ v3 / 3 ›</span>
                  <span className="ds-tsk-vchip">@Rondo</span>
                </div>
                <Viewer id={t.id} />
              </div>
              <Tag name="主区" dim="≥ 400" />
            </div>
            {right.length ? (
              <div className="ds-tsk-col">
                <div className="ds-tsk-tabs">
                  {right.map((p, i) => (
                    <span key={p} className={i === 0 ? "on" : ""}>
                      {PANEL_ZH[p] ?? p}
                      {p === "threads" ? " 3" : ""}
                    </span>
                  ))}
                  {merged ? <span className="ds-tsk-unres">未解决 3</span> : null}
                </div>
                <RailChat />
                <Tag name="右栏" dim="352" ids={rightRaw.join(" · ") || "chat"} bottom />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </Scaled>
  );
}
