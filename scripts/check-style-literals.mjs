#!/usr/bin/env node
// check:style：站点样式里写死的颜色、字号、间距、圆角只许减不许增。
//
// 本站讲的是「值不手抄」，可站点自己的样式里还有几百处字面值（拆仓时从旧站带来的）。一次改完不现实，
// 所以按文件记一份基线（scripts/style-literals-baseline.json），每个文件每一类的数目：
// - 比基线多：判红。新写的样式用令牌（--fs-*、--space-*、--r-*，颜色用语义色）。
// - 比基线少：也判红，提示跑 `node scripts/check-style-literals.mjs --update` 把基线降下来，免得省下的名额被后来的字面值悄悄占回去。
// - 基线里有、磁盘上没了的文件：同上，要更新基线。
//
// 扫 git 跟踪的 site/src 下的 .css。注释不算。四类：
// - color：#rgb / #rrggbb / #rrggbbaa，rgb( rgba( hsl( hsla( 后面直接跟数字的写法；
// - font：font-size 或 font 简写里的 px / rem 数值；
// - space：margin、padding、gap、inset、top/right/bottom/left 里的 px 数值（0 不算）；
// - radius：border-radius 里的 px 数值（0 不算；999px 一类的「全圆」照算，用 --r-* 或 50% 以外的写法要有理由）。
// 示意图（按真实像素画、整体缩放）同样计数，进基线；以后要放行再单独加白名单，不在这里默认放过。
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BASELINE = resolve(root, "scripts/style-literals-baseline.json");
export const KINDS = ["color", "font", "space", "radius"];

/** 去掉块注释，保留换行（行号不变）。 */
export function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
}

const COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(\s*[\d.]/g;
// 带符号：`-8px` 也算；前面紧挨字母、点、连字符的（标识符里的数字）不算
const PX = /(?<![\w.-])-?(\d*\.?\d+)(px|rem)\b/g;

/** 一条声明 `prop: value` 里的字面值，按类数。 */
export function declHits(prop, value) {
  const out = { color: 0, font: 0, space: 0, radius: 0 };
  const p = prop.trim().toLowerCase();
  if (p.startsWith("--")) {
    // 局部变量也算：写的是颜色就数颜色，别的不猜用途
    out.color += (value.match(COLOR) ?? []).length;
    return out;
  }
  out.color += (value.match(COLOR) ?? []).length;
  const nums = [...value.matchAll(PX)].filter((m) => Number(m[1]) !== 0);
  if (p === "font-size" || p === "font") out.font += nums.filter((m) => m[2] === "px" || m[2] === "rem").length;
  else if (/^(margin|padding|gap|row-gap|column-gap|inset)(-|$)|^(top|right|bottom|left)$/.test(p))
    out.space += nums.filter((m) => m[2] === "px").length;
  else if (/^border(-[a-z]+)*-radius$/.test(p)) out.radius += nums.length;
  return out;
}

/** 一份样式表按类的计数，和每处命中的行号（给报错用）。 */
export function count(text) {
  const totals = { color: 0, font: 0, space: 0, radius: 0 };
  const where = [];
  // 按 `{` `}` `;` 切段：后面跟着 `{` 的是选择器或 @规则的前半，不是声明（选择器里的冒号、#id 都不算）；
  // 其余段里第一个冒号前是属性、后面是值（值可以跨行，比如多层 box-shadow）
  const src = stripComments(text);
  const lines = src.split("\n");
  const seg = /[^{};]+/g;
  for (const m of src.matchAll(seg)) {
    const end = m.index + m[0].length;
    if (src[end] === "{") continue;
    const d = /^\s*(--[\w-]+|[a-zA-Z-]+)\s*:([\s\S]*)$/.exec(m[0]);
    if (!d) continue;
    const h = declHits(d[1], d[2]);
    const start = m.index + m[0].indexOf(d[1]);
    const line = src.slice(0, start).split("\n").length;
    for (const k of KINDS) {
      if (h[k]) {
        totals[k] += h[k];
        where.push({ line, kind: k, text: (lines[line - 1] ?? "").trim().slice(0, 100) });
      }
    }
  }
  return { totals, where };
}

function trackedCss() {
  return execFileSync("git", ["ls-files", "site/src"], { cwd: root, encoding: "utf8" })
    .split("\n")
    .filter((f) => f.endsWith(".css"));
}

export function scan() {
  const out = {};
  for (const f of trackedCss()) {
    const { totals } = count(readFileSync(resolve(root, f), "utf8"));
    if (KINDS.some((k) => totals[k])) out[f] = totals;
  }
  return out;
}

/** 对照基线：返回问题清单，空表示通过。 */
export function compare(now, base) {
  const problems = [];
  const files = new Set([...Object.keys(now), ...Object.keys(base)]);
  for (const f of [...files].sort()) {
    for (const k of KINDS) {
      const a = now[f]?.[k] ?? 0;
      const b = base[f]?.[k] ?? 0;
      if (a > b) problems.push({ file: f, kind: k, now: a, base: b, up: true });
      else if (a < b) problems.push({ file: f, kind: k, now: a, base: b, up: false });
    }
  }
  return problems;
}

function main() {
  const now = scan();
  if (Object.keys(now).length === 0 && trackedCss().length === 0) {
    console.error("check:style：没有找到 site/src 下的 .css，没扫到东西。");
    process.exit(1);
  }
  if (process.argv.includes("--update")) {
    writeFileSync(BASELINE, `${JSON.stringify(now, null, 2)}\n`);
    console.log(`check:style：基线已写入 ${Object.keys(now).length} 个文件。`);
    return;
  }
  const base = JSON.parse(readFileSync(BASELINE, "utf8"));
  const problems = compare(now, base);
  if (problems.length === 0) return;
  for (const p of problems.filter((x) => x.up)) {
    console.error(`${p.file}：${p.kind} 字面值 ${p.base} → ${p.now}，多了 ${p.now - p.base} 处。改用令牌。`);
    const { where } = count(readFileSync(resolve(root, p.file), "utf8"));
    for (const w of where.filter((x) => x.kind === p.kind)) console.error(`  ${p.file}:${w.line}  ${w.text}`);
  }
  const down = problems.filter((x) => !x.up);
  for (const p of down) console.error(`${p.file}：${p.kind} 字面值 ${p.base} → ${p.now}，比基线少。`);
  if (down.length) console.error("字面值少了：跑 `node scripts/check-style-literals.mjs --update` 把基线降下来，一起提交。");
  process.exit(1);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
