/**
 * 构建期的 markdown 渲染器：把 `components/*.md`、`foundations/*.md` 等切出来的段落渲染成 HTML。
 * 2026-11 删 VitePress 时从它的 `createMarkdownRenderer` 移来（markdown-it + shiki 双主题 + 标题锚点），
 * 只留这些 md 实际用到的部分（没有容器、行号、行高亮、片段引入、frontmatter 钩子），输出与旧渲染器逐字节一致
 * （`site/markdown.test.mjs` 守着几处关键形态）。
 *
 * 渲染出的形态，页面样式与 `copy.tsx` 依赖：
 * - 代码块：`<div class="language-x vp-adaptive-theme"><button class="copy">` + shiki 双主题的 `<pre class="shiki … vp-code">`；
 * - 标题：`<h2 id tabindex="-1">…<a class="header-anchor">`；表格：`<table tabindex="0">`；
 * - 站内相对链接：`./x.md` 渲染成 `./x.html`（`doc-plugin.ts` 的 `fixLinks` 再按本页地址解析成站内路由）。
 */
import { slugify } from "@mdit-vue/shared";
import MarkdownIt from "markdown-it";
import anchor from "markdown-it-anchor";
import { type Highlighter, createHighlighter } from "shiki";

export type Md = MarkdownIt;

const THEMES = { light: "github-light", dark: "github-dark" } as const;
const EXTERNAL_URL = /^(?:[a-z]+:|\/\/)/i;
const INDEX_MD = /(^|.*\/)index.md(#?.*)$/i;
// 这些扩展名的链接当文件，不当页面（与旧渲染器同一张表）
const FILE_EXTENSIONS = new Set(
  "3g2,3gp,aac,ai,apng,au,avif,bin,bmp,cer,class,conf,crl,css,csv,dll,doc,eps,epub,exe,gif,gz,ics,ief,jar,jpe,jpeg,jpg,js,json,jsonld,m4a,man,mid,midi,mjs,mov,mp2,mp3,mp4,mpe,mpeg,mpg,mpp,oga,ogg,ogv,ogx,opus,otf,p10,p7c,p7m,p7s,pdf,png,ps,qt,roff,rtf,rtx,ser,svg,t,tif,tiff,tr,ts,tsv,ttf,txt,vtt,wav,weba,webm,webp,woff,woff2,xhtml,xml,yaml,yml,zip".split(
    ",",
  ),
);

const escapeHtml = (s: string) =>
  s
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/&(?![\w#]+;)/g, "&amp;");

function treatAsHtml(pathname: string): boolean {
  const ext = pathname.split(".").pop();
  return ext == null || !FILE_EXTENSIONS.has(ext.toLowerCase());
}

/** 围栏语言：去掉 `{行高亮}`、`:line-numbers` 一类后缀，只剩语言名。 */
function langOf(info: string): string {
  return info
    .trim()
    .replace(/=(\d*)/, "")
    .replace(/:(no-)?line-numbers({| |$|=\d*).*/, "")
    .replace(/(-vue|{| ).*$/, "");
}

function highlight(hl: Highlighter, code: string, lang: string): string {
  const loaded = hl.getLoadedLanguages();
  const l = (lang || "txt").toLowerCase();
  const use = l === "txt" || l === "text" || loaded.includes(l) ? l : "txt";
  return hl.codeToHtml(code.trimEnd(), {
    lang: use,
    themes: THEMES,
    defaultColor: false,
    transformers: [
      {
        name: "band:pre",
        pre(node) {
          this.addClassToHast(node, "vp-code");
          // 页面脚本不把代码里的 `{{` 当插值（旧站是 Vue；这里留着属性，输出不变）
          node.properties["v-pre"] = "";
          // shiki 在 pre 上写的默认色行内样式去掉：颜色全走 --shiki-light / --shiki-dark
          node.properties.style = undefined;
        },
      },
    ],
  });
}

let cached: Promise<Md> | undefined;

/** 渲染器只建一次（shiki 加载语言要几百毫秒）；`base` 给站内绝对链接（`/x`）加前缀。 */
export function createMarkdown(base: string): Promise<Md> {
  cached ??= build(base);
  return cached;
}

async function build(base: string): Promise<Md> {
  const hl = await createHighlighter({
    themes: [THEMES.light, THEMES.dark],
    langs: ["tsx", "ts", "html", "css", "yaml", "json", "bash"],
  });
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    highlight: (str, lang) => highlight(hl, str, langOf(lang)),
  });
  md.linkify.set({ fuzzyLink: false });

  // 代码块外包一层：语言名与复制按钮
  const fence = md.renderer.rules.fence;
  if (!fence) throw new Error("markdown-it 缺 fence 渲染规则");
  md.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    if (!token) return "";
    token.info = token.info.replace(/\[.*\]/, "");
    const lang = langOf(token.info);
    return `<div class="language-${lang} vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">${lang}</span>${fence(tokens, idx, options, env, self)}</div>`;
  };

  md.renderer.rules.table_open = () => '<table tabindex="0">\n';

  // 链接：外链新窗口；站内相对链接 `x.md` → `x.html`（后面 fixLinks 再换成路由）；`/x` 加 base
  md.renderer.rules.link_open = (tokens, idx, options, _env, self) => {
    const token = tokens[idx];
    const hrefAttr = token?.attrs?.[token.attrIndex("href")];
    if (token && hrefAttr && token.attrIndex("target") < 0 && token.attrIndex("download") < 0) {
      const url = hrefAttr[1];
      if (EXTERNAL_URL.test(url)) {
        token.attrSet("target", "_blank");
        token.attrSet("rel", "noreferrer");
      } else {
        const { pathname, protocol } = new URL(url, "http://a.com");
        if (!url.startsWith("#") && protocol.startsWith("http") && treatAsHtml(pathname)) {
          let next: string;
          const indexMatch = INDEX_MD.exec(url);
          if (indexMatch) {
            next = `${indexMatch[1]}${indexMatch[2]}`;
          } else {
            let clean = url.replace(/[?#].*$/, "");
            if (clean.endsWith(".md")) clean = clean.replace(/\.md$/, ".html");
            if (!clean.endsWith(".html") && !clean.endsWith("/")) clean += ".html";
            const parsed = new URL(url, "http://a.com");
            next = clean + parsed.search + parsed.hash;
          }
          if (!next.startsWith("/") && !next.startsWith("./")) next = `./${next}`;
          hrefAttr[1] = decodeURI(next);
        } else if (url.startsWith("#")) {
          hrefAttr[1] = decodeURI(url);
        }
        if (hrefAttr[1].startsWith("/")) hrefAttr[1] = `${base}${hrefAttr[1]}`.replace(/\/+/g, "/");
      }
    }
    return self.renderToken(tokens, idx, options);
  };

  // 文本里的实体（`&lt;`、`&amp;`）原样保留
  md.renderer.rules.text = (tokens, idx) => escapeHtml(tokens[idx]?.content ?? "");

  md.use(anchor, {
    slugify,
    permalink: anchor.permalink.linkInsideHeader({
      symbol: "&ZeroWidthSpace;",
      renderAttrs: (slug, state) => {
        const i = state.tokens.findIndex((t) => t.attrs?.find((a) => a[0] === "id")?.[1] === slug);
        return { "aria-label": `Permalink to "${state.tokens[i + 1]?.content ?? ""}"` };
      },
    }),
  });
  return md;
}
