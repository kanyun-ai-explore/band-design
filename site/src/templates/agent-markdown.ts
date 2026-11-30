import type { LayoutTemplate } from "./types";

/** 代码块的语言标记，按文件扩展名。 */
const LANG: Readonly<Record<string, string>> = { json: "json", yaml: "yaml", ts: "ts" };

/** 一个文件一块：`### <路径>` 加带语言标记的代码块，内容原样放进去、不加任何前缀。 */
export function fileBlock(heading: string, ext: string, code: string): string {
  const lang = LANG[ext] ?? "";
  const path = heading;
  return `### ${path}\n\n\`\`\`${lang}\n${code.replace(/\n$/, "")}\n\`\`\``;
}

/** 页头「复制给 agent」：`views` 片段 + 骨架各文件，Markdown 分块，agent 一眼看出要建几个文件。 */
export function agentMarkdown(
  t: LayoutTemplate,
  skeleton: readonly { file: string; code: string }[],
  dir: string,
  withSkeleton: boolean,
): string {
  const blocks = [fileBlock("band/workshop.yaml（只替换其中的 views 段）", "yaml", t.views)];
  if (withSkeleton)
    for (const f of skeleton)
      blocks.push(fileBlock(`${dir}/${f.file}`, f.file.split(".").pop() ?? "", f.code));
  return `${blocks.join("\n\n")}\n`;
}
