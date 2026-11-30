// D 段：谁在演。上面八块方底板是工坊的曲风 icon（乐队），按十六分音符一块块亮起；下面一排圆是演奏者：
// 人用名字首字，Rondo 用标志里的蓝色符头，工坊 Agent 各拿一件乐器，按拍子一个个进场。
// React 版，原件是旧 VitePress 站的 Lineup.vue。
import type { CSSProperties, ReactNode } from "react";
import { GENRE_LIST, INSTRUMENTS, NOTEHEAD_SVG, genreSvg } from "./assets";
import { type LiveProps, Stage } from "./live-demo";
import "./demo-lineup.css";

// 身份页同时有这段演示和曲风表，SVG 的 id 前缀与曲风表（genre-）错开
const GENRES = GENRE_LIST.map((g) => ({ ...g, svg: genreSvg(g.id, "lineup-genre") }));
const order = (i: number) => ({ "--i": i }) as CSSProperties;

export function DemoLineupBody({ seen }: LiveProps): ReactNode {
  return (
    <Stage className="ds-dl" label="曲风 icon 与演奏者头像">
      <div className={seen ? "ds-dl-wrap ds-dl-in" : "ds-dl-wrap"}>
        <ul className="ds-dl-plates">
          {GENRES.map((g, i) => (
            <li key={g.id} style={order(i)} title={g.means}>
              <span
                className="ds-dl-plate"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: 令牌包里的 SVG，构建时引入
                dangerouslySetInnerHTML={{ __html: g.svg }}
              />
              <span className="ds-dl-gn">{g.zh}</span>
            </li>
          ))}
        </ul>
        <p className="ds-dl-rule">
          <span className="ds-dl-sq" aria-hidden="true" />
          方的是乐队：工坊 icon，带英文流派名
        </p>

        <div className="ds-dl-players">
          <ul className="ds-dl-lead">
            <li style={order(0)}>
              <span className="av ds-dl-xl" style={{ background: "var(--av1)" }}>
                周
              </span>
              <span className="ds-dl-pn">人 · 名字首字</span>
            </li>
            <li className="ds-dl-rondo" style={order(1)}>
              <span
                className="av bot ds-dl-xl"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定的符头 SVG
                dangerouslySetInnerHTML={{ __html: NOTEHEAD_SVG }}
              />
              <span className="ds-dl-pn">Rondo · 默认 Agent</span>
            </li>
          </ul>
          <ul className="ds-dl-section" aria-label="工坊 Agent 的乐器">
            {INSTRUMENTS.map((it, i) => (
              <li key={it.id} style={order(i + 2)}>
                <span
                  className="av bot ds-dl-lg"
                  // biome-ignore lint/security/noDangerouslySetInnerHtml: 令牌包里的 SVG，构建时引入
                  dangerouslySetInnerHTML={{ __html: it.svg }}
                />
                <span className="ds-dl-pn">{it.zh}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="ds-dl-rule">
          <span className="ds-dl-ci" aria-hidden="true" />
          圆的是演奏者：人、Rondo 和工坊自己的 Agent
        </p>
      </div>
    </Stage>
  );
}
