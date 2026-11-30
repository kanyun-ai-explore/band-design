// E 段：一条意见的来回。一段 16 拍一循环的小剧场，演 Band 的核心循环：在产物上提意见 → 交给 Rondo →
// Rondo 改稿交回一条新版本 → 提意见的人确认解决。画面全用 Band Design 组件类，数据是虚构的。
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
const STREAM = [
  { at: 8, cls: "prompt", html: "读意见 <b>③</b>：标题再短一点，突出周末" },
  { at: 9, cls: "note", html: "标题从 13 个字改成 5 个字" },
  { at: 10, cls: "", html: "<b>Edit</b> <span class=arg>index.html</span>" },
  { at: 11, cls: "", html: "交回 <b>v4</b>，等提意见的人确认" },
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
  let main: ReactNode;
  if (b < 8)
    main = (
      <span className={b === 5 ? "btn primary sm ds-dh-press" : "btn primary sm"}>交给 Rondo</span>
    );
  else if (b < 13) main = <span className="chip s-running">Rondo 在改</span>;
  else if (b < 18)
    main = (
      <>
        <span className="chip s-awaiting">待确认</span>
        <span className={b === 17 ? "btn primary sm ds-dh-press" : "btn primary sm"}>确认解决</span>
      </>
    );
  else main = <span className="chip s-approved">已解决</span>;
  return (
    <div className="ds-dh-acts">
      {b < 5 ? <span className="glyph needs" aria-hidden="true" /> : null}
      {main}
      {b === 6 || b === 7 ? <span className="chip">排队 · 第 1 位</span> : null}
    </div>
  );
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
              <div className="stream ds-dh-stream">
                <div className={b >= 12 ? "ev run ds-dh-done" : "ev run"}>
                  <i />
                  <span className="ds-dh-rondo">
                    <span
                      className="av bot xs"
                      // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定的符头 SVG
                      dangerouslySetInnerHTML={{ __html: NOTEHEAD_SVG }}
                    />
                    <b>Rondo</b>
                    <span className="ds-dh-sub2">{b >= 12 ? "交回 v4" : "正在改"}</span>
                  </span>
                </div>
                {STREAM.filter((s) => b >= s.at).map((s) => (
                  <div key={s.at} className={`ev ds-dh-line ${s.cls}`.trim()}>
                    <i />
                    {/* biome-ignore lint/security/noDangerouslySetInnerHtml: 上面写死的几行流水 */}
                    <span dangerouslySetInnerHTML={{ __html: s.html }} />
                  </div>
                ))}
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
