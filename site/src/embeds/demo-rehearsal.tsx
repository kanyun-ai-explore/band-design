// E 段：一条意见的来回。一段 16 拍一循环的小剧场，演 Band 的核心循环：页头「提意见」→ 在产物上落一条，
// 勾「交给 Rondo」发布 → Rondo 在对话里的卡片上做（简单清单 + 执行过程）→ 交回新版本 → 提意见的人确认解决。
// 画面全用 Band Design 组件类，数据是虚构的。
// 下面的五步可以点，点了跳到那一步。
// React 版，原件是旧 VitePress 站的 Rehearsal.vue。
import { type ReactNode, useState } from "react";
import { NOTEHEAD_SVG } from "./assets";
import { type LiveProps, Stage } from "./live-demo";
import { useBeats, usePaused, useReduced } from "./motion";
import "./demo-rehearsal.css";

const LENGTH = 32;
const PHASES = [
  { at: 2, label: "提意见" },
  { at: 5, label: "交给 Rondo" },
  { at: 8, label: "Rondo 改稿" },
  { at: 13, label: "等你确认" },
  { at: 18, label: "已解决" },
];
/** Rondo 卡片上的简单清单：到这一拍勾上。 */
const TODO = [
  { done: 9, text: "读意见 ③" },
  { done: 10, text: "标题改短，突出周末" },
  { done: 12, text: "交回 v4" },
];

type Pin = "open" | "running" | "awaiting" | "resolved";

function pinOf(b: number): Pin | null {
  if (b < 2) return null;
  if (b < 8) return "open";
  if (b < 13) return "running";
  if (b < 18) return "awaiting";
  return "resolved";
}

function Acts({ b }: { b: number }): ReactNode {
  // 写的时候：底栏是「交给 Rondo」勾选框和「发布」（评论框的第四行）；发布之后换成意见的状态
  if (b < 6)
    return (
      <div className="ds-dh-acts">
        <label className="choice sm">
          <input type="checkbox" className="checkbox" checked={b >= 4} readOnly tabIndex={-1} />
          交给 Rondo
        </label>
        <span className={b === 5 ? "btn primary sm ds-dh-press" : "btn primary sm"}>发布</span>
      </div>
    );
  let main: ReactNode;
  // 发布后到 Rondo 开工之前（第 6、7 拍）是「已交给 Rondo」，和意见编号、步骤条、对话里还没出卡片对得上
  if (b < 8) main = <span className="chip s-queued">已交给 Rondo</span>;
  else if (b < 13) main = <span className="chip s-running">Rondo 在改</span>;
  else if (b < 18)
    main = (
      <>
        <span className="chip s-awaiting">待确认</span>
        <span className={b === 17 ? "btn primary sm ds-dh-press" : "btn primary sm"}>确认解决</span>
      </>
    );
  else main = <span className="chip s-approved">已解决</span>;
  return <div className="ds-dh-acts">{main}</div>;
}

export function DemoRehearsalBody({ visible }: LiveProps): ReactNode {
  const paused = usePaused();
  const reduced = useReduced();
  const beat = useBeats(LENGTH, visible && !paused && !reduced);
  // 点步骤跳拍：计数器只会往前走，跳转记成相对它的偏移
  const [offset, setOffset] = useState(0);
  // 减少动态效果时停在最能说明问题的一帧：新版本已交回、等人确认
  const b = reduced ? 16 : (beat + offset) % LENGTH;
  let phase = -1;
  for (const [i, ph] of PHASES.entries()) if (b >= ph.at) phase = i;
  const pin = pinOf(b);
  const title = b < 13 ? "春天到了，一起去山里露营吧" : "周末去露营";
  const version = b < 13 ? "v3" : "v4 · 新";
  const jump = (i: number) => setOffset(((PHASES[i]?.at ?? 0) - beat + LENGTH) % LENGTH);
  const mark = pin === "resolved" ? "✓" : "3";

  return (
    <Stage className="ds-dh" label="一条意见的来回：提意见、交给 Rondo、确认">
      <div className={b >= LENGTH - 2 ? "ds-dh-win ds-dh-fading" : "ds-dh-win"}>
        <div className="ds-dh-bar">
          <span className="ds-dh-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="ds-dh-proj">春季活动页</span>
          <span className={b === 1 ? "btn ghost sm ds-dh-press ds-dh-comment" : "btn ghost sm ds-dh-comment"}>
            提意见
          </span>
          <span className={b >= 13 ? "ds-dh-ver ds-dh-fresh" : "ds-dh-ver"}>{version}</span>
        </div>
        <div className="ds-dh-body">
          <div className="ds-dh-preview">
            <div className="ds-dh-page">
              <div className="ds-dh-hero">
                <h3 key={title} className="ds-dh-ttl">
                  {title}
                </h3>
                {pin ? <span className={`pin ${pin}`}>{mark}</span> : null}
                <p>四月每个周六，营地、帐篷和晚饭都准备好了。</p>
                <span className="ds-dh-cta">立即报名</span>
              </div>
              <div className="ds-dh-img" aria-hidden="true" />
            </div>
          </div>

          <div className="ds-dh-side">
            {b >= 2 ? (
              <div className="thread ds-dh-thread">
                <div className="ds-dh-who">
                  <span className="av sm" style={{ background: "var(--av1)" }}>
                    周
                  </span>
                  <b>周航</b>
                  <span className={`pin sm ${pin ?? "open"}`}>{mark}</span>
                </div>
                <p>标题再短一点，突出周末</p>
                <Acts b={b} />
              </div>
            ) : (
              <div className="ds-dh-empty">还没有意见</div>
            )}

            {b >= 8 ? (
              <div className="ds-dh-card">
                <div className="ds-dh-rondo">
                  <span
                    className="av bot xs"
                    // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定的符头 SVG
                    dangerouslySetInnerHTML={{ __html: NOTEHEAD_SVG }}
                  />
                  <b>Rondo</b>
                  <span className="ds-dh-sub2">{b >= 12 ? "交回 v4" : "正在改"}</span>
                  {b < 12 ? <span className="glyph working" aria-hidden="true" /> : null}
                </div>
                <ul className="ds-dh-todo">
                  {TODO.map((t) => (
                    <li key={t.text} className={b >= t.done ? "ds-dh-ok" : undefined}>
                      <span className={b >= t.done ? "glyph done" : "glyph queued"} aria-hidden="true" />
                      {t.text}
                    </li>
                  ))}
                </ul>
                <span className="ds-dh-trace">执行过程</span>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <ol className="ds-dh-steps">
        {PHASES.map((p, i) => (
          <li key={p.label}>
            <button
              type="button"
              aria-current={phase === i ? "step" : undefined}
              className={phase > i ? "ds-dh-past" : undefined}
              onClick={() => jump(i)}
            >
              <span className="ds-dh-n">{i + 1}</span>
              {p.label}
            </button>
          </li>
        ))}
      </ol>
    </Stage>
  );
}
