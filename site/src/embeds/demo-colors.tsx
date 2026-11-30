// A 段：一种颜色一种含义。六个声部在五线谱上从低到高排成一个音阶，每拍点亮一个，
// 下面一行行是这种颜色在界面里真正长什么样（直接用 Band Design 的组件类）。悬停或聚焦某一行就停在那一行。
// React 版，原件是旧 VitePress 站的 Colors.vue。
import { type CSSProperties, type ReactNode, useState } from "react";
import { NOTEHEAD_SVG } from "./assets";
import { type LiveProps, Stage } from "./live-demo";
import { useBeats, usePaused, useReduced } from "./motion";
import "./demo-colors.css";

const VOICES = [
  { key: "accent", token: "--accent", name: "Agent 蓝", means: "Agent 与焦点" },
  { key: "warn", token: "--warn", name: "琥珀", means: "需要你，只有锁定插件能用" },
  { key: "wait", token: "--wait", name: "紫", means: "待确认：Agent 已回执，等你看" },
  { key: "ok", token: "--ok", name: "绿", means: "完成：已批准、已确认" },
  { key: "bad", token: "--bad", name: "红", means: "失败与打回" },
  { key: "primary", token: "--primary", name: "墨", means: "主按钮不用品牌色" },
] as const;

const voice = (token: string, i: number) => ({ "--c": `var(${token})`, "--i": i }) as CSSProperties;

function Example({ k }: { k: (typeof VOICES)[number]["key"] }): ReactNode {
  if (k === "accent")
    return (
      <>
        <span
          className="av bot sm"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定的符头 SVG
          dangerouslySetInnerHTML={{ __html: NOTEHEAD_SVG }}
        />
        <span className="chip s-running">Rondo 在改</span>
      </>
    );
  if (k === "warn")
    return (
      <>
        <span className="glyph needs" aria-hidden="true" />
        <span className="ds-dc-needs">等你批准</span>
      </>
    );
  if (k === "wait") return <span className="chip s-awaiting">待确认</span>;
  if (k === "ok") return <span className="chip s-approved">已批准</span>;
  if (k === "bad")
    return (
      <>
        <span className="glyph failed" aria-hidden="true" />
        <span className="ds-dc-failed">回合失败</span>
      </>
    );
  return <span className="btn primary sm">交给 Rondo</span>;
}

export function DemoColorsBody({ visible }: LiveProps): ReactNode {
  const paused = usePaused();
  const reduced = useReduced();
  const [held, setHeld] = useState<number | null>(null);
  const beat = useBeats(VOICES.length, visible && !paused && !reduced);
  const active = held ?? beat;
  return (
    <Stage className="ds-dc" label="六种颜色及其含义">
      <div className="ds-dc-card">
        <svg className="ds-dc-staff" viewBox="0 0 360 100" aria-hidden="true" focusable="false">
          {[20, 35, 50, 65, 80].map((y) => (
            <line key={y} x1="0" y1={y} x2="360" y2={y} />
          ))}
          {VOICES.map((v, i) => (
            <g
              key={v.key}
              className={active === i ? "ds-dc-head ds-dc-on" : "ds-dc-head"}
              style={voice(v.token, i)}
            >
              <circle cx={38 + i * 57} cy={80 - i * 12.5} r="10" className="ds-dc-halo" />
              <ellipse cx={38 + i * 57} cy={80 - i * 12.5} rx="8.6" ry="5.6" />
            </g>
          ))}
        </svg>

        <ul className="ds-dc-voices">
          {VOICES.map((v, i) => (
            <li
              key={v.key}
              className={active === i ? "ds-dc-on" : undefined}
              style={voice(v.token, i)}
              // biome-ignore lint/a11y/noNoninteractiveTabindex: 聚焦某一行就停在那一行，同旧站
              tabIndex={0}
              onMouseEnter={() => setHeld(i)}
              onMouseLeave={() => setHeld(null)}
              onFocus={() => setHeld(i)}
              onBlur={() => setHeld(null)}
            >
              {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: 色块在可聚焦的行里，本身只是装饰 */}
              <i className="ds-dc-sw" aria-hidden="true" />
              <span className="ds-dc-nm">
                <b>{v.name}</b>
                <code>{v.token}</code>
              </span>
              <span className="ds-dc-mn">{v.means}</span>
              <span className="ds-dc-ex">
                <Example k={v.key} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Stage>
  );
}
