/**
 * `band-design/markdown`：人写给人看的正文，显示与输入同一套规则。
 * 评论、对话、修改请求、批准说明、发布说明、记忆、反馈都从这里引。公开面不带 mdast / micromark 的名字（它们是实现）。
 */
export { Markdown } from "./Markdown";
export { markdownPlainText } from "./plain-text";
export { MarkdownInput } from "./MarkdownInput";
export {
  type MarkdownPreview,
  type UseMarkdownPreviewOptions,
  useMarkdownPreview,
} from "./use-markdown-preview";
