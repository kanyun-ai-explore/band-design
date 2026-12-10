# 引用块

语义化的引用摘录段落（`<blockquote>`），用于呈现规范原文、用户需求原话或外部证据节选。

## 何时用 / 何时不用

- 用：正文、评审意见或证据面板中需要整段摘录一段原话并附带来源出处。
- 不用：段内角标与可展开原文来源列表（用 [引用与来源](./citation.md)）；需要操作按钮的系统提示条（用 [通知条](./notice-stack.md)）。

## 看一看

<ReactStage demo="blockquotes" label="引用块：默认与强调竖线、附来源出处" />
<ReactStage demo="blockquotes" label="引用块（390）" narrow />

- 无外框、无底色块，仅靠左侧一条 2px 竖线（默认 `--rule`，强调态 `--accent`）区分正文与摘录。
- 来源出处放在 `<footer><cite>` 中并以 `--muted` 弱化。

## 零件

| 零件 | 说明 |
|---|---|
| 正文 | 摘录内容，支持纯文本或结构化行内元素 |
| 来源出处 | 可选 `source` 与语义 `cite` 链接 |

## 行为

| 状态 | 行为 |
|---|---|
| 语义标签 | 输出原生 `<blockquote>` 与 `<cite>`，屏幕阅读器按引用语义播报 |
| 强调态 | `tone="accent"` 把左侧细线切为 `--accent` |

## 响应式

长单词与链接通过 `overflow-wrap: anywhere` 自动折行，不撑破窄栏。

## 代码

```tsx
import { Blockquote } from "band-design";

<Blockquote source="界面边界规范" tone="accent">
  从页面背景往里数，最多出现一圈闭合边框。
</Blockquote>
```
