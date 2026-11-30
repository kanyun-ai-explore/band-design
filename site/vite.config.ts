/**
 * 设计站的构建（只剩这一个站）。产物直接在仓根 `dist/`，`scripts/serve.mjs`、Pages 工作流与 `check-design-dist.mjs` 都读它。
 *
 * 服务端按 `<路径>`、`<路径>.html`、`<路径>/index.html` 找文件，不做单页回退，所以每个路由各发一份 HTML；
 * 旧 VitePress 的地址（`<路径>.html`，`foundations/*`、`views/*`、`components/<slug>.html`；`identity` 等改过名的地址见 LEGACY_ROUTES）另发一份同内容的页，
 * 客户端按 `routes.ts` 的 `routeOf` 换成新路由。
 * 另发 `components.json`（给 agent 读的组件清单）、`llms.txt`、`llms-full.txt` 与每页 `.md` 原文（`site/llms/`）。
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { docPlugin, loadContentPagesOnce, loadDocsOnce } from "./doc-plugin";
import { generateDesignLlms } from "./llms/llms.ts";
import { CONTENT_PAGES } from "./src/content-pages";
import { ENTRIES, IMPORT_FROM } from "./src/registry";
import { LEGACY_ROUTES, PREVIEW_DEMOS, ROUTES } from "./src/route-table";
import { LAYOUT_TEMPLATES } from "./src/templates";

const here = dirname(fileURLToPath(import.meta.url));
const designRoot = resolve(here, "..");
const outDir = resolve(designRoot, "dist");
// 公开项目站点挂在 /band-design/。私有预览用 Pages 返回的挂载路径。
const base = process.env.BAND_DESIGN_BASE ?? "/band-design/";

export default defineConfig({
  root: here,
  base,
  plugins: [
    react(),
    docPlugin(base),
    {
      name: "band-design-routes",
      async closeBundle() {
        const docs = await loadDocsOnce(base);
        // 注册表与 md 两边对齐：有 md 没登记、登记了没 md，都在构建时报出来
        const md = new Set(docs.map((d) => d.slug));
        const reg = new Set(ENTRIES.map((e) => e.slug));
        const extra = [...md].filter((s) => !reg.has(s));
        const missing = [...reg].filter((s) => !md.has(s));
        if (extra.length || missing.length)
          throw new Error(
            `组件注册表（site/src/registry.ts）与 components/*.md 对不上：没登记 ${extra.join("、") || "无"}；没有 md ${missing.join("、") || "无"}`,
          );
        // 内容页（基础含身份、页面一节的规则页）同样与磁盘对账：多一页、少一页都在构建时报出来
        const listed = new Set(CONTENT_PAGES.map((p) => p.src));
        const onDisk = [
          ...readdirSync(resolve(here, "../foundations"))
            .filter((f) => f.endsWith(".md"))
            .map((f) => `foundations/${f.slice(0, -3)}`),
          ...readdirSync(resolve(here, "../views"))
            .filter((f) => f.endsWith(".md"))
            .map((f) => `views/${f.slice(0, -3)}`),
        ];
        const unlisted = onDisk.filter((f) => !listed.has(f));
        const absent = [...listed].filter((f) => !onDisk.includes(f));
        if (unlisted.length || absent.length)
          throw new Error(
            `内容页表（site/src/content-pages.ts）与 md 对不上：没登记 ${unlisted.join("、") || "无"}；没有 md ${absent.join("、") || "无"}`,
          );
        const contentPages = await loadContentPagesOnce(base);
        const index = resolve(outDir, "index.html");
        const shell = readFileSync(index, "utf8");
        const esc = (t: string) =>
          t
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
        // 组件页的 HTML 带上自己的标题与一句话描述：浏览器标签、搜索与抓页面的 agent 不用跑脚本就看得到
        const headFor = (r: string): { title: string; description: string } | null => {
          if (r === "/")
            return {
              title: "Band Design · 人和 Agent 共用的界面设计规范",
              description:
                "Band 的颜色、字、组件和视图规范：每一条写清用在哪、为什么，在各种状态和宽度下长什么样。",
            };
          if (r === "/components")
            return {
              title: "组件 · Band Design",
              description:
                "Band 的界面零件：插件、工坊、宿主共用一套，每个组件都有活的示例、状态、API 与代码。",
            };
          if (r === "/theme/tokens")
            return {
              title: "令牌总表 · Band Design",
              description: "Band Design 的全部令牌，浅色与深色下各自的值，按颜色、圆角、字号、阴影、动效分组。",
            };
          if (r === "/patterns")
            return {
              title: "页面模式 · Band Design",
              description:
                "页面骨架、四档宽度、动作放哪、网格与列表、页头与面包屑，以及七条设计与交互原则；三种骨架都能拖宽窄看。",
            };
          if (r === "/demo")
            return {
              title: "整体演示 · Band Design",
              description: "顶层设计的六块放进同一个 Band 窗口：产物页、项目页、提意见、分享对话框，都能点。",
            };
          if (r === "/pages")
            return {
              title: "页面 · Band Design",
              description:
                "项目页怎么构成、五种工坊整页与设置页拿来当起点、写插件守的规矩；每个工坊整页列出它用到的锁定区块与状态。",
            };
          const tpl = LAYOUT_TEMPLATES.find((x) => `/pages/${x.id}` === r);
          if (tpl)
            return { title: `${tpl.zh} · 工坊整页 · Band Design`, description: tpl.blurb };
          const d = r.startsWith("/components/")
            ? docs.find((x) => `/components/${x.slug}` === r)
            : undefined;
          if (d) return { title: `${d.title} · Band Design`, description: d.summary };
          const c = contentPages.find((x) => x.route === r);
          return c
            ? { title: `${c.title} · Band Design`, description: c.summary || c.title }
            : null;
        };
        const write = (to: string, html: string) => {
          mkdirSync(dirname(to), { recursive: true });
          writeFileSync(to, html);
        };
        // 旧 VitePress 地址（cleanUrls 下 `<路径>` 与 `<路径>.html` 都通）：基础、视图、身份换了路由，旧地址发同内容的页，
        // 客户端 `routeOf` 把地址换成新路由；组件页的 `<slug>.html` 同理（服务端不会把 `x.html` 当 `x/index.html` 找）。
        const oldAddresses = (r: string): string[] => {
          const c = CONTENT_PAGES.find((x) => x.route === r);
          if (c) return [`${c.src}.html`];
          return r.startsWith("/components/") ? [`${r.slice(1)}.html`] : [];
        };
        for (const r of [
          ...ROUTES.filter((x) => x !== "/"),
          ...PREVIEW_DEMOS.map((p) => `/preview/${p}`),
        ]) {
          const head = headFor(r);
          const html = !head
            ? shell
            : // 替换用函数形式：字符串形式会把标题、摘要里的 $&、$'、$` 当成替换模式
              shell.replace(
                /<title>[^<]*<\/title>/,
                () =>
                  `<title>${esc(head.title)}</title>\n    <meta name="description" content="${esc(head.description)}" />`,
              );
          write(resolve(outDir, `.${r}/index.html`), html);
          for (const old of oldAddresses(r)) write(resolve(outDir, old), html);
          // 改过名、撤掉的地址（/guide/**、/templates/**、/blocks、/identity）：发新路由那份页，客户端把地址栏换掉
          for (const [from, to] of Object.entries(LEGACY_ROUTES)) {
            if (to.split("#")[0] !== r) continue;
            write(resolve(outDir, `.${from}/index.html`), html);
            write(resolve(outDir, `.${from}.html`), html);
          }
        }
        // 根页：同样带标题与描述（shell 已是 dist/index.html，直接改写）
        const rootHead = headFor("/");
        if (rootHead)
          writeFileSync(
            index,
            shell.replace(
              /<title>[^<]*<\/title>/,
              () =>
                `<title>${esc(rootHead.title)}</title>\n    <meta name="description" content="${esc(rootHead.description)}" />`,
            ),
          );
        write(resolve(outDir, "404.html"), shell);
        const props = JSON.parse(
          readFileSync(resolve(here, "src/props.generated.json"), "utf8"),
        ) as Record<string, unknown>;
        const byslug = new Map(docs.map((d) => [d.slug, d]));
        const list = ENTRIES.map((e) => {
          const d = byslug.get(e.slug);
          return {
            slug: e.slug,
            name: e.name,
            title: d?.title ?? e.slug,
            group: e.group.zh,
            summary: d?.summary ?? "",
            page: `${base}components/${e.slug}`,
            markdown: `${base}components/${e.slug}.md`,
            ...(e.classes ? { classes: e.classes } : {}),
            ...(e.exports?.length
              ? {
                  import: `import { ${e.exports.join(", ")} } from "${IMPORT_FROM}"`,
                  props: Object.fromEntries(
                    e.exports.filter((n) => props[n]).map((n) => [n, props[n]]),
                  ),
                }
              : {}),
            examples: d?.examples.map((x) => x.title) ?? [],
          };
        });
        writeFileSync(
          resolve(outDir, "components.json"),
          `${JSON.stringify(
            {
              about:
                "Band Design 组件清单。类名组件直接写类名（样式由宿主注入）；React 组件从 import 一栏引，插件不用安装。每个组件的规则（要与不要、键盘）在 markdown 一栏的原文里。",
              components: list,
            },
            null,
            2,
          )}\n`,
        );
        // llms.txt、llms-full.txt 与每页 .md 原文：从 md 读，写进产物（逻辑在 site/llms/）
        generateDesignLlms(designRoot, outDir, base);
      },
    },
  ],
  build: { outDir, emptyOutDir: true },
  server: { port: 5183 },
});
