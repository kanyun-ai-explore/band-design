/**
 * 构建期把组件页的 markdown（`components/*.md`，也是 llms.txt 每页 .md 原文的来源）切成组件站要的数据，
 * 内容只有这一份：改规则改 md，React 站与 llms 一起变。
 *
 * - `virtual:component-docs`：每页的标题、导语、按 `##` 切开的各节（节内按演示标签再切成 html / 演示块）。
 *   markdown 用 `markdown.ts` 的渲染器（markdown-it + shiki：表格、代码高亮、标题锚点），站内相对链接改成站点绝对地址、去掉 `.html`。
 * - `virtual:demo-sources`：`demos.tsx` 里每个 React demo 函数的源码，示例的「代码」一栏直接给它，不另抄一份。
 * - `virtual:stage-theme.css`：把 tokens.css 的浅色、深色两组值各抄一份挂到 `.ds-stage[data-theme]` 上，
 *   预览台能单独切浅深，不跟整页走。值不手抄，tokens.css 一改这里跟着变。
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { type Md, createMarkdown } from "./markdown";
import { SPECIMENS, type State } from "./src/specimens";
import { CONTENT_PAGES, newPathOf } from "./src/content-pages";
import { usageProblem } from "./src/section-plan";
import { TOKENS_FILE, stageThemeCss, tokenNamesModule } from "./stage-theme";

const here = dirname(fileURLToPath(import.meta.url));
const DESIGN_ROOT = resolve(here, "..");
const COMPONENTS_DIR = resolve(here, "../components");
const DEMOS_FILE = resolve(here, "./src/demos/demos.tsx");

export type Chunk =
  | { kind: "html"; html: string }
  | { kind: "specimen"; set: string; label: string }
  | { kind: "demo"; demo: string; label: string; narrow: boolean };

export interface DocSection {
  title: string;
  /** 标题的锚点 id（中文原样、空格换横线） */
  id: string;
  chunks: Chunk[];
}

/** 预览台上的一个示例：类名组件是一段 HTML（真类名，活的，能点能输入），React 组件是 demos.tsx 里的一个 demo。 */
export type Example =
  | {
      kind: "html";
      title: string;
      /** 来自哪组 Specimen（正文里同一组演示就地画活的） */
      set: string;
      /** 多行时逐行画（标签、头像这类只有一种状态的组件，一组排在一起看） */
      rows: { name: string; html: string }[];
      /** 插件得自己补的样式（Band Design 没管到的部分），和产品里同一份 */
      css?: string;
      /** 这组控件有哪些状态：「状态」一节用活实例画禁用、出错，悬停、按下、焦点在预览里直接试 */
      states: State[];
      /** 加状态的元素的选择器，缺省是第一个元素 */
      measure?: string;
      code: string;
      codeHtml: string;
    }
  | { kind: "demo"; title: string; demo: string; code: string; codeHtml: string };

export interface ComponentDoc {
  slug: string;
  title: string;
  /** 导语的纯文字（卡片、⌘K、components.json 用） */
  summary: string;
  intro: Chunk[];
  sections: DocSection[];
  /** md 原文，「复制给 agent」用 */
  markdown: string;
  examples: Example[];
}

const EMBED = /^<(Specimen|ReactStage|DesignDemo)\s+([^>]*?)\/?>\s*$/;

function attrs(src: string): Record<string, string | true> {
  const out: Record<string, string | true> = {};
  for (const m of src.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) out[m[1] as string] = m[2] ?? true;
  return out;
}

/**
 * 站内链接：渲染器（`markdown.ts`）把 `./x.md` 渲染成 `./x.html`，这里按本页地址解析成绝对地址并去掉 `.html`；
 * 指向规则页正文（`../foundations/x.md`、`../views/x.md`）的再换成现在的路由，不经旧地址表跳一次。
 */
function fixLinks(html: string, base: string): string {
  return html.replace(/href="([^"]+)"/g, (whole, href: string) => {
    if (/^(https?:|mailto:|#)/.test(href)) return whole;
    const url = new URL(href, `https://x${base}components/`);
    const path = url.pathname.replace(/\.html$/, "").replace(/\/index$/, "/");
    const rel = path.startsWith(base) ? `/${path.slice(base.length)}` : path;
    const routed = newPathOf(rel);
    return `href="${routed === rel ? path : `${base.replace(/\/$/, "")}${routed}`}${url.hash}"`;
  });
}

function plain(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function chunksOf(lines: string[], md: Md, slug: string, base: string): Chunk[] {
  const out: Chunk[] = [];
  let buf: string[] = [];
  let fence = false;
  const flush = () => {
    const text = buf.join("\n").trim();
    buf = [];
    if (!text) return;
    const html = md.render(text, { relativePath: `components/${slug}.md` });
    out.push({ kind: "html", html: fixLinks(html, base) });
  };
  for (const line of lines) {
    if (/^(```|~~~)/.test(line)) fence = !fence;
    const m = fence ? null : EMBED.exec(line);
    if (!m) {
      buf.push(line);
      continue;
    }
    flush();
    const a = attrs(m[2] ?? "");
    const label = typeof a.label === "string" ? a.label : "";
    if (m[1] === "Specimen" && typeof a.set === "string")
      out.push({ kind: "specimen", set: a.set, label });
    else if (m[1] === "ReactStage" && typeof a.demo === "string")
      out.push({ kind: "demo", demo: a.demo, label, narrow: a.narrow === true });
    // DesignDemo 只在旧总览页用，新总览是卡片墙，不搬
  }
  flush();
  return out;
}

export async function loadDocs(base: string): Promise<ComponentDoc[]> {
  const md = await createMarkdown(base);
  const demos = demoSources();
  const docs: ComponentDoc[] = [];
  for (const file of readdirSync(COMPONENTS_DIR).sort()) {
    if (!file.endsWith(".md") || file === "index.md") continue;
    const slug = file.slice(0, -3);
    const markdown = readFileSync(resolve(COMPONENTS_DIR, file), "utf8");
    const usage = usageProblem(markdown);
    if (usage) throw new Error(`${file}：${usage}`);
    const lines = markdown.split("\n");
    const h1 = lines.findIndex((l) => l.startsWith("# "));
    const title = (lines[h1] ?? `# ${slug}`).slice(2).trim();
    const rest = lines.slice(h1 + 1);
    const sections: DocSection[] = [];
    let introLines: string[] = [];
    let cur: { title: string; lines: string[] } | null = null;
    let fence = false;
    const close = () => {
      if (cur)
        sections.push({
          title: cur.title,
          id: cur.title.replace(/\s+/g, "-"),
          chunks: chunksOf(cur.lines, md, slug, base),
        });
    };
    for (const line of rest) {
      if (/^(```|~~~)/.test(line)) fence = !fence;
      if (!fence && line.startsWith("## ")) {
        close();
        cur = { title: line.slice(3).trim(), lines: [] };
      } else if (cur) cur.lines.push(line);
      else introLines.push(line);
    }
    close();
    const intro = chunksOf(introLines, md, slug, base);
    introLines = [];
    const first = intro.find((c) => c.kind === "html");
    const summary = first && first.kind === "html" ? plain(first.html.split("</p>")[0] ?? "") : "";
    const examples: Example[] = [];
    const seen = new Set<string>();
    for (const c of [...intro, ...sections.flatMap((x) => x.chunks)]) {
      if (c.kind === "specimen") {
        const spec = (SPECIMENS as Record<string, (typeof SPECIMENS)[keyof typeof SPECIMENS]>)[
          c.set
        ];
        if (!spec) throw new Error(`${file}：没有名为「${c.set}」的 Specimen 组`);
        const css = "css" in spec ? spec.css : undefined;
        const measure = "measure" in spec ? spec.measure : undefined;
        const groups =
          spec.states.length === 1
            ? [{ title: c.label || spec.rows[0]?.name || c.set, rows: [...spec.rows] }]
            : [
                // 多个变体时先给一张「全部」：一眼看完整组，总览卡片的缩略图也用它
                ...(spec.rows.length > 1 ? [{ title: "全部变体", rows: [...spec.rows] }] : []),
                ...spec.rows.map((r) => ({ title: r.name, rows: [r] })),
              ];
        for (const g of groups) {
          const code = g.rows.map((r) => prettyHtml(r.html)).join("\n\n");
          examples.push({
            kind: "html",
            title: g.title,
            set: c.set,
            rows: g.rows,
            states: [...spec.states],
            ...(css ? { css } : {}),
            ...(measure ? { measure } : {}),
            code,
            codeHtml: highlight(md, code, "html"),
          });
        }
      } else if (c.kind === "demo" && !c.narrow && !seen.has(c.demo)) {
        seen.add(c.demo);
        const code = demos[c.demo];
        if (code === undefined)
          throw new Error(`${file}：demos.tsx 里没有名为「${c.demo}」的 demo`);
        examples.push({
          kind: "demo",
          title: c.label || c.demo,
          demo: c.demo,
          code,
          codeHtml: highlight(md, code, "tsx"),
        });
      }
    }
    if (examples.length === 0)
      throw new Error(`${file}：一个演示都没有，组件页至少要有一个活的示例`);
    docs.push({ slug, title, summary, intro, sections, markdown, examples });
  }
  return docs;
}

function highlight(md: Md, code: string, lang: string): string {
  return md.render(`\`\`\`${lang}\n${code}\n\`\`\``, {});
}

const BLOCK = /^(div|article|nav|section|label|select|option|textarea|button|ul|li|svg)$/;

/** 示例 HTML 原来写在一行里；按块级标签换行缩进，「代码」一栏读得下去。只排版，不改内容。 */
export function prettyHtml(html: string): string {
  const parts = html.split(/(?=<)|(?<=>)/).filter((x) => x.length > 0);
  const lines: string[] = [];
  let depth = 0;
  let line = "";
  const push = () => {
    if (line.trim()) lines.push("  ".repeat(depth) + line.trim());
    line = "";
  };
  for (const p of parts) {
    const open = /^<([a-z][\w-]*)/.exec(p);
    const close = /^<\/([a-z][\w-]*)/.exec(p);
    if (open && BLOCK.test(open[1] ?? "") && !p.endsWith("/>")) {
      push();
      line = p;
      if (open[1] !== "option") {
        push();
        depth++;
      }
    } else if (close && BLOCK.test(close[1] ?? "")) {
      if (close[1] === "option") {
        line += p;
        push();
        continue;
      }
      push();
      depth = Math.max(0, depth - 1);
      line = p;
      push();
    } else line += p;
  }
  push();
  // 只有一行内容的块收回成一行：<button …>取消</button>
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const a = lines[i] as string;
    const b = lines[i + 1];
    const c = lines[i + 2];
    if (
      b !== undefined &&
      c !== undefined &&
      /^\s*<[a-z]/.test(a) &&
      /^\s*<\//.test(c) &&
      !/^\s*</.test(b)
    ) {
      out.push(`${a}${b.trim()}${c.trim()}`);
      i += 2;
    } else out.push(a);
  }
  return out.join("\n");
}

const cache = new Map<string, Promise<ComponentDoc[]>>();
/** 一次构建里解析一遍：插件的 load 与构建配置的 closeBundle 共用（每页都要过一遍 markdown 渲染与高亮） */
export function loadDocsOnce(base: string): Promise<ComponentDoc[]> {
  let p = cache.get(base);
  if (!p) {
    p = loadDocs(base);
    cache.set(base, p);
  }
  return p;
}

/** `export const DEMOS = { name: Fn, … }` 里的名字对到 `function Fn(` 的整段源码（到行首的 `}` 为止）。 */
export function demoSources(): Record<string, string> {
  const src = readFileSync(DEMOS_FILE, "utf8");
  const table = /export const DEMOS = \{([\s\S]*?)\};/.exec(src)?.[1] ?? "";
  const out: Record<string, string> = {};
  for (const m of table.matchAll(/^\s*"?([\w-]+)"?:\s*(\w+),/gm)) {
    const [, name, fn] = m as unknown as [string, string, string];
    const start = src.search(new RegExp(`^(export )?function ${fn}\\(`, "m"));
    if (start < 0) continue;
    const end = src.indexOf("\n}\n", start);
    out[name] = src.slice(start, end < 0 ? undefined : end + 2).replace(/^export /, "");
  }
  return out;
}

// ===== 内容页：基础、视图、身份（md 留在原处，llms 与每页 .md 原文也读它） =====

export type ContentChunk =
  | { kind: "html"; html: string }
  | { kind: "demo"; demo: string; label: string; narrow: boolean }
  /** md 里的 Vue 组件标签（`<Tokens group="status" />`），React 站用 `src/embeds` 里同名组件画 */
  | { kind: "embed"; name: string; props: Record<string, unknown> }
  /** 一段用 Band Design 类名写的演示（`<DesignStage>…</DesignStage>`）：原样 HTML 加一段只作用在它里面的样式 */
  | { kind: "stage"; label: string; css: string; html: string };

export interface ContentPage {
  route: string;
  title: string;
  /** 导语的纯文字（页面 `<meta name="description">` 用） */
  summary: string;
  /** frontmatter 的 `pageClass`：个别页（插件设计清单）有自己的样式 */
  pageClass?: string;
  chunks: ContentChunk[];
  /** md 原文（去掉 frontmatter） */
  markdown: string;
}

/** md 里允许出现的组件标签；不在表里的大写标签构建报错，不会悄悄丢掉。 */
export const EMBED_TAGS = [
  "Tokens",
  "StatusGlyphs",
  "TypeScale",
  "Logos",
  "Genres",
  "Instruments",
  "DemoColors",
  "DemoRing",
  "DemoTempo",
  "DemoLineup",
  "DemoRehearsal",
  "LayoutMorph",
  "FoundationsWall",
] as const;

const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;

/** md 里的 `<i class="d" />` 在 Vue 模板里是自闭合，直接塞进 innerHTML 会被浏览器当成开标签，这里补成成对。 */
export function closeSelfClosing(html: string): string {
  return html.replace(
    /<([a-z][\w-]*)((?:\s[^<>]*?)?)\s*\/>/g,
    (whole, tag: string, rest: string) => (VOID.test(tag) ? whole : `<${tag}${rest}></${tag}>`),
  );
}

/** 页内相对链接：按旧站地址解析，再换成新路由；组件页等不在迁移范围的链接保持旧写法（去掉 `.html`）。 */
function fixContentLinks(html: string, base: string, srcDir: string): string {
  return html.replace(/href="([^"]+)"/g, (whole, href: string) => {
    if (/^(https?:|mailto:|#)/.test(href)) return whole;
    const url = new URL(href, `https://x${base}${srcDir}`);
    const rel = url.pathname.startsWith(base)
      ? `/${url.pathname.slice(base.length)}`
      : url.pathname;
    return `href="${base.replace(/\/$/, "")}${newPathOf(rel)}${url.hash}"`;
  });
}

function parseValue(name: string, raw: string): unknown {
  // `:only="['a', 'b']"` 这类 Vue 绑定：单引号数组按 JSON 读
  if (name.startsWith(":")) return JSON.parse(raw.replace(/'/g, '"'));
  return raw;
}

function embedAttrs(src: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const m of src.matchAll(/(:?[\w-]+)(?:="([^"]*)")?/g)) {
    const name = m[1] as string;
    out[name.replace(/^:/, "")] = m[2] === undefined ? true : parseValue(name, m[2]);
  }
  return out;
}

function contentChunks(lines: string[], md: Md, file: string, base: string, srcDir: string) {
  const out: ContentChunk[] = [];
  let buf: string[] = [];
  let fence = false;
  const flush = () => {
    const text = buf.join("\n").trim();
    buf = [];
    if (!text) return;
    const html = md.render(text, { relativePath: `${file}.md` });
    out.push({ kind: "html", html: closeSelfClosing(fixContentLinks(html, base, srcDir)) });
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] as string;
    if (/^(```|~~~)/.test(line)) fence = !fence;
    const open = fence ? null : /^<([A-Z]\w*)\b(.*)$/.exec(line);
    if (!open) {
      buf.push(line);
      continue;
    }
    flush();
    const tag = open[1] as string;
    const rest = (open[2] as string).trim();
    if (tag === "DesignStage") {
      const end = lines.findIndex((l, j) => j > i && l.trim() === "</DesignStage>");
      if (end < 0 || !rest.endsWith(">")) throw new Error(`${file}.md：<DesignStage> 没有收尾`);
      const a = embedAttrs(rest.slice(0, -1));
      const inner = lines
        .slice(i + 1, end)
        .map((l) => l.replace(/^ {2}/, ""))
        .join("\n");
      out.push({
        kind: "stage",
        label: typeof a.label === "string" ? a.label : "",
        css: typeof a.css === "string" ? a.css : "",
        html: closeSelfClosing(inner),
      });
      i = end;
      continue;
    }
    if (!rest.endsWith("/>"))
      throw new Error(`${file}.md：组件标签 <${tag}> 必须单行自闭合：${line}`);
    const a = embedAttrs(rest.slice(0, -2));
    if (tag === "ReactStage") {
      if (typeof a.demo !== "string") throw new Error(`${file}.md：<ReactStage> 缺 demo`);
      out.push({
        kind: "demo",
        demo: a.demo,
        label: typeof a.label === "string" ? a.label : "",
        narrow: a.narrow === true,
      });
    } else if ((EMBED_TAGS as readonly string[]).includes(tag)) {
      out.push({ kind: "embed", name: tag, props: a });
    } else {
      throw new Error(
        `${file}.md：没有映射的组件标签 <${tag}>（登记到 doc-plugin 的 EMBED_TAGS 并在 site/src/embeds 实现）`,
      );
    }
  }
  flush();
  return out;
}

export async function loadContentPages(base: string): Promise<ContentPage[]> {
  const md = await createMarkdown(base);
  const pages: ContentPage[] = [];
  for (const p of CONTENT_PAGES) {
    const file = resolve(DESIGN_ROOT, `${p.src}.md`);
    const raw = readFileSync(file, "utf8");
    const pageClass = /^---\n[\s\S]*?^pageClass:\s*(\S+)\s*$[\s\S]*?^---\n/m.exec(raw)?.[1];
    const markdown = raw.replace(/^---\n[\s\S]*?\n---\n/, "");
    const lines = markdown.split("\n");
    const h1 = lines.findIndex((l) => l.startsWith("# "));
    if (h1 < 0) throw new Error(`${p.src}.md：没有一级标题`);
    const title = (lines[h1] as string).slice(2).trim();
    const srcDir = p.src.includes("/") ? `${p.src.split("/")[0]}/` : "";
    const chunks = contentChunks(lines.slice(h1 + 1), md, p.src, base, srcDir);
    const first = chunks.find((c) => c.kind === "html");
    pages.push({
      route: p.route,
      title,
      summary: first?.kind === "html" ? plain(first.html.split("</p>")[0] ?? "") : "",
      ...(pageClass ? { pageClass } : {}),
      chunks,
      markdown,
    });
  }
  return pages;
}

const contentCache = new Map<string, Promise<ContentPage[]>>();
export function loadContentPagesOnce(base: string): Promise<ContentPage[]> {
  let c = contentCache.get(base);
  if (!c) {
    c = loadContentPages(base);
    contentCache.set(base, c);
  }
  return c;
}

/** 与 `src/embeds/virtual-token-values` 对应：tokens.css 里每个变量的浅色、深色值，给令牌样张用。 */
export function tokenValues(): { name: string; light: string; dark?: string }[] {
  const css = readFileSync(TOKENS_FILE, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const vars = (block: string) => {
    const out = new Map<string, string>();
    for (const m of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g))
      out.set(m[1] ?? "", (m[2] ?? "").trim());
    return out;
  };
  const after = (selector: string) => {
    const at = css.indexOf(selector);
    if (at < 0) return "";
    const open = css.indexOf("{", at);
    return css.slice(open + 1, css.indexOf("}", open));
  };
  const light = vars(after(":root {"));
  const dark = vars(after(':root[data-theme="dark"] {'));
  return [...light].map(([name, value]) => {
    const d = dark.get(name);
    return d === undefined ? { name, light: value } : { name, light: value, dark: d };
  });
}

const IDS = {
  docs: "virtual:component-docs",
  demos: "virtual:demo-sources",
  theme: "virtual:stage-theme.css",
  content: "virtual:content-pages",
  tokens: "virtual:token-values",
  tokenNames: "virtual:token-names",
} as const;

export function docPlugin(base: string): Plugin {
  const resolved = (id: string) => `\0${id}`;
  return {
    name: "band-design-docs",
    resolveId(id) {
      return (Object.values(IDS) as string[]).includes(id) ? resolved(id) : undefined;
    },
    async load(id) {
      if (id === resolved(IDS.docs)) {
        for (const f of readdirSync(COMPONENTS_DIR)) this.addWatchFile(resolve(COMPONENTS_DIR, f));
        // dev 下 md 改了要重新解析，清掉缓存再取
        cache.delete(base);
        return `export default ${JSON.stringify(await loadDocsOnce(base))};`;
      }
      if (id === resolved(IDS.demos)) {
        this.addWatchFile(DEMOS_FILE);
        return `export default ${JSON.stringify(demoSources())};`;
      }
      if (id === resolved(IDS.content)) {
        for (const p of CONTENT_PAGES) this.addWatchFile(resolve(DESIGN_ROOT, `${p.src}.md`));
        contentCache.delete(base);
        return `export default ${JSON.stringify(await loadContentPagesOnce(base))};`;
      }
      if (id === resolved(IDS.tokens)) {
        this.addWatchFile(TOKENS_FILE);
        return `export default ${JSON.stringify(tokenValues())};`;
      }
      if (id === resolved(IDS.theme)) {
        this.addWatchFile(TOKENS_FILE);
        return stageThemeCss();
      }
      if (id === resolved(IDS.tokenNames)) {
        this.addWatchFile(TOKENS_FILE);
        return tokenNamesModule();
      }
      return undefined;
    },
  };
}
