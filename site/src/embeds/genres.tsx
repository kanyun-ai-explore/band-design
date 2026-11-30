// 曲风 icon 样张：完整版（带英文流派名）放在方底板上，旁边写适合什么工坊。
// React 版，原件是旧 VitePress 站的 Genres.vue。
import type { ReactNode } from "react";
import { GENRE_LIST, genreSvg } from "./assets";
import "./genres.css";

const GENRES = GENRE_LIST.map((g) => ({ ...g, svg: genreSvg(g.id, "genre") }));

export function Genres(): ReactNode {
  return (
    <ul className="ds-gn">
      {GENRES.map((g) => (
        <li key={g.id}>
          {/* biome-ignore lint/security/noDangerouslySetInnerHtml: 令牌包里的 SVG，构建时引入 */}
          <span className="ds-gn-plate" dangerouslySetInnerHTML={{ __html: g.svg }} />
          <span className="ds-gn-tx">
            <b>
              {g.zh} <code>genre:{g.id}</code>
            </b>
            <span>{g.means}</span>
            <span className="ds-gn-motif">{g.motif}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
