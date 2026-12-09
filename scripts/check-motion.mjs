#!/usr/bin/env node
// 动效门禁：packages/tokens 与 packages/design 源码的过渡与动画时长、缓动只用 Band Design token。
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const TOKENS = "packages/tokens/src/tokens.css";
export const SCOPE = ["packages/design/src", "packages/tokens/src"];
const EXT = /\.(css|tsx?|mts)$/;

function stripComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:\\])\/\/[^\n]*/g, "$1");
}

export function scanned(path) {
  return (
    EXT.test(path) &&
    SCOPE.some((d) => path.startsWith(`${d}/`)) &&
    !/\.(test|spec)\.[^/]+$/.test(path) &&
    !path.includes("/__tests__/")
  );
}

const HEAD =
  /\b(transition|animation)(-duration|-delay|-timing-function|Duration|Delay|TimingFunction)?["'`]?\s*(?::|=(?!=))\s*/g;

function valueAt(src, at) {
  const q = src[at];
  if (q === '"' || q === "'" || q === "`") {
    const end = src.indexOf(q, at + 1);
    return src.slice(at + 1, end === -1 ? undefined : end);
  }
  const rest = src.slice(at);
  const end = rest.search(/[;}"'`]/);
  return end === -1 ? rest : rest.slice(0, end);
}

const LITERAL_TIME = /(?<![\w.-])(-?\d*\.?\d+)(ms|s)\b/g;
const KEYWORD = /(?<![\w-])(ease|ease-in|ease-out|ease-in-out)(?![\w-])/g;

function segments(value) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (c === "(") depth++;
    else if (c === ")") depth = Math.max(0, depth - 1);
    else if (c === "," && depth === 0) {
      out.push(value.slice(start, i));
      start = i + 1;
    }
  }
  out.push(value.slice(start));
  return out;
}

export function motionProblems(text, { isTokens = false } = {}) {
  const out = [];
  const src = stripComments(text);
  for (const m of src.matchAll(HEAD)) {
    const value = valueAt(src, m.index + m[0].length);
    const line = src.slice(0, m.index).split("\n").length;
    const shown = `${m[0]}${value}`.replace(/\s+/g, " ").trim().slice(0, 120);
    for (const t of value.matchAll(LITERAL_TIME)) {
      if (Number.parseFloat(t[1] ?? "") === 0) continue;
      out.push([line, `写死的时长 ${t[0]}，改用时长 token`, shown]);
    }
    if (!isTokens && /cubic-bezier\(/.test(value))
      out.push([line, "写死的曲线，改用 --ease / --ease-exit / --ease-spring", shown]);
    for (const seg of segments(value)) {
      for (const k of seg.matchAll(KEYWORD)) {
        if (k[1] === "ease-in-out" && /\binfinite\b/.test(seg)) continue;
        out.push([line, `缓动关键字 ${k[1]}，改用 --ease / --ease-exit`, shown]);
      }
    }
  }
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = execFileSync("git", ["ls-files", "-z", "--", ...SCOPE], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\0")
    .filter((f) => f && scanned(f));
  const entries = files.map((file) => ({ file, text: readFileSync(resolve(root, file), "utf8") }));
  const problems = [];
  if (!entries.some((e) => e.file === TOKENS))
    problems.push(`扫描范围里没有 ${TOKENS}，范围不对？`);
  for (const { file, text } of entries) {
    for (const [line, why, shown] of motionProblems(text, { isTokens: file === TOKENS })) {
      problems.push(`${file}:${line}  ${why}：${shown}`);
    }
  }
  if (problems.length > 0) {
    console.error(`check:motion：${problems.length} 处问题`);
    for (const p of problems) console.error(`  ${p}`);
    process.exit(1);
  }
  console.log(`✓ check:motion：${entries.length} 个文件，时长与缓动都走 token`);
}
