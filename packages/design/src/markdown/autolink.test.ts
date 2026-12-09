/**
 * 中文标点边界的解析测试（表在 `autolink-cases.ts`）：`parseMarkdown`（`Markdown` 显示与
 * `markdownPlainText` 摘要共用）解析出的 inline 节点序列逐例核对。阳性对照：不加扩展的裸 `gfm()`
 * 在主现象那行一定吞字（证明这些用例真的在测这个边界）。
 */
import type { RootContent } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";
import { describe, expect, it } from "vitest";
import { allCases, cjkBoundaryCases } from "./autolink-cases";
import { parseMarkdown } from "./parse";
import { markdownPlainText } from "./plain-text";

/** 段内 inline 节点拍平成 `link:<url>` / `text:<字>`。 */
function inlineOf(src: string): string[] {
  const tree = parseMarkdown(src);
  const para = (tree.children[0] as { children?: RootContent[] } | undefined)?.children ?? [];
  return para.flatMap((n) => {
    if (n.type === "link") return [`link:${n.url}`];
    if (n.type === "text") return [`text:${n.value}`];
    return [`${n.type}:`];
  });
}

describe("Markdown 解析：裸网址在中文标点前终止", () => {
  it.each(allCases.map((c) => [c.src, c.inline] as const))("%s", (src, inline) => {
    expect(inlineOf(src)).toEqual(inline);
  });

  it("阳性对照：不加扩展时主现象那行一定吞字（用例真的在测这个边界）", () => {
    const src = cjkBoundaryCases[0]?.src as string;
    const bare = fromMarkdown(src, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
    const para = bare.children[0];
    expect(para?.type === "paragraph" && para.children.length).toBe(1);
    expect(para?.type === "paragraph" && para.children[0]?.type).toBe("link");
  });

  it("摘要文字完整；链接文字止于网址（解析结构的敏感断言）", () => {
    const src = "https://example.com。假设不对。";
    // 摘要入口真跑一遍：文字完整、不丢字（对解析收口不敏感——串接恒等，只证摘要不丢内容）
    expect(markdownPlainText(src)).toBe("https://example.com。假设不对。");
    // 敏感断言：只有这条能抓住「扩展没接上/拷贝退回上游」——那时整段是一个 link
    expect(inlineOf(src)).toEqual(["link:https://example.com", "text:。假设不对。"]);
  });
});
