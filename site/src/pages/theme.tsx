/**
 * 主题 · 令牌总表（`/theme/tokens`）：名单由构建时的 virtual:token-names 从 tokens.css 解析（只带名字，不带注释），值从页面上实际生效的 CSS 变量读，
 * 切浅色深色跟着变，不手抄。新加的令牌没匹配任何分组时落进「其他」，条数始终等于 tokens.css 里的令牌数。
 */
import NAMES from "virtual:token-names";
import { useTheme } from "../theme";

type Kind = "color" | "radius" | "size" | "shadow" | "space" | "text";

/** 按名字匹配分组，先匹配的赢；`other` 兜底。 */
const GROUPS: { zh: string; kind: Kind; match: (n: string) => boolean }[] = [
  {
    zh: "底与字",
    kind: "color",
    match: (n) =>
      [
        "bg",
        "glow-a",
        "glow-b",
        "side",
        "side-solid",
        "side-hover",
        "panel",
        "sunk",
        "ink",
        "muted",
        "faint",
        "rule",
        "rule-strong",
        "fill",
        "fill-2",
        "fill-3",
        "media",
        "media-ink",
        "scrim",
      ].includes(n),
  },
  {
    zh: "Agent 蓝与主按钮",
    kind: "color",
    match: (n) =>
      [
        "accent",
        "accent-ink",
        "accent-text",
        "accent-soft",
        "primary",
        "primary-ink",
        "control-edge",
      ].includes(n),
  },
  {
    zh: "状态",
    kind: "color",
    match: (n) => /^(ok|warn|bad|wait|idle)(-dot|-soft)?$/.test(n),
  },
  { zh: "头像色", kind: "color", match: (n) => /^av\d$/.test(n) },
  { zh: "圆角", kind: "radius", match: (n) => /^r(-sm|-lg|-xl)?$/.test(n) },
  { zh: "字号", kind: "size", match: (n) => n.startsWith("fs-") },
  { zh: "字体", kind: "text", match: (n) => n.startsWith("font") || n === "mono" },
  { zh: "间距", kind: "space", match: (n) => /^space-\d$/.test(n) },
  {
    zh: "控件",
    kind: "text",
    match: (n) => n.startsWith("control-h") || n === "hairline" || n === "side-w",
  },
  {
    zh: "阴影与焦点环",
    kind: "shadow",
    match: (n) => n.startsWith("shadow-") || n === "focus-ring",
  },
  {
    zh: "动效",
    kind: "text",
    match: (n) => ["sixteenth", "eighth", "beat", "bar"].includes(n) || n.startsWith("ease"),
  },
  { zh: "层级", kind: "text", match: (n) => n.startsWith("layer-") },
  { zh: "代码高亮", kind: "color", match: (n) => n.startsWith("shiki-") },
  { zh: "其他", kind: "text", match: () => true },
];

const GROUPED = (() => {
  const out = GROUPS.map((g) => ({ ...g, names: [] as string[] }));
  for (const n of NAMES) out.find((g) => g.match(n))?.names.push(n);
  return out.filter((g) => g.names.length > 0);
})();

export function ThemePage() {
  const [theme] = useTheme();
  // setTheme 先改 <html data-theme> 再通知，这里重画时读到的已是新主题的值
  const style = getComputedStyle(document.documentElement);
  const v = (n: string) => style.getPropertyValue(`--${n}`).trim();
  return (
    <article className="ds-article ds-wide">
      <h1>令牌</h1>
      <p className="ds-lede">
        现在看的是{theme === "light" ? "浅色" : "深色"}。这里列 tokens.css 里的全部 {NAMES.length}{" "}
        条令牌；名单从文件解析、值从页面上生效的变量读出来，和产品用的是同一份。
      </p>
      {GROUPED.map((g) => (
        <section key={g.zh} className="ds-group">
          <h2>{g.zh}</h2>
          <div className="ds-tokens">
            {g.names.map((n) => (
              <div key={n} className="ds-token">
                {g.kind === "color" ? (
                  <span className="ds-swatch" style={{ background: `var(--${n})` }} />
                ) : null}
                {g.kind === "radius" ? (
                  <span className="ds-swatch ds-radius" style={{ borderRadius: `var(--${n})` }} />
                ) : null}
                {g.kind === "shadow" ? (
                  <span className="ds-swatch ds-shadow" style={{ boxShadow: `var(--${n})` }} />
                ) : null}
                {g.kind === "size" ? (
                  <span style={{ fontSize: `var(--${n})` }}>字号 Aa</span>
                ) : null}
                {g.kind === "space" ? (
                  <span className="ds-swatch ds-space" style={{ width: `calc(var(--${n}) * 3)` }} />
                ) : null}
                <code>--{n}</code>
                <span className="ds-muted ds-val">{v(n)}</span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </article>
  );
}
