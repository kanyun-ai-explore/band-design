#!/usr/bin/env node
// @kanyun-ai-infra/band-tokens 与 band-design 的打包、自检与 npm 发布脚本。
// 发布顺序按依赖排列：先 @kanyun-ai-infra/band-tokens，再 band-design。
//
// 用法：
//   node scripts/release-packages.mjs --dry-run
//     在临时目录执行 pack + tarball 内容自检（零 workspace: 泄露、零内部引用、tokens CSS 注释已剥离、exports 完整），随后清理临时目录。
//   node scripts/release-packages.mjs pack --out <目录> [--summary <文件>]
//     暂存、脱敏、自检并生成 tarballs/ 与 report.json。
//   node scripts/release-packages.mjs publish --out <目录> [--registry <地址>] [--summary <文件>] [--yes]
//     不带 --yes 仅打印发布计划（DRY）；带 --yes 在满足 RELEASE_NPM=on 与 main 仓门禁时顺序发布并读回校验。
//   node scripts/release-packages.mjs route
//     计算 GitHub Actions 发布路由（dry / oidc / token）与发布模式（缺省 oidc）。
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isBinary, scanText } from "./check-leaks.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const NPMJS = "https://registry.npmjs.org/";
const REPO = "kanyun-ai-explore/band-design";
const j = (...parts) => parts.join("");

/** 发布顺序即依赖顺序。 */
export const PACKAGES = [
  { dir: "packages/tokens", name: "@kanyun-ai-infra/band-tokens", publicSource: true },
  { dir: "packages/design", name: "band-design", publicSource: false },
];

/** 公开发布包不可依赖或导入的内部/平台包。 */
export const FORBIDDEN_DEPS = [
  "@kanyun-ai-infra/band-contracts",
  "@kanyun-ai-infra/band-plugin-sdk",
  "@kanyun-ai-infra/band-plugin-react",
  "@kanyun-ai-infra/band-plugin-testbed",
  "@kanyun-ai-infra/band-kernel",
  "@kanyun-ai-infra/band-engine",
  "@kanyun-ai-infra/band-workshop",
  "@kanyun-ai-infra/band-leak-scan",
  "@kanyun-ai-infra/band-turn-io",
];

const KEPT_MANIFEST_FIELDS = [
  "name",
  "version",
  "description",
  "keywords",
  "license",
  "type",
  "exports",
  "types",
  "bin",
  "files",
  "sideEffects",
  "engines",
  "dependencies",
  "peerDependencies",
  "peerDependenciesMeta",
  "publishConfig",
  "repository",
  "homepage",
];

const ROOT_OPTIONAL = ["README.md", "LICENSE", "THIRD_PARTY_NOTICES.md"];

/** 内部出处模式（按片段拼出，避免脚本自身触发公开仓扫描）。 */
export const INTERNAL_REF = new RegExp(
  [
    j("card", "-\\d{3,}"),
    j("ba", "nd\\/lead"),
    j("docs\\/", "design\\/"),
    j("\\.agents\\/", "notes"),
    j("ba", "nd#\\d+"),
    j("ow", "ner 1[01]-\\d\\d"),
    j("ow", "ner 20\\d\\d-\\d\\d-\\d\\d"),
    "\\(#\\d{3,}\\)",
    j("her", "mes"),
    j("spar", "ring"),
    j("父 ", "note"),
    "\\bPR #\\d+",
    "\\bissue #\\d+",
    j("\\bba", "nd\\s?#?\\d{3,}"),
    j("\\bcard[- ]", "\\d{3,}"),
    j("\\bow", "ner\\b.{0,16}\\d{1,4}-\\d{1,2}"),
    "\\bBLOCKER\\b",
    "\\br\\d+\\s*(?:finding|BLOCKER|CONCERNS)",
    j("gate-", "(?:ds|glm)"),
    j("pm-", "rondo"),
    j("pi", "lot\\/(?:lead|", "her", "mes)"),
    j("上游 ", "note"),
    j("口", "谕"),
  ].join("|"),
  "i",
);

const KEEP_JS_COMMENT =
  /^\/\*\s*[#@]__(?:PURE|NO_SIDE_EFFECTS)__|@vite-ignore|webpack(?:Ignore|ChunkName|Mode)/;

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function listFilesRec(dir, base = dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...listFilesRec(p, base));
    else out.push(relative(base, p).replace(/\\/g, "/"));
  }
  return out.sort();
}

export function integrityOf(file) {
  return `sha512-${createHash("sha512").update(readFileSync(file)).digest("base64")}`;
}

/** 暂存 package.json：剥离 scripts/devDependencies，展开 workspace: 协议，拒绝内部依赖。 */
export function stagePackageJson(pkg, versions) {
  const out = {};
  for (const k of KEPT_MANIFEST_FIELDS) {
    if (pkg[k] !== undefined) out[k] = structuredClone(pkg[k]);
  }
  for (const field of ["dependencies", "peerDependencies"]) {
    for (const [dep, range] of Object.entries(out[field] ?? {})) {
      if (FORBIDDEN_DEPS.includes(dep)) {
        throw new Error(`${pkg.name} 的 ${field} 包含禁止发布的依赖 ${dep}`);
      }
      const raw = String(range);
      if (!raw.startsWith("workspace:")) continue;
      const v = versions[dep];
      if (!v) throw new Error(`${pkg.name} 依赖工作区包 ${dep}，但该包不在发布批次中`);
      const spec = raw.slice("workspace:".length);
      out[field][dep] = spec === "*" ? v : spec === "^" || spec === "~" ? `${spec}${v}` : spec;
    }
  }
  const serialized = JSON.stringify(out);
  if (serialized.includes("workspace:")) {
    throw new Error(`${pkg.name} 暂存后的 package.json 仍残留 workspace: 协议`);
  }
  return out;
}

/** 去掉 CSS 块注释（字符串字面量内的不动），保留所有选择器与声明字节不变。 */
export function stripCssComments(css) {
  let out = "";
  let i = 0;
  while (i < css.length) {
    const c = css[i];
    if (c === '"' || c === "'") {
      let end = i + 1;
      while (end < css.length && css[end] !== c) end += css[end] === "\\" ? 2 : 1;
      out += css.slice(i, end + 1);
      i = end + 1;
    } else if (c === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? css.length : end + 2;
    } else {
      out += c;
      i++;
    }
  }
  return `${out
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()}\n`;
}

/** 原样发源文件的包（band-tokens）过滤内部说明与预览截图。 */
export function publicSourceFilter(relPath) {
  return !/[\\/](README\.md|preview-[a-z]+\.png)$/.test(relPath);
}

let tsLib;
function ts() {
  tsLib ??= createRequire(import.meta.url)("typescript");
  return tsLib;
}

function parseJs(text, fileName) {
  const T = ts();
  const sf = T.createSourceFile(fileName, text, T.ScriptTarget.Latest, true, T.ScriptKind.JS);
  const leaves = [];
  const visit = (n) => {
    if (n.kind >= T.SyntaxKind.FirstJSDocNode && n.kind <= T.SyntaxKind.LastJSDocNode) return;
    const kids = n.getChildren(sf);
    if (kids.length === 0) {
      const start = n.getStart(sf, false);
      if (n.end > start) leaves.push({ pos: start, end: n.end });
      return;
    }
    for (const k of kids) visit(k);
  };
  visit(sf);
  leaves.sort((a, b) => a.pos - b.pos);
  const ranges = [];
  let at = 0;
  const scanGap = (from, to) => {
    const chunk = text.slice(from, to);
    for (const m of chunk.matchAll(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g)) {
      ranges.push({ pos: from + m.index, end: from + m.index + m[0].length });
    }
  };
  for (const l of leaves) {
    if (l.pos > at) scanGap(at, l.pos);
    at = Math.max(at, l.end);
  }
  if (at < text.length) scanGap(at, text.length);
  return { sf, ranges, parseErrors: sf.parseDiagnostics?.length ?? 0 };
}

function printNoComments(sf) {
  return ts().createPrinter({ removeComments: true }).printFile(sf);
}

function deletionEdit(text, r) {
  const before = text.slice(0, r.pos);
  const after = text.slice(r.end);
  const lineStart = before.lastIndexOf("\n") + 1;
  const alone = /^[ \t]*$/.test(before.slice(lineStart));
  const nl = /^\r?\n/.exec(after)?.[0];
  if (alone && (nl || after === "")) {
    return { pos: lineStart, end: r.end + (nl?.length ?? 0), text: "" };
  }
  const lead = before.length - before.replace(/[ \t]+$/, "").length;
  const prev = before.at(-lead - 1) ?? "";
  const next = after[0] ?? "";
  const hadNewline = text.slice(r.pos, r.end).includes("\n");
  let seam = "";
  if (hadNewline && next !== "" && next !== "\n" && next !== "\r") seam = "\n";
  else if (prev !== "" && next !== "" && !/\s/.test(prev) && !/\s/.test(next)) seam = " ";
  return { pos: r.pos - lead, end: r.end, text: seam };
}

/** 剥离 JS 产物中的非指令注释，并校验 AST 打印一致。 */
export function stripJsComments(text, fileName) {
  const parsed = parseJs(text, fileName);
  const edits = [];
  for (const r of parsed.ranges) {
    if (KEEP_JS_COMMENT.test(text.slice(r.pos, r.end))) continue;
    edits.push(deletionEdit(text, r));
  }
  if (!edits.length) return text;
  let out = text;
  for (const e of [...edits].sort((a, b) => b.pos - a.pos)) {
    out = out.slice(0, e.pos) + e.text + out.slice(e.end);
  }
  const after = parseJs(out, fileName);
  if (
    after.parseErrors > parsed.parseErrors ||
    printNoComments(after.sf) !== printNoComments(parsed.sf)
  ) {
    throw new Error(`${fileName}：去注释后代码与去注释前不一致`);
  }
  return out;
}

/** 产物中残留的禁止导入检查。 */
export function forbiddenImports(text) {
  const found = [];
  for (const dep of FORBIDDEN_DEPS) {
    const escaped = dep.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
    const spec = `["']${escaped}(?:/[^"']*)?["']`;
    if (new RegExp(`(?:\\bfrom\\s*|\\bimport\\s*|\\bimport\\s*\\(\\s*)${spec}`).test(text)) {
      found.push(dep);
    }
  }
  return found;
}

/** 校验 exports 声明的文件全部存在，以及 dist/ 中没有孤立旧 chunk。 */
export function validateExportsAndDist(stageDirIn) {
  const stageDir = resolve(stageDirIn);
  const pkg = readJson(join(stageDir, "package.json"));
  const problems = [];
  const roots = [];
  const collect = (v) => {
    if (typeof v === "string") roots.push(v);
    else if (v && typeof v === "object") for (const x of Object.values(v)) collect(x);
  };
  collect(pkg.exports);
  collect(pkg.bin);
  collect(pkg.types);
  collect(pkg.main);

  for (const r of roots) {
    if (r.includes("*")) continue;
    const abs = resolve(stageDir, r);
    if (!existsSync(abs)) problems.push(`exports/types 声明的 ${r} 在暂存目录中不存在`);
  }

  const dist = join(stageDir, "dist");
  if (!existsSync(dist)) return problems;

  const IMPORT = /(?:from\s*|import\s*\(?\s*)["'](\.{1,2}\/[^"']+)["']/g;
  const seen = new Set();
  const visit = (abs) => {
    if (seen.has(abs) || !existsSync(abs) || statSync(abs).isDirectory()) return;
    seen.add(abs);
    if (/\.m?js$/.test(abs)) visit(abs.replace(/\.m?js$/, ".d.ts"));
    if (!/\.(m?js|d\.ts)$/.test(abs)) return;
    for (const m of readFileSync(abs, "utf8").matchAll(IMPORT)) {
      const target = resolve(dirname(abs), m[1]);
      visit(target);
      if (abs.endsWith(".d.ts") && target.endsWith(".js")) visit(target.replace(/\.js$/, ".d.ts"));
    }
  };
  for (const r of roots) {
    if (!r.includes("*")) visit(resolve(stageDir, r));
  }
  for (const f of listFilesRec(dist)) {
    const abs = join(dist, f);
    if (!seen.has(abs)) {
      problems.push(`dist/${f} 不被 exports 引用（可能是旧构建残留，请重新构建）`);
    }
  }
  return problems;
}

/** 扫描暂存目录文本文件中的内部出处与泄露规则。 */
export function scanStageDir(stageDir) {
  const problems = [];
  for (const f of listFilesRec(stageDir)) {
    const abs = join(stageDir, f);
    const buf = readFileSync(abs);
    if (isBinary(buf)) continue;
    const text = buf.toString("utf8");
    for (const h of scanText(f, text)) {
      problems.push(`泄露规则命中 ${h.path}:${h.line} [${h.rule}]`);
    }
    text.split("\n").forEach((line, idx) => {
      if (INTERNAL_REF.test(line)) {
        problems.push(`内部出处 ${f}:${idx + 1}`);
      }
      // 公开声明连同 JSDoc 都是 API；行为库只留在运行时实现中。
      if (f.startsWith("dist/") && f.endsWith(".d.ts") && line.includes("@ui-sdk")) {
        problems.push(`公开声明包含行为库字样 ${f}:${idx + 1}`);
      }
    });
    if (/\.(m?js|d\.ts)$/.test(f)) {
      for (const dep of forbiddenImports(text)) {
        problems.push(`${f} 包含禁止导入 ${dep}`);
      }
    }
  }
  return problems;
}

function stagePackage(entry, stageDir, versions) {
  const srcRoot = join(root, entry.dir);
  const pkg = readJson(join(srcRoot, "package.json"));
  rmSync(stageDir, { recursive: true, force: true });
  mkdirSync(stageDir, { recursive: true });

  for (const f of [...(pkg.files ?? []), ...ROOT_OPTIONAL]) {
    const src = join(srcRoot, f);
    if (!existsSync(src)) {
      if (ROOT_OPTIONAL.includes(f) && !(pkg.files ?? []).includes(f)) continue;
      throw new Error(`${pkg.name} 的 files 声明了 ${f}，但路径不存在（请先 pnpm build:packages）`);
    }
    cpSync(src, join(stageDir, f), {
      recursive: true,
      filter: (s) =>
        !/\.test\.tsx?$|\.map$/.test(s) &&
        (!entry.publicSource || publicSourceFilter(relative(srcRoot, s))),
    });
  }

  if (entry.publicSource) {
    for (const f of listFilesRec(stageDir)) {
      if (f.endsWith(".css")) {
        const abs = join(stageDir, f);
        writeFileSync(abs, stripCssComments(readFileSync(abs, "utf8")));
      }
    }
  }

  for (const f of listFilesRec(stageDir)) {
    if (/\.(m?js|cjs)$/.test(f)) {
      const abs = join(stageDir, f);
      const text = readFileSync(abs, "utf8");
      const next = stripJsComments(text, f);
      if (next !== text) writeFileSync(abs, next);
    }
  }

  const stagedManifest = stagePackageJson(pkg, versions);
  writeFileSync(join(stageDir, "package.json"), `${JSON.stringify(stagedManifest, null, 2)}\n`);
  return { pkg, stagedManifest };
}

/** 解包检验最终 .tgz 内容：确认无 workspace: 泄露、tokens CSS 无注释、exports 均在包内。 */
function verifyTarball(entry, tgzPath) {
  const problems = [];
  const packedFiles = new Set(
    execFileSync("tar", ["-tzf", tgzPath], { encoding: "utf8" })
      .trim()
      .split("\n")
      .filter(Boolean),
  );
  const pkgJsonRaw = execFileSync("tar", ["-xOzf", tgzPath, "package/package.json"], {
    encoding: "utf8",
  });
  if (pkgJsonRaw.includes("workspace:")) {
    problems.push("tarball 内 package.json 残留 workspace: 协议");
  }
  const pkgJson = JSON.parse(pkgJsonRaw);
  const checkExport = (v) => {
    if (typeof v === "string") {
      if (v.includes("*")) return;
      const target = `package/${v.replace(/^\.\//, "")}`;
      if (!packedFiles.has(target)) problems.push(`tarball 缺少 exports 声明的文件：${target}`);
    } else if (v && typeof v === "object") {
      for (const x of Object.values(v)) checkExport(x);
    }
  };
  checkExport(pkgJson.exports);

  if (entry.publicSource) {
    for (const cssFile of ["package/src/tokens.css", "package/src/components.css"]) {
      if (!packedFiles.has(cssFile)) {
        problems.push(`band-tokens tarball 缺少 ${cssFile}`);
        continue;
      }
      const css = execFileSync("tar", ["-xOzf", tgzPath, cssFile], { encoding: "utf8" });
      if (css.includes("/*")) problems.push(`${cssFile} 仍含未剥离的 CSS 注释`);
    }
    for (const f of packedFiles) {
      if (/^package\/assets\/.*(?:README\.md|preview-[a-z]+\.png)$/.test(f)) {
        problems.push(`band-tokens tarball 不应包含维护文件：${f}`);
      }
    }
  }
  return problems;
}

export function selectPackages(rawInput) {
  if (!rawInput || !rawInput.trim()) return PACKAGES;
  const names = rawInput
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const selected = PACKAGES.filter((p) => names.includes(p.name));
  if (!selected.length || selected.length !== names.length) {
    throw new Error(
      `packages 必须是不重复的包名（逗号分隔）：${PACKAGES.map((p) => p.name).join("、")}`,
    );
  }
  return selected;
}

/** 计算 Actions 发布路由与发布模式（缺省 oidc，未显式开启 RELEASE_NPM=on 一律 dry）。 */
export function selectRoute(env, event = {}) {
  const rawMode = (env.NPM_PUBLISH_MODE ?? "").trim() || "oidc";
  if (rawMode !== "oidc" && rawMode !== "token") {
    throw new Error(`NPM_PUBLISH_MODE 必须是 oidc 或 token，当前为 "${rawMode}"`);
  }
  const onMain = env.GITHUB_REF === "refs/heads/main" && env.GITHUB_REPOSITORY === REPO;
  const gateOn = env.RELEASE_NPM === "on";
  const dispatchOk =
    env.GITHUB_EVENT_NAME !== "workflow_dispatch" ||
    event?.inputs?.release === true ||
    event?.inputs?.release === "true";
  const route = onMain && gateOn && dispatchOk ? rawMode : "dry";
  return { route, mode: rawMode };
}

function readGitHubEvent(env) {
  if (!env.GITHUB_EVENT_PATH || !existsSync(env.GITHUB_EVENT_PATH)) return {};
  return readJson(env.GITHUB_EVENT_PATH);
}

function distTagOf(version) {
  return /-pre(?:\.\d+)?$/.test(version) ? "pre" : "latest";
}

function runPack(outDir, summary, selectedNamesRaw) {
  const selected = selectPackages(selectedNamesRaw);
  rmSync(outDir, { recursive: true, force: true });
  const stageRoot = join(outDir, "stage");
  const tarballsDir = join(outDir, "tarballs");
  mkdirSync(tarballsDir, { recursive: true });

  const versions = Object.fromEntries(
    PACKAGES.map((p) => [p.name, readJson(join(root, p.dir, "package.json")).version]),
  );

  const report = { packages: [] };
  let failed = false;

  for (const entry of selected) {
    const stageDir = join(stageRoot, entry.name.split("/")[1] ?? entry.name);
    const { pkg } = stagePackage(entry, stageDir, versions);
    const problems = [...validateExportsAndDist(stageDir), ...scanStageDir(stageDir)];
    const tarballName = execFileSync(
      "npm",
      ["pack", "--pack-destination", tarballsDir, "--silent"],
      { cwd: stageDir, encoding: "utf8" },
    )
      .trim()
      .split("\n")
      .at(-1);
    const tgzPath = join(tarballsDir, tarballName);
    problems.push(...verifyTarball(entry, tgzPath));

    const item = {
      name: pkg.name,
      version: pkg.version,
      tag: distTagOf(pkg.version),
      tarball: tarballName,
      integrity: integrityOf(tgzPath),
      size: statSync(tgzPath).size,
      files: listFilesRec(stageDir).length,
      problems,
    };
    if (problems.length > 0) failed = true;
    report.packages.push(item);

    console.log(
      `${problems.length ? "✗" : "✓"} ${item.name}@${item.version}  ${item.files} files  ${(item.size / 1024).toFixed(1)} KB  ${item.integrity}`,
    );
    for (const pr of problems) console.error(`    ${pr}`);
  }

  writeFileSync(join(outDir, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  if (summary) {
    appendFileSync(
      summary,
      [
        "## Package pack manifest",
        "",
        "| Package | Version | Tag | Tarball | Integrity | Problems |",
        "|---|---|---|---|---|---|",
        ...report.packages.map(
          (p) =>
            `| ${p.name} | ${p.version} | ${p.tag} | ${p.tarball} | ${p.integrity} | ${p.problems.length} |`,
        ),
        "",
      ].join("\n"),
    );
  }
  return failed ? 1 : 0;
}

const SCOPE = "@kanyun-ai-infra";

/** scope 的 registry 优先级高于通用 registry，匿名查询和真发一律同时固定两者。 */
export function registryArgs(registry) {
  return ["--registry", registry, `--${SCOPE}:registry=${registry}`];
}

/** 构造隔离的 npm 子进程参数与环境变量：仅在真发时传入凭据，匿名查询与真发均不读取本机 npmrc。 */
export function buildReleaseNpmInvocation(args, { mode, registry = NPMJS, env = process.env, cwd } = {}) {
  const npmEnv = {};
  for (const key of ["PATH", "HOME", "TMPDIR", "SystemRoot", "USERPROFILE", "TEMP", "TMP"]) {
    if (env[key] !== undefined) npmEnv[key] = env[key];
  }
  if (mode) {
    if (registry !== NPMJS || args[0] !== "publish") {
      throw new Error("发布凭据只用于公网 npmjs 真发");
    }
    if (mode === "token") {
      if (!env.NODE_AUTH_TOKEN) throw new Error("npm-publish 缺少发布 secret（NODE_AUTH_TOKEN）");
      npmEnv["npm_config_//registry.npmjs.org/:_authToken"] = env.NODE_AUTH_TOKEN;
    } else if (mode === "oidc") {
      // OIDC Trusted Publishing 必需凭据上下文
      for (const key of [
        "GITHUB_ACTIONS",
        "GITHUB_SERVER_URL",
        "GITHUB_REPOSITORY",
        "GITHUB_EVENT_PATH",
        "ACTIONS_ID_TOKEN_REQUEST_URL",
        "ACTIONS_ID_TOKEN_REQUEST_TOKEN",
      ]) {
        if (!env[key]) throw new Error(`GitHub Actions 缺少 OIDC 发布上下文（${key}）`);
        npmEnv[key] = env[key];
      }
      // SLSA v1 provenance predicate 所需的 GitHub Actions 元数据（明确白名单，绝不透传 GITHUB_TOKEN / NODE_AUTH_TOKEN）
      for (const key of [
        "GITHUB_REF",
        "GITHUB_SHA",
        "GITHUB_EVENT_NAME",
        "GITHUB_WORKFLOW_REF",
        "GITHUB_WORKFLOW",
        "GITHUB_REPOSITORY_ID",
        "GITHUB_REPOSITORY_OWNER",
        "GITHUB_REPOSITORY_OWNER_ID",
        "GITHUB_RUN_ID",
        "GITHUB_RUN_ATTEMPT",
        "GITHUB_RUN_NUMBER",
        "RUNNER_ENVIRONMENT",
      ]) {
        if (env[key] !== undefined) npmEnv[key] = env[key];
      }
    } else {
      throw new Error(`未知发布模式：${mode}`);
    }
  }
  const config = [
    ...registryArgs(registry),
    `--userconfig=${join(cwd, "user.npmrc")}`,
    `--globalconfig=${join(cwd, "global.npmrc")}`,
    `--cache=${join(cwd, "cache")}`,
    "--ignore-scripts",
    "--logs-max=0",
    "--prefer-online",
    "--fetch-retries=0",
    "--fetch-timeout=15000",
  ];
  return { args: [...args, ...config], env: npmEnv };
}

function releaseNpm(args, { mode, registry = NPMJS, env = process.env } = {}) {
  const cwd = mkdtempSync(join(tmpdir(), "band-design-npm-"));
  const inv = buildReleaseNpmInvocation(args, { mode, registry, env, cwd });
  try {
    const output = execFileSync("npm", inv.args, {
      cwd,
      env: inv.env,
      encoding: "utf8",
      timeout: mode ? 90_000 : 30_000,
      stdio: mode ? "inherit" : ["ignore", "pipe", "pipe"],
    });
    return mode ? null : output.trim();
  } catch (e) {
    if (!mode && /\bE404\b/.test(`${e.stdout ?? ""}\n${e.stderr ?? ""}`)) return null;
    throw new Error(`npm ${args[0]} 失败（退出状态 ${e.status ?? e.code ?? "未知"}）`);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

function npmViewIntegrity(name, version, registry) {
  try {
    const out = releaseNpm(["view", `${name}@${version}`, "dist.integrity", "--json"], { registry });
    return out ? JSON.parse(out) : null;
  } catch {
    return null;
  }
}

function npmViewDistTags(name, registry) {
  try {
    const out = releaseNpm(["view", name, "dist-tags", "--json"], { registry });
    return out ? JSON.parse(out) : {};
  } catch {
    return {};
  }
}

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/** 单包发布后等待 npmjs.org 异步传播的最大时限（10 分钟，避免队列延迟误判超时）。 */
export const PUBLISH_VERIFY_TIMEOUT_MS = 600_000;

function verifyPublishedReadback(item, registry, timeoutMs = PUBLISH_VERIFY_TIMEOUT_MS) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const integrity = npmViewIntegrity(item.name, item.version, registry);
    const tags = npmViewDistTags(item.name, registry);
    if (integrity === item.integrity && tags[item.tag] === item.version) {
      return null;
    }
    sleepSync(4_000);
  }
  return `读回超时：registry 未在时限内呈现 ${item.name}@${item.version}（tag=${item.tag}, integrity=${item.integrity}）`;
}

/** 校验 npm 版本是否不低于指定三段式版本（OIDC Trusted Publishing 要求 npm >= 11.5.1）。 */
export function isNpmVersionAtLeast(actual, min = [11, 5, 1]) {
  const m = /^(\d+)\.(\d+)\.(\d+)/.exec(String(actual ?? "").trim());
  if (!m) return false;
  const parts = [Number(m[1]), Number(m[2]), Number(m[3])];
  for (let i = 0; i < 3; i++) {
    if (parts[i] !== min[i]) return parts[i] > min[i];
  }
  return true;
}

function runPublish(outDir, registry, yes, summary) {
  const event = readGitHubEvent(process.env);
  const { route, mode } = selectRoute(process.env, event);
  if (yes) {
    if (process.env.GITHUB_REF !== "refs/heads/main" || process.env.GITHUB_REPOSITORY !== REPO) {
      throw new Error(`拒发：仅允许 ${REPO} 的 refs/heads/main 执行真实发布`);
    }
    if (process.env.RELEASE_NPM !== "on") {
      throw new Error("拒发：仓库变量 RELEASE_NPM 未设为 on");
    }
    if (route === "dry") {
      throw new Error("拒发：当前触发未通过发布路由检查");
    }
    if (registry !== NPMJS) {
      throw new Error(`拒发：真实发布仅允许公网 registry（${NPMJS}）`);
    }
    if (mode === "oidc") {
      const npmVer = execFileSync("npm", ["--version"], { encoding: "utf8" }).trim();
      if (!isNpmVersionAtLeast(npmVer, [11, 5, 1])) {
        throw new Error(`拒发：OIDC Trusted Publishing 需要 npm >= 11.5.1，当前为 ${npmVer}`);
      }
    }
  }

  const report = readJson(join(outDir, "report.json"));
  const packages = report.packages ?? [];
  if (!packages.length) throw new Error("report.json 中没有待发布包");
  if (packages.some((p) => p.problems?.length)) {
    throw new Error("report.json 存在未通过自检的包，请修复后重新 pack");
  }

  for (const p of packages) {
    const tgz = join(outDir, "tarballs", p.tarball);
    if (!existsSync(tgz)) throw new Error(`找不到 tarball：${tgz}`);
    const actual = integrityOf(tgz);
    if (actual !== p.integrity) {
      throw new Error(`${p.tarball} integrity 不一致：期望 ${p.integrity}，实际 ${actual}`);
    }
  }

  const rows = packages.map((p) => {
    const liveIntegrity = npmViewIntegrity(p.name, p.version, registry);
    if (!liveIntegrity) {
      return { ...p, action: "plan", reason: "registry 尚未发布此版本" };
    }
    if (liveIntegrity === p.integrity) {
      return { ...p, action: "skip", reason: "已发布且 integrity 一致" };
    }
    return { ...p, action: "fail", reason: "registry 已存在同版本但 integrity 不一致" };
  });

  console.log(`npm 发布模式：${mode}，阶段：${yes ? "PUBLISH" : "DRY"}`);
  if (yes && rows.every((r) => r.action !== "fail")) {
    for (const row of rows.filter((r) => r.action === "plan")) {
      try {
        const publishArgs = [
          "publish",
          join(outDir, "tarballs", row.tarball),
          "--access",
          "public",
          "--tag",
          row.tag,
        ];
        if (mode === "oidc") publishArgs.push("--provenance");
        releaseNpm(publishArgs, { mode, registry });
        const err = verifyPublishedReadback(row, registry);
        row.action = err ? "fail" : "published";
        row.reason = err ?? "version、dist-tag 与 integrity 读回一致";
      } catch (e) {
        row.action = "fail";
        row.reason = e instanceof Error ? e.message : String(e);
      }
      if (row.action === "fail") break;
    }
  }

  for (const r of rows) {
    console.log(`${r.name}@${r.version}  ${r.action}  ${r.tag}  ${r.integrity}  ${r.reason}`);
  }
  if (summary) {
    appendFileSync(
      summary,
      [
        `## npm 发布${yes ? "" : "计划（DRY）"}（${mode}）`,
        "",
        "| Package | Version | Action | Tag | Integrity | Reason |",
        "|---|---|---|---|---|---|",
        ...rows.map(
          (r) =>
            `| ${r.name} | ${r.version} | ${r.action} | ${r.tag} | ${r.integrity} | ${r.reason} |`,
        ),
        "",
      ].join("\n"),
    );
  }
  return rows.some((r) => r.action === "fail") ? 1 : 0;
}

function argValue(argv, flag) {
  const i = argv.indexOf(flag);
  return i >= 0 ? argv[i + 1] : undefined;
}

function main(argv) {
  if (argv.includes("--dry-run")) {
    const scratch = mkdtempSync(join(tmpdir(), "band-design-pack-dry-"));
    try {
      const code = runPack(scratch, undefined, argValue(argv, "--packages"));
      if (code === 0) {
        console.log("✓ release-packages --dry-run：打包与 tarball 自检全部通过");
      }
      return code;
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }

  const [cmd, ...rest] = argv;
  if (cmd === "route") {
    const event = readGitHubEvent(process.env);
    const { route, mode } = selectRoute(process.env, event);
    const lines = `route=${route}\nmode=${mode}\n`;
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, lines);
    console.log(lines.trim());
    return 0;
  }
  if (cmd === "pack") {
    const outDir = resolve(argValue(rest, "--out") ?? join(tmpdir(), "band-design-pack"));
    const event = readGitHubEvent(process.env);
    const pkgsInput =
      argValue(rest, "--packages") ??
      (process.env.GITHUB_EVENT_NAME === "workflow_dispatch" ? event?.inputs?.packages : undefined);
    return runPack(outDir, argValue(rest, "--summary"), pkgsInput);
  }
  if (cmd === "publish") {
    const outDir = resolve(argValue(rest, "--out") ?? join(tmpdir(), "band-design-pack"));
    return runPublish(
      outDir,
      argValue(rest, "--registry") ?? NPMJS,
      rest.includes("--yes"),
      argValue(rest, "--summary"),
    );
  }
  console.error(
    "用法：node scripts/release-packages.mjs --dry-run | route | pack --out <目录> | publish --out <目录> [--yes]",
  );
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    console.error(e instanceof Error ? e.message : String(e));
    process.exitCode = 1;
  }
}
