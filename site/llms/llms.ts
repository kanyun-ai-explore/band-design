// Band Design 站的 llms 配置：生成逻辑在 `llms-gen.ts`，
// 这里只给标题、挂载点和读者分节。构建后写 dist/llms.txt、llms-full.txt 和每页的 .md 原文。
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Audience } from "./doc-types.ts";
import { type LlmsSite, generateLlms, sanitizeMarkdown, titleOf } from "./llms-gen.ts";
import { components, foundations, views } from "./sidebar.ts";

export const DESIGN_SITE: LlmsSite = {
  title: "Band Design",
  summary:
    "Band 的设计规范：颜色、字、间距、动效，组件的用法与状态，项目页的构成，以及写插件时的面板、查看器、浮层规范。人和 agent 共用同一套界面。",
  // 缺省挂载点；构建时用站点配置里的 base 覆盖（`generateDesignLlms`），不在这里再读一遍环境变量
  base: "/band-design/",
  intro: [
    "- 下面每个链接都是该页的 markdown 原文，按需取页；链接相对本文件的地址",
    "- **写表单 / 设置页**：读 [表单](components/form.md)、[标签输入](components/tag-input.md)、[可搜索选择](components/combobox.md) 与 [React 组件](components/react.md)",
    "- **整段贴进 `AGENTS.md` 的常驻规则**：[rules.md](rules.md)（先找现成组件、每页「何时用 / 何时不用」、收尾自检）；组件清单见 `components.json`，工坊整页模板见站点「页面」一节（`pages/`）",
    "- **写插件界面**：读 [插件设计清单](views/checklist.md) 与 [面板](views/panels.md)",
    '- 页面里的动态演示在 markdown 原文里省略了；状态与尺寸都写在文字和表格里。部分页还留着 HTML 结构块（示意图与演示结构，如 `<div class="spec-fig">`），读里面的文字，忽略标签',
    "- 命令行、插件协议、`band dev` 等不在这里，见文档站 `../docs/llms.txt`",
  ],
  audiences: [foundations, components, views],
  fullTitle: "Band Design：全部",
};

/**
 * 组件分节：侧栏里排好序的那些在前，`components/` 下其余的 md（后加的组件、侧栏还没写进去的）按文件名接在后面，
 * 标题取 md 的一级标题。这样 `components.json` 里每个组件的 `markdown` 链接都有文件，加组件不用再改 `sidebar.ts`。
 */
export function componentsAudience(srcDir: string): Audience {
  const listed = new Set(components.groups.flatMap((g) => g.items.map((i) => i.link)));
  const extra = readdirSync(join(srcDir, "components"))
    .filter((f) => f.endsWith(".md") && f !== "index.md")
    .map((f) => `/components/${f.slice(0, -3)}`)
    .filter((link) => !listed.has(link))
    .sort()
    .map((link) => {
      const body = sanitizeMarkdown(readFileSync(join(srcDir, `${link.slice(1)}.md`), "utf8"));
      return { text: titleOf(body, link.split("/").pop() ?? link), link };
    });
  const [first, ...rest] = components.groups;
  if (!first || extra.length === 0) return components;
  return { ...components, groups: [{ ...first, items: [...first.items, ...extra] }, ...rest] };
}

/** `base` 取构建里实际生效的挂载点（`siteConfig.site.base`），与站点构建的 base 同一个来源。 */
export function generateDesignLlms(
  srcDir: string,
  outDir: string,
  base: string,
): { pages: number } {
  return generateLlms(srcDir, outDir, {
    ...DESIGN_SITE,
    base,
    audiences: [foundations, componentsAudience(srcDir), views],
  });
}
