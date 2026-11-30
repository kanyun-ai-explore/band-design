// 头像样张：人、Rondo、六件乐器，三种尺寸。
// React 版，原件是旧 VitePress 站的 Instruments.vue。
import type { ReactNode } from "react";
import { INSTRUMENTS, NOTEHEAD_SVG } from "./assets";
import "./instruments.css";

const SIZES = [16, 24, 44];

/** 一排三种尺寸的机器人头像，里面放一段 SVG。 */
function Bots({ svg }: { svg: string }): ReactNode {
  return (
    <span className="ds-ins-row">
      {SIZES.map((s) => (
        <span
          key={s}
          className="ds-ins-av ds-ins-bot"
          style={{ width: `${s}px`, height: `${s}px` }}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 令牌包里的 SVG，构建时引入
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ))}
    </span>
  );
}

export function Instruments(): ReactNode {
  return (
    <ul className="ds-ins">
      <li>
        <span className="ds-ins-row">
          {SIZES.map((s) => (
            <span
              key={s}
              className="ds-ins-av"
              style={{
                width: `${s}px`,
                height: `${s}px`,
                fontSize: `${Math.round(s * 0.46)}px`,
                background: "var(--av1)",
              }}
            >
              周
            </span>
          ))}
        </span>
        <b>人</b>
        <span>名字首字，五种低饱和底色轮着分</span>
      </li>
      <li>
        <Bots svg={NOTEHEAD_SVG} />
        <b>Rondo</b>
        <span>默认 Agent，标志中间那个蓝色符头</span>
      </li>
      {INSTRUMENTS.map((it) => (
        <li key={it.id}>
          <Bots svg={it.svg} />
          <b>{it.zh}</b>
          <span>{it.en} · 工坊 Agent</span>
        </li>
      ))}
    </ul>
  );
}
