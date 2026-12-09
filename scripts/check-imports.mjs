#!/usr/bin/env node
// check:imports：页面、示例、文档里的 import 只许写 `from "band-design"`（根入口）。
// 写子路径（`band-design/components`、`band-design/markdown`……）或旧包 `@kanyun-ai-infra/band-plugin-react[/…]`
// 都判红：用户照着页面抄，会引错包。
//
// 用法：
// - `node scripts/check-imports.mjs`：扫本仓 git 跟踪的源码与文档（.md .ts .tsx .mjs .js .json，锁文件除外）。
// - `node scripts/check-imports.mjs dist`：扫构建产物。组件页的 md 原文与渲染后的 html 作为字符串打进 .js，所以 .js 也扫。
// 命中打印 文件:行 与片段，退出 1；没有可扫的文件也退出 1（防空跑）。
//
// 判据只认 import 的写法：`from "<模块>"`、`import("<模块>")`、`import "<模块>"`、`require("<模块>")`。
// 产物里 band-design 自己的运行时会把 `"band-design/components"` 当样式标签的键写进 .js，那不是 import 写法，不算。
// 先去掉 html 标签、还原引号实体（代码高亮把 `from` 和模块名拆在两个 span 里），再去掉字符串里的反斜杠转义。
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const SPEC = String.raw`(?:band-design\/[\w./-]+|@kanyun-ai-infra\/band-plugin-react(?:\/[\w./-]+)?)`;
const Q = String.raw`["'\x60]`;
const IMPORT_RE = new RegExp(
  String.raw`(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)${Q}(${SPEC})${Q}`,
  "g",
);

/** 一段文本里所有违规 import 的模块名（按出现顺序）。 */
export function hits(text) {
  const plain = text
    .replace(/<[^>]*>/g, "")
    .replace(/&quot;|&#34;|&#x22;/gi, '"')
    .replace(/&#39;|&#x27;|&apos;/gi, "'")
    .replace(/\\(["'\x60])/g, "$1");
  return [...plain.matchAll(IMPORT_RE)].map((m) => m[1]);
}

const TEXT_EXT = /\.(html|md|txt|json|js|mjs|ts|tsx)$/i;
const SKIP = new Set(["pnpm-lock.yaml", "scripts/check-imports.mjs", "scripts/check-imports.test.mjs"]);

function walk(dir) {
  const out = [];
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, f.name);
    if (f.isDirectory()) out.push(...walk(p));
    else if (TEXT_EXT.test(f.name) && !f.name.endsWith(".map")) out.push(p);
  }
  return out;
}

function sourceFiles() {
  return execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8" })
    .split("\n")
    .filter((f) => f && TEXT_EXT.test(f) && !SKIP.has(f) && !f.startsWith("packages/design/"))
    .map((f) => join(root, f))
    .filter((f) => existsSync(f));
}

function main(args) {
  const files = args.length
    ? args.flatMap((a) => {
        const p = resolve(a);
        if (!existsSync(p)) {
          console.error(`check:imports：${a} 不存在`);
          process.exit(1);
        }
        return statSync(p).isDirectory() ? walk(p) : [p];
      })
    : sourceFiles();
  if (!files.length) {
    console.error("check:imports：没有可扫的文件");
    process.exit(1);
  }
  let bad = 0;
  for (const f of files) {
    const lines = readFileSync(f, "utf8").split("\n");
    lines.forEach((line, i) => {
      for (const spec of hits(line)) {
        bad++;
        console.error(`${f.replace(`${root}/`, "")}:${i + 1}: import 写成了 "${spec}"，应为 "band-design"`);
      }
    });
  }
  if (bad) {
    console.error(`check:imports：${bad} 处 import 没从 band-design 根入口引`);
    process.exit(1);
  }
  console.log(`check:imports：扫了 ${files.length} 个文件，import 都从 band-design 根入口引`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
