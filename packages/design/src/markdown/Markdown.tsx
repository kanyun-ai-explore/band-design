/**
 * 人写给人看的正文：评论、对话、修改请求、说明文档、记忆、反馈都用它显示。
 * 按 GFM 解析（mdast），只画正文用得着的几种块。安全规则固定，不给调用方开口子：
 * 1. 原始 HTML（块级、行内）不渲染、不执行：按原文字面显示为文本，不出元素与 on* 属性；
 * 2. 链接只认 http / https 的绝对地址，其余（javascript:、data:、mailto:、相对路径、协议相对）只留文字；
 * 3. 图片（行内与引用式）只留替代文字，不发图片请求。
 * 放行的链接一律 `target="_blank" rel="noreferrer noopener"`。
 *
 * 外层是一个 `display: contents` 的 `<div>`，只用来挂疏密（`data-density`）：在宿主的 grid / flex 里孩子仍是宿主的
 * 直接孩子，现有 README 与阶段参数回看的版式不变。
 */
import type { Definition, Nodes, TableCell } from "mdast";
import { Fragment, type JSX, type ReactNode, useMemo } from "react";
import "./markdown.css";
import { parseMarkdown } from "./parse";

/** 只放行 http(s) 的绝对地址（`//x`、`http:x` 这类相对或残缺写法一律不认）。 */
export function safeMarkdownHref(url: string): string | undefined {
  const trimmed = url.trim();
  if (!/^https?:\/\/[^\s/]/i.test(trimmed)) return undefined;
  try {
    const u = new URL(trimmed);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : undefined;
  } catch {
    return undefined;
  }
}

interface Ctx {
  breaks: boolean;
  headingOffset: number;
  /** 引用式链接与图片的定义，按标识符（已小写归一）取地址。 */
  defs: ReadonlyMap<string, string>;
}

/** 收集所有 `[x]: url` 定义：引用式链接按它找地址，找不到当没写链接。 */
function collectDefinitions(root: Nodes): Map<string, string> {
  const defs = new Map<string, string>();
  const walk = (n: Nodes) => {
    if (n.type === "definition") {
      const d = n as Definition;
      // 重复定义以第一条为准（CommonMark）
      if (!defs.has(d.identifier)) defs.set(d.identifier, d.url);
    }
    if ("children" in n) for (const c of n.children as Nodes[]) walk(c);
  };
  walk(root);
  return defs;
}

function children(nodes: readonly Nodes[], ctx: Ctx): ReactNode {
  return nodes.map((n, i) => (
    // 节点没有稳定 id；正文是只读的整段，顺序就是身份
    // biome-ignore lint/suspicious/noArrayIndexKey: 静态文档的节点按位置排
    <Fragment key={i}>{render(n, ctx)}</Fragment>
  ));
}

function anchor(href: string | undefined, kids: ReactNode): ReactNode {
  return href ? (
    <a href={href} target="_blank" rel="noreferrer noopener">
      {kids}
    </a>
  ) : (
    kids
  );
}

function render(n: Nodes, ctx: Ctx): ReactNode {
  switch (n.type) {
    case "root":
      return children(n.children, ctx);
    case "heading": {
      const level = Math.min(n.depth + ctx.headingOffset, 6);
      const Tag = `h${level}` as "h3";
      return <Tag>{children(n.children, ctx)}</Tag>;
    }
    case "paragraph":
      return <p>{children(n.children, ctx)}</p>;
    case "text":
      return ctx.breaks
        ? n.value.split("\n").map((line, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 静态文本按行的位置排
            <Fragment key={i}>
              {i > 0 && <br />}
              {line}
            </Fragment>
          ))
        : n.value;
    case "emphasis":
      return <em>{children(n.children, ctx)}</em>;
    case "strong":
      return <strong>{children(n.children, ctx)}</strong>;
    case "delete":
      return <del>{children(n.children, ctx)}</del>;
    case "inlineCode":
      return <code>{n.value}</code>;
    case "code":
      return (
        <pre>
          <code>{n.value}</code>
        </pre>
      );
    case "break":
      return <br />;
    case "thematicBreak":
      return <hr />;
    case "blockquote":
      return <blockquote>{children(n.children, ctx)}</blockquote>;
    case "list": {
      const items = children(n.children, ctx);
      return n.ordered ? <ol start={n.start ?? undefined}>{items}</ol> : <ul>{items}</ul>;
    }
    case "listItem":
      return <li>{children(n.children, ctx)}</li>;
    case "link":
      return anchor(safeMarkdownHref(n.url), children(n.children, ctx));
    case "linkReference": {
      const url = ctx.defs.get(n.identifier);
      return anchor(
        url === undefined ? undefined : safeMarkdownHref(url),
        children(n.children, ctx),
      );
    }
    case "image":
    case "imageReference":
      return n.alt ?? "";
    case "table": {
      // 首行是表头（GFM 要求）：用 th，样式（底色、字重）才与正文里的表同一套。
      const [head, ...rest] = n.children;
      const align = n.align ?? [];
      const cell = (c: TableCell, i: number, Tag: "th" | "td") => (
        <Tag key={i} style={align[i] ? { textAlign: align[i] } : undefined}>
          {children(c.children, ctx)}
        </Tag>
      );
      return (
        <div className="band-plugin-react-markdown-table">
          <table>
            {head && (
              <thead>
                <tr>{head.children.map((c, i) => cell(c, i, "th"))}</tr>
              </thead>
            )}
            <tbody>
              {rest.map((row, r) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: 静态文档的行按位置排
                <tr key={r}>{row.children.map((c, i) => cell(c, i, "td"))}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    case "html":
      // 原始 HTML 不渲染、不执行，但也不能整块吞掉：按原文字面当文本节点显示（React 转义，不生成元素）。
      // GFM 的 html 块从行首标签吞到空行，返回 null 会连标签后面的纯文字一起丢掉
      return n.value;
    case "definition":
      return null;
    default:
      return "children" in n ? children(n.children as Nodes[], ctx) : null;
  }
}

/** 显示：人写给人看的正文。原始 HTML 按原文字面显示（不渲染、不执行）；链接只认 http(s)；图片只留替代文字。 */
export function Markdown({
  text,
  breaks = false,
  headingOffset = 2,
  density = "comment",
}: {
  /** Markdown 原文。 */
  text: string;
  /**
   * 段内单换行是否按换行显示。缺省 false（Markdown 的标准写法：单换行显示成空格，说明文档照这个）；
   * 评论、对话这类「回车就是换行」的地方传 true。
   * @default false
   */
  breaks?: boolean;
  /**
   * 标题降几级，排在宿主自己的标题下面。
   * @default 2
   */
  headingOffset?: number;
  /**
   * 疏密：comment（评论、对话，段距小）/ document（说明、记忆，段距大）。
   * @default "comment"
   */
  density?: "comment" | "document";
}): JSX.Element {
  const tree = useMemo(() => parseMarkdown(text), [text]);
  const defs = useMemo(() => collectDefinitions(tree), [tree]);
  return (
    <div className="band-plugin-react-markdown" data-density={density}>
      {render(tree, { breaks, headingOffset, defs })}
    </div>
  );
}
