// B 段：动效按节拍。上面是一台节拍器（每拍亮一格，强拍是 Agent 蓝），中间四种时值各带一颗按自己时长
// 来回走的点，下面是两个真组件：一小节弹一次的弹框、一直在跳的电平条（工作中）。
// React 版，原件是旧 VitePress 站的 Tempo.vue。
import type { ReactNode } from "react";
import { type LiveProps, Stage } from "./live-demo";
import { useBeats, usePaused, useReduced } from "./motion";
import "./demo-tempo.css";

const VALUES = [
  { token: "--sixteenth", note: "十六分音符", ms: "125ms", use: "按下、悬停" },
  { token: "--eighth", note: "八分音符", ms: "250ms", use: "弹框出现" },
  { token: "--beat", note: "一拍", ms: "500ms", use: "状态呼吸" },
  { token: "--bar", note: "一小节", ms: "2s", use: "循环动画、提示停四拍" },
];

export function DemoTempoBody({ visible }: LiveProps): ReactNode {
  const paused = usePaused();
  const reduced = useReduced();
  const beat = useBeats(4, visible && !paused && !reduced);
  return (
    <Stage className="ds-dt" label="动效时值">
      <div className="ds-dt-card">
        <div className="ds-dt-metro" aria-hidden="true">
          {[1, 2, 3, 4].map((n) => (
            <span
              key={n}
              className={[
                "ds-dt-cell",
                beat === n - 1 ? "ds-dt-on" : "",
                n === 1 ? "ds-dt-down" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {n}
            </span>
          ))}
          <span className="ds-dt-bpm">♩ = 120</span>
        </div>

        <ul className="ds-dt-values">
          {VALUES.map((v) => (
            <li key={v.token}>
              <span className="ds-dt-nm">
                <b>{v.note}</b>
                <code>
                  {v.token} · {v.ms}
                </code>
              </span>
              <span className="ds-dt-use">{v.use}</span>
              <span className="ds-dt-track" aria-hidden="true">
                <i style={{ animationDuration: `var(${v.token})` }} />
              </span>
            </li>
          ))}
        </ul>

        <div className="ds-dt-live">
          <div className="ds-dt-slot">
            <div className={reduced || beat < 3 ? "pop ds-dt-pop ds-dt-show" : "pop ds-dt-pop"}>
              <div className="pop-h">
                <span>意见 ③</span>
                <span className="ds-dt-tm">八分音符弹出</span>
              </div>
              <p>标题再短一点</p>
            </div>
          </div>
          <div className="ds-dt-slot ds-dt-meter">
            <span className="glyph working" aria-hidden="true" />
            <span>Rondo 正在改 · 一小节一循环</span>
          </div>
        </div>

        <p className="ds-dt-rm">
          <span className={reduced ? "ds-dt-dot ds-dt-on" : "ds-dt-dot"} aria-hidden="true" />{" "}
          你的设备{reduced ? "开了" : "没开"}「减少动态效果」
          {reduced ? "，所以这里都停在完整的一帧。" : "。开了以后所有循环都会停下。"}
        </p>
      </div>
    </Stage>
  );
}
