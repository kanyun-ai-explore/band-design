/**
 * 内容页：基础（`/theme/**`，含身份四页）与「页面」一节的规则页（`/pages/**`）。
 * 正文由构建期解析 `components/` 等目录下的 md 得到（`virtual:content-pages`），这里只按块画：
 * 文字原样，组件标签换成 `src/embeds` 里的 React 组件，React 示例就地画活的。
 */
import pages from "virtual:content-pages";
import type { ContentChunk } from "../../doc-plugin";
import { CONTENT_PAGES } from "../content-pages";
import { EMBEDS } from "../embeds";
import "../embeds/spec-fig.css";
import { Live } from "../live";
import { type Route, href } from "../routes";
import { Frame } from "../stage";

const byRoute = new Map(pages.map((p) => [p.route, p]));

export const isContentRoute = (route: string) => byRoute.has(route);

function Html({ html }: { html: string }) {
  return (
    <div
      className="ds-md"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: 构建期由 markdown 渲染器（site/markdown.ts）从仓内 md 生成
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function ChunkView({ chunk }: { chunk: ContentChunk }) {
  switch (chunk.kind) {
    case "html":
      return <Html html={chunk.html} />;
    case "demo":
      return chunk.narrow ? (
        <figure className="ds-narrowdemo">
          <Frame src={href(`/preview/${chunk.demo}`)} title={chunk.label} />
          <figcaption>{chunk.label}</figcaption>
        </figure>
      ) : (
        <figure className="ds-stage ds-stage-inline ds-contentdemo">
          <Live
            example={{ kind: "demo", title: chunk.label, demo: chunk.demo, code: "", codeHtml: "" }}
          />
          <figcaption>{chunk.label}</figcaption>
        </figure>
      );
    case "embed": {
      const Embed = EMBEDS[chunk.name];
      if (!Embed) throw new Error(`没有实现的组件标签 <${chunk.name}>`);
      return (
        <div className="ds-embed" data-embed={chunk.name}>
          <Embed {...chunk.props} />
        </div>
      );
    }
    case "stage":
      return (
        <figure className="ds-stage ds-stage-inline ds-contentstage">
          <style>{chunk.css.replace(/:host\b/g, ".ds-contentstage-body")}</style>
          <div
            className="ds-contentstage-body"
            role={chunk.label ? "group" : undefined}
            aria-label={chunk.label || undefined}
            // biome-ignore lint/security/noDangerouslySetInnerHtml: 构建期从仓内 md 生成
            dangerouslySetInnerHTML={{ __html: chunk.html }}
          />
        </figure>
      );
  }
}

/** 某个内容页的正文块（不带标题），`skipDemos` 里的示例不画：设置页模板已经画过同一个示例并带代码。 */
export function ContentChunks({ route, skipDemos = [] }: { route: string; skipDemos?: string[] }) {
  const page = byRoute.get(route);
  if (!page) throw new Error(`没有内容页 ${route}`);
  return (
    <>
      {page.chunks
        .filter((c) => !(c.kind === "demo" && skipDemos.includes(c.demo)))
        .map((c, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 块顺序固定，没有稳定 id
          <ChunkView key={i} chunk={c} />
        ))}
    </>
  );
}

export function ContentPageView({ route }: { route: Route }) {
  const page = byRoute.get(route);
  if (!page) return null;
  return (
    <article
      className={`ds-article ds-content-page ds-pagelede${page.pageClass ? ` ${page.pageClass}` : ""}`}
    >
      <Crumb route={route} />
      <h1>{page.title}</h1>
      {page.chunks.map((c, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 块顺序固定，没有稳定 id
        <ChunkView key={i} chunk={c} />
      ))}
    </article>
  );
}

/** 面包屑：部分 / 分组（总览页不写）。 */
function Crumb({ route }: { route: Route }) {
  const cur = CONTENT_PAGES.find((p) => p.route === route);
  if (!cur || route === "/theme") return null;
  const root = cur.section === "theme" ? { to: "/theme", zh: "基础" } : { to: "/pages", zh: "页面" };
  return (
    <p className="ds-crumb">
      <a href={href(root.to)}>{root.zh}</a>
      <span aria-hidden="true"> / </span>
      {cur.group}
    </p>
  );
}

const GROUP_ORDER = ["基础", "约定", "身份"];

/** 基础一节的侧栏：页面按分组列出（「页面」一节的侧栏在 pages/templates.tsx 的 TemplatesNav）。 */
export function ContentNav({ route }: { route: Route }) {
  // 令牌总表（/theme/tokens）不是 md 内容页，但属于基础一节：侧栏排在「基础」组最后，和总览卡片墙的位置一致
  const items = [
    ...CONTENT_PAGES.filter((p) => p.section === "theme"),
    { route: "/theme/tokens", zh: "令牌总表", group: "基础" },
  ].sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group));
  const groups = [...new Set(items.map((p) => p.group))];
  return (
    <>
      {groups.map((gr) => (
        <div className="ds-navgroup" key={gr}>
          <span>{gr}</span>
          {items
            .filter((p) => p.group === gr)
            .map((p) => (
              <a
                key={p.route}
                href={href(p.route)}
                aria-current={route === p.route ? "page" : undefined}
              >
                {p.zh}
              </a>
            ))}
        </div>
      ))}
    </>
  );
}
