/**
 * Markdown 解析：显示（`Markdown`）与摘要（`markdownPlainText`）共用一个入口，按 GFM 解析成 mdast。
 * mdast、micromark 是实现细节，名字不进公开 d.ts（`index.test.ts` 守着）。
 */
import type { Root } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";
import { cjkAutolinkBoundary } from "./cjk-autolink-boundary";
import { cjkFriendlyStrong } from "./cjk-friendly-strong";

export function parseMarkdown(text: string): Root {
  return fromMarkdown(text, {
    extensions: [gfm(), cjkAutolinkBoundary(), cjkFriendlyStrong()],
    mdastExtensions: [gfmFromMarkdown()],
  });
}
