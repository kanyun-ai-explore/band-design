#!/usr/bin/env node
// 界面源码不出衬线字族（标题与正文统一系统无衬线；字标 --font-wordmark 除外）。
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const TOKENS = "packages/tokens/src/tokens.css";
export const SCOPE = ["packages/design/src", "packages/tokens/src"];
const EXT = /\.(css|tsx?|mts)$/;
const SERIF =
  /(?:\bserif\b|\bGeorgia\b|\bSongti\b|\bSTSong\b|\bSimSun\b|\bNSimSun\b|宋体|\bFraunces\b|Noto Serif|Source Han Serif|\bTimes New Roman\b|\bBaskerville\b|\bGaramond\b|\bCambria\b)/i;
const ALLOWED_LINE = /^\s*--font-wordmark\s*:/;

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

export function serifLines(text) {
  const out = [];
  stripComments(text)
    .split("\n")
    .forEach((line, i) => {
      if (ALLOWED_LINE.test(line)) return;
      if (SERIF.test(line.replace(/sans-serif/gi, ""))) out.push([i + 1, line.trim()]);
    });
  return out;
}

export function displayValue(tokensText) {
  const m = stripComments(tokensText).match(/--font-display\s*:\s*([^;]+);/);
  return m?.[1]?.trim();
}

export function fontProblems(entries) {
  const problems = [];
  const tokens = entries.find((e) => e.file === TOKENS);
  if (!tokens) problems.push(`扫描范围里没有 ${TOKENS}，范围不对？`);
  else {
    const v = displayValue(tokens.text);
    if (v !== "var(--font)")
      problems.push(`${TOKENS}：--font-display 应为 var(--font)，现在是 ${v ?? "（没声明）"}`);
  }
  for (const { file, text } of entries)
    for (const [line, src] of serifLines(text))
      problems.push(`${file}:${line}  出现衬线字族：${src.slice(0, 120)}`);
  return problems;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = execFileSync("git", ["ls-files", "-z", "--", ...SCOPE], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\0")
    .filter((f) => f && scanned(f));
  const entries = files.map((file) => ({ file, text: readFileSync(resolve(root, file), "utf8") }));
  const problems = fontProblems(entries);
  if (problems.length > 0) {
    console.error(`check:fonts：${problems.length} 处问题`);
    for (const p of problems) console.error(`  ${p}`);
    process.exit(1);
  }
  console.log(`✓ check:fonts：${entries.length} 个文件，标题走系统无衬线，包源码没有衬线字族`);
}
