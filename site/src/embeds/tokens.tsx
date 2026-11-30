import tokens from "virtual:token-values";
// 令牌样张：值来自构建时解析的 tokens.css（virtual:token-values），色块直接用 var(--x) 画，跟着站点的深浅色切。
// React 版，原件是旧 VitePress 站的 Tokens.vue。
import type { CSSProperties, ReactNode } from "react";
import "./tokens.css";

type Group = "status" | "neutral" | "avatar" | "radius" | "shadow" | "motion";

const GROUPS: Record<Group, string[]> = {
  status: [
    "accent",
    "accent-text",
    "accent-soft",
    "warn",
    "warn-soft",
    "wait",
    "wait-soft",
    "ok",
    "ok-soft",
    "bad",
    "bad-soft",
    "idle",
    "idle-soft",
    "primary",
  ],
  neutral: [
    "bg",
    "panel",
    "sunk",
    "ink",
    "muted",
    "rule",
    "rule-strong",
    "control-edge",
    "fill",
    "fill-2",
    "fill-3",
  ],
  avatar: ["av1", "av2", "av3", "av4", "av5"],
  radius: ["r-sm", "r", "r-lg", "r-xl"],
  shadow: ["shadow-card", "shadow-pop", "shadow-float"],
  motion: ["sixteenth", "eighth", "beat", "bar", "ease"],
};

function sampleStyle(group: Group, name: string): CSSProperties {
  if (group === "status" || group === "neutral" || group === "avatar")
    return { background: `var(${name})` };
  if (group === "radius") return { borderRadius: `var(${name})` };
  if (group === "shadow") return { boxShadow: `var(${name})` };
  return {
    "--d": name === "--ease" ? "var(--bar)" : `var(${name})`,
    "--e": name === "--ease" ? "var(--ease)" : "linear",
  } as CSSProperties;
}

export function Tokens({ group }: { group: Group }): ReactNode {
  const rows = (GROUPS[group] ?? [])
    .map((n) => tokens.find((t) => t.name === `--${n}`))
    .filter((t) => t !== undefined);
  return (
    <ul className={`ds-tk ds-tk-${group}`}>
      {rows.map((t) => (
        <li key={t.name}>
          <span className="ds-tk-sample" aria-hidden="true" style={sampleStyle(group, t.name)}>
            {group === "motion" ? <i /> : null}
          </span>
          <code className="ds-tk-nm">{t.name}</code>
          <span className="ds-tk-val">
            {t.light}
            {t.dark && t.dark !== t.light ? (
              <>
                <br />
                {t.dark}
              </>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
