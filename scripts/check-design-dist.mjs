#!/usr/bin/env node
// check:design-dist：设计站产物（dist）的页面文本里不许有内部字样（AGENTS.md「只放能公开的东西」）。
// 用法：node scripts/check-design-dist.mjs [dist 目录，缺省 dist]；命中打印 文件:行 与片段，退出 1；目录不存在或没有可扫的文件也退出 1（防空跑）。
//
// 判据：
// - 扫 .html / .md / .txt / .json 和 .js：站点是 React 单页，组件页的正文（md 原文与渲染后的 html）作为字符串打进 .js，
//   不扫 .js 就抓不到页面里写的仓库路径。.css 也扫（样式源文件的注释里可能写着流程编号与内部文档路径，独立成资产就会上线）；.map 不扫。
// - .js 里包名作为 import 标识出现是正常的：`@kanyun-ai-infra/band-*` 先剔掉（见下）。
// - 不抹注释：tokens.css 一类源文件的注释一旦被 `?raw`（含 `?foo&raw`、
//   `import.meta.glob(..., { query: "?raw" })`）当字符串打进 .js 就会上线，这正是要抓的形态。
// - 字样：卡号形态、lead 地址、Band 主仓的仓库路径（见 REPO_DIRS，另加 docs 下的计划与设计稿目录）、
//   `@kanyun-ai-infra/`，以及内部域名、内部账号名、公司名与 gitlab 字样。
// - `@kanyun-ai-infra/band-<名字>[/子路径]` 是公开 npm 包名，页面里的 import 示例必然出现，先剔掉再判；
//   `@kanyun-ai-infra/` 后面不是 `band-` 的 scope 包仍判红。
// - 内部词在本文件里按片段写、运行时拼出：这个脚本随仓公开，自己不能带着完整的内部字样。
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const j = (...parts) => parts.join("");

export const TEXT_EXT = /\.(html|md|txt|json|js|mjs|css)$/i;

/**
 * Band 主仓的一级目录（docs 除外）：本站内容是从那个仓迁来的，页面里出现 `<目录>/名字`，多半是把主仓路径写进了对外页面。
 * 不收本仓自己的一级目录（`.github`、`scripts` 等）：它们在本仓里是真目录，`scripts/serve.mjs` 这类字样不是泄露，
 * 收进来只会误报。`check-design-dist.test.mjs` 对本仓的 `git ls-tree` 比对，两边撞名就红。
 * docs 不整个禁（页面可以链 /docs 站），只禁 docs 下的计划与设计稿两个目录。
 */
export const REPO_DIRS = [
  ".agents",
  ".changes",
  "agent-plugins",
  j("agent", "hub"),
  "apps",
  "examples",
  "execution-image",
  "patches",
  "plugins",
  "skills",
  "specs",
  "tests",
];

const dirAlt = [...REPO_DIRS, "packages", "docs"].map((d) => d.replace(/[.]/g, "\\.")).join("|");

/** 先从文本里剔掉的放行片段：公开的 band-* 包名（含子路径）；子路径段是仓库一级目录名就不吞，留给 TERMS 判。 */
export const ALLOW = new RegExp(
  `@kanyun-ai-infra/band-[a-z0-9-]+(?:/(?!(?:${dirAlt})/)[a-z0-9._-]+)*`,
  "g",
);

// 仓库路径前缀之前不能是：字母数字或连字符（避开 latests/ 这类普通词）；`段名/`（站内地址如 `/design/tests/…`、
// `https://…/tests/…`，是页面路由不是仓库路径）；单独的 `./`（站内相对链接 `./tests.md`）。
// 段名不含 `_`：放行的包名先换成等长的 `_` 占位，`band-x/packages/y` 剔掉包名后是 `______/packages/y`，要照样判红。
// `../packages/…` 照样判红：往上跳出站点目录的相对路径正是主仓路径泄露的样子（拆仓前出过）。
// 后面要跟名字。
const P = "(?<![A-Za-z0-9-])(?<![A-Za-z0-9-]/)(?<!(?:^|[^.])\\./)";
// 路径前缀后面跟名字、模板变量或字符串引号（JSX 编译后 `"examples/",d` 的斜杠后是引号）
const NEXT = "[A-Za-z0-9._@$\\{\"'`<]";
export const TERMS = [
  // 卡号形态：前后不能连着字母或连字符，免得误报 Vite 给 credit-card 图标生成的 chunk 哈希（如 ./credit-card-2BsOyeD6.js）
  { name: "card-<数字>", re: /(?<![A-Za-z0-9-])card-[0-9]+(?![A-Za-z])/g },
  { name: j("band", "/lead"), re: new RegExp(j("band", "\\/lead"), "g") },
  ...REPO_DIRS.map((d) => ({
    name: `${d}/`,
    re: new RegExp(`${P}${d.replace(/[.]/g, "\\.")}/(?=${NEXT})`, "g"),
  })),
  // packages/ 已成为本仓一级目录（packages/design、packages/tokens），不能留在 REPO_DIRS，
  // 仍禁 Band 主仓的其它包路径（packages/plugin-react/...）以及跳出站点目录的 ../packages/...
  {
    name: "packages/",
    re: new RegExp(
      `(?:(?:\\.\\./)+packages/(?=${NEXT})|${P}packages/(?!(?:design|tokens)/)(?=${NEXT}))`,
      "g",
    ),
  },
  { name: j("docs", "/plans"), re: new RegExp(j("docs\\/", "plans"), "g") },
  { name: j("docs", "/design/"), re: new RegExp(j("docs\\/", "design\\/"), "g") },
  { name: "@kanyun-ai-infra/", re: /@kanyun-ai-infra\//g },
  {
    name: "内部域名/人名",
    re: new RegExp(j("zhen", "guanyu|", "kris", "lavten|", "kan", "yun(?!-ai-infra)"), "gi"),
  },
  { name: "gitlab", re: /gitlab/gi },
];

/** @param {{path: string, text: string}[]} files @returns {{path: string, line: number, term: string, snippet: string}[]} */
export function problems(files) {
  const out = [];
  for (const { path, text } of files) {
    if (!TEXT_EXT.test(path)) continue;
    // 压缩后的 HTML / JSON 常常只有一行，按行报会没有定位价值；放行片段先换成等长占位，列号不漂
    const lines = text.split("\n");
    lines.forEach((raw, i) => {
      const line = raw
        .replaceAll("https://kanyun-ai-explore.github.io/band/", (m) => "_".repeat(m.length))
        // 站点顶栏的 GitHub 入口指向本仓（公开）；仓名后面再接字母、数字、`-`、`_`、`.` 的变体照样判红
        .replace(/https:\/\/github\.com\/kanyun-ai-explore\/band-design(?![\w.-])/g, (m) => "_".repeat(m.length))
        .replace(ALLOW, (m) => "_".repeat(m.length));
      for (const { name, re } of TERMS) {
        for (const m of line.matchAll(re)) {
          const from = Math.max(0, m.index - 30);
          out.push({
            path,
            line: i + 1,
            term: name,
            snippet: raw.slice(from, m.index + 50).trim(),
          });
        }
      }
    });
  }
  return out;
}

function walk(dir, base = dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full, base));
    else if (TEXT_EXT.test(e.name))
      out.push({ path: full.slice(base.length + 1), text: readFileSync(full, "utf8") });
  }
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = resolve(process.argv[2] ?? join(root, "dist"));
  if (!existsSync(dir)) {
    console.error(`check:design-dist：${dir} 不存在，先构建`);
    process.exit(1);
  }
  const files = walk(dir);
  if (files.length === 0) {
    console.error(`check:design-dist：${dir} 里没有可扫的文本文件`);
    process.exit(1);
  }
  const bad = problems(files);
  for (const p of bad) console.error(`${p.path}:${p.line} [${p.term}] ${p.snippet}`);
  if (bad.length > 0) {
    console.error(`check:design-dist：设计站产物里有 ${bad.length} 处内部字样（见上）`);
    process.exit(1);
  }
  console.log(`check:design-dist：扫了 ${files.length} 个文本文件，干净`);
}
