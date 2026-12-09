/**
 * 一行摘要：卡片、队列行、引用片段用。去掉 Markdown 标记、折叠空白，不渲染块级。
 * 与 `Markdown` 同一套解析，所以「显示出来是什么字，摘要就是什么字」；图片取替代文字、原始 HTML 按原文保留（不吞内容）。
 */
import type { Nodes } from "mdast";
import { parseMarkdown } from "./parse";

/** 这些节点的子节点各占一块，块与块之间补一个空格，免得「# 标题」与下一段的字粘在一起。 */
const BLOCK_PARENTS: ReadonlySet<string> = new Set([
  "root",
  "blockquote",
  "list",
  "listItem",
  "table",
  "tableRow",
  "tableCell",
  "footnoteDefinition",
]);

function plain(n: Nodes): string {
  switch (n.type) {
    case "text":
    case "inlineCode":
    case "code":
      return n.value;
    case "image":
    case "imageReference":
      return n.alt ?? "";
    case "break":
      return " ";
    case "html":
      // 同显示侧：html 节点按原文字面保留，不吞内容；definition 等仍为空
      return n.value;
    case "definition":
    case "thematicBreak":
    case "footnoteReference":
      return "";
    default: {
      if (!("children" in n)) return "";
      const kids = (n.children as Nodes[]).map(plain);
      return kids.join(BLOCK_PARENTS.has(n.type) ? " " : "");
    }
  }
}

/** 摘要文字：去标记、折叠空白（含换行）、去首尾空白。 */
export function markdownPlainText(text: string): string {
  return plain(parseMarkdown(text)).replace(/\s+/g, " ").trim();
}
