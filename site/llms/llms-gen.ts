// llms.txt / llms-full.txt / 每页 .md 原文的生成器。拷自 Band 用户文档站的同名生成器（两站当时共用一份），
// 拆仓后在这里独立维护；2026-11 起由 React 站构建调用（`site/vite.config.ts` 的 closeBundle），不再依赖 VitePress。
// 构建时给 agent 生成的文本入口（做法参照常见的 llms.txt 约定）：
//   llms.txt             索引：按读者分组的页面链接，每个链接是该页的 markdown 原文
//   llms-developers.txt  开发者与 agent 要读的页面拼成一份
//   llms-full.txt        全部页面拼成一份
//   <页面>.md            每个页面的 markdown 原文（去掉对机器没用的内联组件）
// 页面顺序与分组来自 sidebar.ts；文件都写进构建产物，随设计站一起发。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import type { Audience } from "./doc-types.ts";

export interface LlmsPage {
  /** 站内路径，如 /use/comment；目录页以 / 结尾 */
  link: string;
  /** 源文件相对 srcDir 的路径，如 use/comment.md */
  file: string;
  title: string;
  summary: string;
  body: string;
}

const FENCE = /^\s*(```|~~~)/;
/** 单独成行的内联组件 / 图片：对读文档的 agent 只是噪音。围栏内的内容不动。 */
const INLINE_ONLY_LINE = /^\s*<(?:[A-Z][\w.]*|img)\b[^<>]*\/?>\s*$/;

/** 单独成行的组件闭合标签（`</DesignStage>`）。 */
const CLOSE_ONLY_LINE = /^\s*<\/[A-Z][\w.]*>\s*$/;
/**
 * 只删「一行之内完整的组件标签行」：自闭合 / 单行开标签（`INLINE_ONLY_LINE`）与闭合标签（`CLOSE_ONLY_LINE`）各自删掉，
 * 其余每一行原样保留。不做开闭配对、不判归属（配对猜错会静默吞正文，评审连出三轮），也不认跨行的开标签（属性跨行的
 * 整段原样保留，最坏是几行属性噪音）。所以「非标签行一行不少」对任何输入都成立，没有判据可破；最坏结果是留下组件的
 * 子内容，对读文档的 agent 只是多余文字。围栏内的一行都不动。
 */
export function sanitizeMarkdown(markdown: string): string {
  let inFence = false;
  const out: string[] = [];
  for (const line of markdown.replace(/\r\n/g, "\n").split("\n")) {
    if (FENCE.test(line)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }
    if (!inFence && (INLINE_ONLY_LINE.test(line) || CLOSE_ONLY_LINE.test(line))) continue;
    out.push(line);
  }
  return `${out
    .join("\n")
    .replace(/^---\n[\s\S]*?\n---\n/, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()}\n`;
}

export function fileOfLink(link: string): string {
  return link.endsWith("/") ? `${link.slice(1)}index.md` : `${link.slice(1)}.md`;
}

/** 正文第一段的一句话摘要：去掉链接和行内标记，截到 70 字。 */
export function summaryOf(body: string): string {
  let inFence = false;
  let inContainer = false;
  for (const raw of body.split("\n")) {
    if (FENCE.test(raw)) {
      inFence = !inFence;
      continue;
    }
    const line = raw.trim();
    // `::: tip` 到 `:::` 之间是提示框，不当摘要
    if (!inFence && line.startsWith(":::")) {
      inContainer = line.length > 3;
      continue;
    }
    if (inFence || inContainer || line === "" || /^(#|:::|\||>|<|[-*]\s|\d+\.\s)/.test(line))
      continue;
    const text = line
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[`*_]/g, "")
      .trim();
    const first = text.split(/(?<=[。！？])/)[0] ?? text;
    return first.length > 70 ? `${first.slice(0, 70)}…` : first;
  }
  return "";
}

export function titleOf(body: string, fallback: string): string {
  return /^#\s+(.+)$/m.exec(body)?.[1]?.trim() ?? fallback;
}

export function loadPage(srcDir: string, link: string, label: string): LlmsPage | undefined {
  const file = fileOfLink(link);
  const path = join(srcDir, file);
  if (!existsSync(path)) return undefined;
  const body = sanitizeMarkdown(readFileSync(path, "utf8"));
  return { link, file, title: titleOf(body, label), summary: summaryOf(body), body };
}

/** 一个站的 llms 输出配置：docs 与 design 同一套生成，只换标题、挂载点和索引开头的说明。 */
export interface LlmsSite {
  title: string;
  summary: string;
  /** 站点挂载点，如 /docs/、/design/；拼接文件里的站内相对链接用 */
  base: string;
  /** llms.txt 里摘要之后、读者分节之前的说明行 */
  intro: string[];
  /** 读者分节顺序：llms.txt 按它列，llms-full.txt 按它拼 */
  audiences: Audience[];
  /** 拼成 llms-developers.txt 的读者；缺省不写这份 */
  developerAudiences?: Audience[];
  developersTitle?: string;
  fullTitle?: string;
}



/** 每个读者一节，节内按侧栏分组；同一页在多个读者下出现时只在第一次出现处列出，其余不重复。 */
export function buildIndex(
  sections: Array<{ audience: Audience; pages: Map<string, LlmsPage> }>,
  site: Pick<LlmsSite, "title" | "summary" | "intro">,
): string {
  const lines = [`# ${site.title}`, "", `> ${site.summary}`, "", ...site.intro];
  const seen = new Set<string>();
  for (const { audience, pages } of sections) {
    lines.push("", `## ${audience.title}`);
    for (const group of audience.groups) {
      const items = group.items.flatMap((item) => {
        const page = pages.get(item.link);
        if (!page || seen.has(page.link)) return [];
        seen.add(page.link);
        const summary = page.summary ? `：${page.summary}` : "";
        return [`- [${item.text}](${page.file})${summary}`];
      });
      if (items.length > 0) lines.push("", `### ${group.text}`, "", ...items);
    }
  }
  return `${lines.join("\n")}\n`;
}

/**
 * 拼接文件里的站内相对链接（`../reference/cli.md`）按文件所在目录解析会指错：改成站内绝对路径
 * （`/docs/reference/cli.md`）。代码围栏里的、`#锚点`、`http(s):`、`mailto:` 和已是绝对的不动。
 */
export function absolutizeLinks(
  body: string,
  file: string,
  base = "/design/",
  /** 只改指向 public/ 的链接（每页 .md 原文用：其余相对链接在原位置解析得对） */
  onlyPublic = false,
): string {
  const dir = posix.dirname(file);
  let inFence = false;
  return body
    .split("\n")
    .map((line) => {
      if (FENCE.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      return line.replace(/\]\(([^)\s]+)\)/g, (all, href: string) => {
        if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(href)) return all;
        const [path = "", hash] = href.split("#");
        // VitePress 把 public/ 下的文件发在站点根（`/docs/beta/x.png`），源文件里写的是 `../public/beta/x.png`
        const normalized = posix.normalize(posix.join(dir === "." ? "" : dir, path));
        if (onlyPublic && !normalized.startsWith("public/")) return all;
        const target = normalized.replace(/^public\//, "");
        return `](${base}${target}${hash === undefined ? "" : `#${hash}`})`;
      });
    })
    .join("\n");
}

export function concatPages(
  title: string,
  pages: LlmsPage[],
  summary: string,
  base: string,
): string {
  const parts = [`# ${title}\n\n> ${summary}\n`];
  for (const page of pages)
    parts.push(`<!-- 页面：${page.file} -->\n\n${absolutizeLinks(page.body, page.file, base)}`);
  return `${parts.join("\n---\n\n")}`;
}

function orderedPages(audience: Audience, pages: Map<string, LlmsPage>): LlmsPage[] {
  const out: LlmsPage[] = [];
  for (const group of audience.groups)
    for (const item of group.items) {
      const page = pages.get(item.link);
      if (page) out.push(page);
    }
  return out;
}

function unique(pages: LlmsPage[]): LlmsPage[] {
  const seen = new Set<string>();
  return pages.filter((p) => !seen.has(p.link) && !!seen.add(p.link));
}


export function generateLlms(
  srcDir: string,
  outDir: string,
  site: LlmsSite,
): { pages: number } {
  const load = (audience: Audience): Map<string, LlmsPage> => {
    const map = new Map<string, LlmsPage>();
    for (const g of audience.groups)
      for (const item of g.items) {
        const page = loadPage(srcDir, item.link, item.text);
        if (page) map.set(item.link, page);
      }
    return map;
  };
  const loaded = site.audiences.map((audience) => ({ audience, pages: load(audience) }));
  const pagesOf = (audiences: Audience[]) =>
    unique(
      loaded
        .filter((l) => audiences.includes(l.audience))
        .flatMap((l) => orderedPages(l.audience, l.pages)),
    );

  const write = (name: string, text: string) => {
    const path = join(outDir, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  };
  write("llms.txt", buildIndex(loaded, site));
  const all = pagesOf(site.audiences);
  if (site.developerAudiences)
    write(
      "llms-developers.txt",
      concatPages(
        site.developersTitle ?? site.title,
        pagesOf(site.developerAudiences),
        site.summary,
        site.base,
      ),
    );
  write("llms-full.txt", concatPages(site.fullTitle ?? site.title, all, site.summary, site.base));
  for (const page of all) write(page.file, absolutizeLinks(page.body, page.file, site.base, true));
  return { pages: all.length };
}
