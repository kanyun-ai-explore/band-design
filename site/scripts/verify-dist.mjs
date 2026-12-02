// 构建后核一遍 dist 的契约（`pnpm build` 最后一步）：缺一个文件就报错退出，不让缺页的产物发出去。
// 设计站只剩 React 站一个构建（`site/vite.config.ts` 直接写 dist/），这里不拷文件，只核：
// - 每个路由的页面：根页、组件总览与每个组件一页、基础（/theme，含身份四页）、页面（/pages：总览、规则页、工坊整页、设置页）、预览、404；
// - 旧 VitePress 地址仍能打开：`foundations/*.html`、`views/*.html`、`components/<slug>.html`；
// - 改过名、撤掉的地址仍能打开（content-pages 的 legacyRoutes）：`/guide/**`、`/templates/**`、`/blocks`、`/identity`，
//   `<地址>/index.html` 与 `<地址>.html` 都在（服务端按 `x`、`x.html`、`x/index.html` 找文件，见 scripts/serve.mjs）；
// - `llms.txt`、`llms-full.txt`、每页 `.md` 原文、`components.json`、`rules.md`、`assets/`；
// - `llms.txt` 里每个链接指向的 .md 都在 dist 里。
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CONTENT_PAGES, legacyRoutes } from "../src/content-pages.ts";

const designRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** components/*.md 的文件名（不含 index），即每个组件详情页的 slug。 */
export function componentSlugs(componentsSrc) {
  return readdirSync(componentsSrc)
    .filter((f) => f.endsWith(".md") && f !== "index.md")
    .map((f) => f.slice(0, -3))
    .sort();
}

/** 工坊布局模板的 id：`site/src/templates/<id>.ts` 的文件名（`templates.test.mjs` 保证文件名等于数据里的 id）。 */
export function templateIdsOf(templatesSrc) {
  return readdirSync(templatesSrc)
    .filter(
      (f) =>
        f.endsWith(".ts") &&
        !["index.ts", "types.ts", "skeleton.ts", "flow-default.ts", "agent-markdown.ts"].includes(
          f,
        ),
    )
    .map((f) => f.slice(0, -3))
    .sort();
}

/** 旧地址（相对 dist）：基础与规则页的 VitePress 地址、每个组件页的 `<slug>.html`，加改过名、撤掉的地址。 */
export function oldAddresses(slugs, pages = CONTENT_PAGES, legacy = {}) {
  return [
    ...pages.map((p) => `${p.src}.html`),
    ...slugs.map((s) => `components/${s}.html`),
    ...Object.keys(legacy).flatMap((from) => [`${from.slice(1)}/index.html`, `${from.slice(1)}.html`]),
  ];
}

/** llms.txt 里 `](x.md)` 链接的目标（相对 dist）。 */
export function llmsLinks(llmsTxt) {
  return [...llmsTxt.matchAll(/\]\(([^)\s]+\.md)\)/g)].map((m) => m[1]);
}

/** 契约里缺的文件，返回相对 dist 的路径列表。 */
export function missingFromContract(
  dist,
  { slugs, templateIds = [], pages = CONTENT_PAGES, legacy = legacyRoutes(templateIds) },
) {
  const required = [
    "index.html",
    "404.html",
    "start/index.html",
    "components/index.html",
    "pages/index.html",
    ...templateIds.map((id) => `pages/${id}/index.html`),
    ...slugs.map((s) => `components/${s}/index.html`),
    "preview/index.html",
    "theme/tokens/index.html",
    ...pages.map((p) => `${p.route.slice(1)}/index.html`),
    ...oldAddresses(slugs, pages, legacy),
    "llms.txt",
    "llms-full.txt",
    ...slugs.map((s) => `components/${s}.md`),
    ...pages.map((p) => `${p.src}.md`),
    "components/index.md",
    "components.json",
    "rules.md",
  ];
  const missing = required.filter((p) => !existsSync(join(dist, p)));
  const assets = join(dist, "assets");
  if (!existsSync(assets) || !statSync(assets).isDirectory() || readdirSync(assets).length === 0)
    missing.push("assets/（空或不存在）");
  if (existsSync(join(dist, "llms.txt"))) {
    for (const l of llmsLinks(readFileSync(join(dist, "llms.txt"), "utf8")))
      if (!existsSync(join(dist, l))) missing.push(`${l}（llms.txt 的链接）`);
  }
  return [...new Set(missing)];
}

/**
 * 产物里指向旧地址的站内链接（`/band-design/foundations/…`、`/views/…` 这类规则页旧路径）。旧地址能跳转，
 * 但页面里的链接应该直接写现在的路由；渲染器漏换时这里报出来。参数是产物文件的文本。
 */
export function legacyHrefs(text, base = "/band-design/") {
  const re = new RegExp(`href=\\\\?"${base}(foundations|views)/[^"\\\\]*`, "g");
  return [...new Set(text.match(re) ?? [])];
}

export function verifyDist({
  dist = join(designRoot, "dist"),
  componentsSrc = join(designRoot, "components"),
  templatesSrc = join(designRoot, "site", "src", "templates"),
} = {}) {
  if (!existsSync(dist)) throw new Error(`没有 ${dist}：先跑 vite build`);
  const slugs = componentSlugs(componentsSrc);
  if (slugs.length === 0) throw new Error(`${componentsSrc} 里没有组件 md，slug 清单为空`);
  const templateIds = templateIdsOf(templatesSrc);
  if (templateIds.length === 0) throw new Error(`${templatesSrc} 里没有模板数据，id 清单为空`);
  const missing = missingFromContract(dist, { slugs, templateIds });
  if (missing.length > 0) throw new Error(`dist 缺契约文件：\n  ${missing.join("\n  ")}`);
  const stale = readdirSync(join(dist, "assets"))
    .filter((f) => f.endsWith(".js"))
    .flatMap((f) => legacyHrefs(readFileSync(join(dist, "assets", f), "utf8")));
  if (stale.length > 0) throw new Error(`页面里还有指向旧地址的链接：\n  ${[...new Set(stale)].join("\n  ")}`);
  return { slugs, templateIds };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { slugs } = verifyDist();
    console.log(`verify-dist: ${slugs.length} 个组件页、基础、页面、旧地址、llms 都在 dist 里`);
  } catch (e) {
    console.error(`verify-dist: ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  }
}
