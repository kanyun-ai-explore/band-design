#!/usr/bin/env node
// Band Design token 对比度检查：浅色、深色两套 token 下，每一对前景 / 背景按 WCAG 2.x 算对比度。
// 正文 ≥ 4.5:1，图标、圆点、焦点环这类非文字 ≥ 3:1（1.4.11）。
// 值只读 packages/tokens/src/tokens.css；同时检查 packages/tokens 与 packages/design 样式中的写字 token 用法。
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(resolve(root, "packages/tokens/src/tokens.css"), "utf8");

function blocks(selector) {
  let at = css.indexOf(selector);
  if (at < 0) throw new Error(`tokens.css 里没有 ${selector}`);
  const vars = new Map();
  while (at >= 0) {
    const open = css.indexOf("{", at + selector.length - 1);
    const close = css.indexOf("}", open);
    for (const m of css.slice(open + 1, close).matchAll(/--([\w-]+):\s*([^;]+);/g)) {
      vars.set(m[1], m[2].trim());
    }
    at = css.indexOf(selector, close + 1);
  }
  return vars;
}

const light = blocks(":root {");
const darkMedia = blocks(':root:not([data-theme="light"]) {');
const dark = blocks(':root[data-theme="dark"] {');

for (const k of new Set([...dark.keys(), ...darkMedia.keys()])) {
  if (darkMedia.get(k) !== dark.get(k)) {
    console.error(
      `✗ 深色 token --${k} 两份不一致：media 里 ${darkMedia.get(k)}，[data-theme=dark] 里 ${dark.get(k)}`,
    );
    process.exit(1);
  }
}
const themes = { 浅色: light, 深色: new Map([...light, ...dark]) };

function parse(value) {
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join("") : hex[1];
    return [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16)).concat(1);
  }
  const rgba = value.match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/,
  );
  if (rgba)
    return [
      Number(rgba[1]),
      Number(rgba[2]),
      Number(rgba[3]),
      rgba[4] === undefined ? 1 : Number(rgba[4]),
    ];
  throw new Error(`认不出的颜色：${value}`);
}

function color(theme, name) {
  const [top, under] = name.split("/");
  let raw = top.startsWith("--") ? theme.get(top.slice(2)) : top;
  for (let m = raw?.match(/^var\(--([\w-]+)\)$/); m; m = raw?.match(/^var\(--([\w-]+)\)$/)) {
    raw = theme.get(m[1]);
  }
  if (raw === undefined) throw new Error(`没有 token ${top}`);
  const c = parse(raw);
  if (c[3] === 1) return c;
  if (!under) throw new Error(`${top} 带透明度，要写它叠在哪个底上（${top}/--panel）`);
  const b = color(theme, under);
  return [0, 1, 2].map((i) => c[i] * c[3] + b[i] * (1 - c[3])).concat(1);
}

function luminance([r, g, b]) {
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT = 4.5;
const ICON = 3;
const SURFACES = ["--bg", "--side-solid", "--panel", "--sunk", "--fill-2/--panel"];
const DIFF_SURFACES = ["--sunk", "--shiki-diff-add/--sunk", "--shiki-diff-del/--sunk"];
const DIFF_TEXT = [
  "--shiki-foreground",
  "--muted",
  "--shiki-diff-function",
  ...[
    "keyword",
    "string",
    "string-expression",
    "constant",
    "parameter",
    "punctuation",
    "link",
    "inserted",
    "deleted",
    "changed",
  ].map((token) => `--shiki-token-${token}`),
];

const PAIRS = [
  ["--viz-ink", "--panel", ICON, "读数图上的点与线"],
  ["--viz-ink", "--fill/--panel", ICON, "当前版本浅底上的读数点与线"],
  ["--viz-base/--panel", "--panel", 0, "数据图参考线（装饰，读数另有数据表）"],
  ...DIFF_TEXT.flatMap((fg) => DIFF_SURFACES.map((bg) => [fg, bg, TEXT, "差异代码块"])),
  ["--ink", "--accent-soft", TEXT, "审改动新增文字"],
  ["--media-ink", "--media", TEXT, "分镜大图舞台与工具条"],
  ...["--ink", "--muted"].flatMap((fg) =>
    SURFACES.map((bg) => [
      fg,
      bg,
      TEXT,
      fg === "--ink" ? "正文" : "次要文字、提示、时间、占位符",
    ]),
  ),
  ...SURFACES.map((bg) => ["--faint", bg, TEXT, "弃用的别名（= --muted）"]),
  ...["accent-text", "ok", "warn", "bad", "wait", "idle"].flatMap((s) =>
    [`--${s.replace("-text", "")}-soft`, "--panel", "--bg", "--sunk"].map((bg) => [
      `--${s}`,
      bg,
      TEXT,
      s === "accent-text" ? "蓝字：链接、状态标签" : `${s} 字：状态标签、提示`,
    ]),
  ),
  ["--accent-ink", "--accent", TEXT, ".btn 蓝底、.pin.queued / .pin.running"],
  ["--primary-ink", "--primary", TEXT, ".btn.primary、勾选框里的勾"],
  ["--panel", "--ink", TEXT, ".pin.draft"],
  ["--panel", "--wait", TEXT, ".pin.awaiting"],
  ["--panel", "--ok", TEXT, ".pin.resolved"],
  ["--panel", "--bad", TEXT, ".glyph.failed"],
  ["--panel", "--warn", TEXT, ".pin.open、高亮底上的文字"],
  ["--ink", "--warn-soft", TEXT, "琥珀浅底上的正文"],
  ...["--accent", "--ok", "--bad", "--wait", "--idle", "--warn", "--muted"].flatMap((fg) =>
    ["--panel", "--bg", "--side-solid"].map((bg) => [
      fg,
      bg,
      ICON,
      fg === "--muted" ? "虚线圈、下拉箭头、控件悬停边" : `${fg.slice(2)}：圆点、图标、焦点环`,
    ]),
  ),
  ...["--panel", "--sunk"].map((bg) => [
    "--control-edge",
    bg,
    ICON,
    ".field、.checkbox / .radio / .switch 的边",
  ]),
  [
    "--control-edge",
    "--fill/--panel",
    ICON,
    "控件落在浅底上的边（--fill）",
    "深色下不到 3:1，待整体调整 --control-edge",
  ],
  [
    "--control-edge",
    "--fill-2/--panel",
    ICON,
    "控件落在浅底上的边（--fill-2，行悬停）",
    "深色下不到 3:1，待整体调整 --control-edge",
  ],
  ["--muted", "--fill/--panel", ICON, ".field.fill 的底线"],
  [
    "--rule-strong/--panel",
    "--panel",
    ICON,
    "分隔线、卡片描边；容器的键盘焦点描边",
    "浅 1.51 / 深 1.71 不到 3:1，待定",
  ],
  ["--rule/--panel", "--panel", 0, "分隔线（装饰，1.4.11 不计）"],
];

const USAGE_EXT = /\.(css|tsx?)$/;
const TEXT_INSTEAD = { faint: "--muted", accent: "--accent-text" };
const FAMILIES = [/^warn(-|$)/];
const tokenName = (t) => t.split("/")[0].slice(2);
const textFg = new Set(
  PAIRS.filter((p) => p[2] === TEXT && p[0].startsWith("--")).map((p) => tokenName(p[0])),
);
const listed = new Set(
  PAIRS.flatMap((p) => [p[0], p[1]])
    .filter((t) => t.startsWith("--"))
    .map(tokenName),
);

export function usageProblems(text) {
  const out = [];
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    for (const m of line.matchAll(/(?<![-\w])color\s*:\s*["'`]?\s*var\(\s*--([\w-]+)/g)) {
      const t = m[1];
      if (t in TEXT_INSTEAD) out.push([i + 1, `color: var(--${t}) 写字，改用 ${TEXT_INSTEAD[t]}`]);
      else if (!textFg.has(t) && themes.浅色.has(t))
        out.push([i + 1, `color: var(--${t}) 写字，清单里没有它当正文前景的一对`]);
    }
    for (const m of line.matchAll(/var\(\s*--([\w-]+)/g)) {
      const t = m[1];
      if (FAMILIES.some((f) => f.test(t)) && !listed.has(t))
        out.push([i + 1, `var(--${t}) 不在对比度清单里，先把它的搭配加进 PAIRS`]);
    }
  });
  return out;
}

function scanPackages() {
  const usage = [];
  const files = execFileSync("git", ["ls-files", "-z", "--", "packages/tokens/src", "packages/design/src"], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\0")
    .filter((f) => f && USAGE_EXT.test(f) && !/\.test\.[jt]sx?$/.test(f));
  for (const f of files) {
    for (const [line, msg] of usageProblems(readFileSync(resolve(root, f), "utf8"))) {
      usage.push(`${f}:${line}  ${msg}`);
    }
  }
  return usage;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const usage = scanPackages();
  let failed = 0;
  let pending = 0;
  const passedButWaiting = [];
  for (const [fg, bg, min, , wait] of PAIRS) {
    const cells = Object.values(themes).map((theme) => ratio(color(theme, fg), color(theme, bg)));
    const bad = cells.some((r) => r < min);
    if (bad && wait) pending++;
    else if (bad) {
      failed++;
      console.error(`✗ ${fg} on ${bg} ≥${min}  ${cells.map((c) => c.toFixed(2)).join(" / ")}`);
    } else if (wait) {
      passedButWaiting.push(`${fg} on ${bg}`);
    }
  }
  for (const item of passedButWaiting) console.error(`✗ ${item} 已达标，请移出待裁清单`);
  for (const u of usage) console.error(`✗ ${u}`);
  if (failed > 0 || passedButWaiting.length > 0 || usage.length > 0) process.exit(1);
  console.log(
    `✓ check:tokens-contrast：${PAIRS.length - pending} 对前景 / 背景在浅色、深色下都达标${pending > 0 ? `（${pending} 对待裁）` : ""}`,
  );
}
