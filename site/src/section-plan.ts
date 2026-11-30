/**
 * 一节正文怎么画（纯函数，组件与 section-plan.test.ts 共用）：
 * 文字块照画；演示块若已在预览台上默认画着（`staged`），不画第二份，换成一行指回预览台，一节最多一行；
 * 窄屏（390）演示在详情页不单独画（预览台有 390 切换）。
 */
import type { Chunk } from "../doc-plugin.ts";

export type Planned = { kind: "chunk"; chunk: Chunk } | { kind: "pointer" };

export const keyOf = (c: Chunk): string =>
  c.kind === "specimen" ? `s:${c.set}` : c.kind === "demo" ? `d:${c.demo}` : "";

export function planSection(chunks: readonly Chunk[], staged: ReadonlySet<string>): Planned[] {
  const out: Planned[] = [];
  let pointed = false;
  for (const c of chunks) {
    if (c.kind === "html" || !staged.has(keyOf(c))) {
      out.push({ kind: "chunk", chunk: c });
      continue;
    }
    if (pointed || (c.kind === "demo" && c.narrow)) continue;
    pointed = true;
    out.push({ kind: "pointer" });
  }
  return out;
}

/** 每页固定的一节；节名与详情页「何时用 / 何时不用」槽位的标题一致。 */
export const USAGE_TITLE = "何时用 / 何时不用";

/**
 * 组件 md 的「何时用 / 何时不用」是否合格，合格返回 null，否则返回原因（构建时拼进报错）。
 * 要有这一节；节里要有「不用」或「不要」的一条，并且那一条指向一个具体的邻近页（`](./x.md…` 或 `](../…`），不写空话。
 */
export function usageProblem(markdown: string): string | null {
  const lines = markdown.split("\n");
  let fence = false;
  let found = false;
  const body: string[] = [];
  for (const line of lines) {
    if (/^(```|~~~)/.test(line)) fence = !fence;
    if (!fence && line.startsWith("## ")) {
      if (found) break;
      if (line.slice(3).trim() === USAGE_TITLE) found = true;
      continue;
    }
    if (found) body.push(line);
  }
  if (!found) return `缺「## ${USAGE_TITLE}」一节`;
  const nots = body.filter((l) => /^\s*-\s*(不用|不要)[：:]/.test(l));
  if (nots.length === 0) return `「${USAGE_TITLE}」里要有一条以「不用：」或「不要：」开头的列表项`;
  if (!nots.some((l) => /\]\(\.{1,2}\/[^)]+\)/.test(l)))
    return `「${USAGE_TITLE}」里的「不用」要指向一个具体的邻近组件或页面（相对链接），不写空话`;
  return null;
}
