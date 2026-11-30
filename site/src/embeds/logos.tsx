// 标志样张：浅色、深色两块底板，各放完整版与简版。文件直接从令牌包引入。
// React 版，原件是旧 VitePress 站的 Logos.vue。
import compactDark from "@kanyun-ai-infra/band-tokens/assets/logo/band-mark-compact-dark.svg?url";
import compactLight from "@kanyun-ai-infra/band-tokens/assets/logo/band-mark-compact-light.svg?url";
import markDark from "@kanyun-ai-infra/band-tokens/assets/logo/band-mark-dark.svg?url";
import markLight from "@kanyun-ai-infra/band-tokens/assets/logo/band-mark-light.svg?url";
import type { ReactNode } from "react";
import "./logos.css";

const BOARDS = [
  { key: "light", label: "浅色", mark: markLight, compact: compactLight },
  { key: "dark", label: "深色", mark: markDark, compact: compactDark },
];

export function Logos(): ReactNode {
  return (
    <div className="ds-lg">
      {BOARDS.map((b) => (
        <figure key={b.key} className={`ds-lg-${b.key}`}>
          <div className="ds-lg-art">
            <img src={b.mark} alt="Band 标志" width="160" height="112" />
            <img src={b.compact} alt="Band 标志简版" width="40" height="40" />
          </div>
          <figcaption>{b.label} · 完整版与简版（24px 以下用简版）</figcaption>
        </figure>
      ))}
    </div>
  );
}
