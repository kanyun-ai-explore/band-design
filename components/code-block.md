# 代码块

只读源码与配置片段展示块：带文件名与语言头、可选行号、定位行高亮、长片段折叠与内置一键复制。

## 何时用 / 何时不用

- 用：展示配置文件、接口示例、报错定位片段或生成的源码，且需要行号、高亮行或一键复制。
- 不用：要展示命令行执行与退出码（用 [命令块](./command-block.md)）；要对比修改前后的文字增删（用 [行内对比与变更摘要](./inline-diff.md)）；要渲染完整富文本与内嵌代码（用 [Markdown](./markdown.md)）。

## 看一看

<ReactStage demo="code-blocks" label="代码块：文件名头、起始行号、定位高亮行与长代码折叠" />
<ReactStage demo="code-blocks" label="代码块（390）" narrow />

- 整块落在 `--sunk` 浅底上，无外框与内部分割线；高亮行用 `--accent-soft` 横贯整行并加粗对应行号。
- 全部行按纯文本节点渲染，不拼 HTML，适合直接展示不可信的模型输出。

## 零件

| 零件 | 说明 |
|---|---|
| 头部条 | 可选文件名、语言标记与右侧 `CopyButton` |
| 代码区 | 支持 `lineNumbers`、`startLine` 偏移与 `highlightLines` 定位高亮，超宽行内部横向滚动 |
| 折叠开关 | 超出 `collapseAfter` 行数时显示「展开其余 N 行 / 收起代码」 |

## 行为

| 状态 | 行为 |
|---|---|
| 高亮行 | `highlightLines` 按实际行号（含 `startLine` 偏移）匹配高亮 |
| 长片段折叠 | `collapseAfter > 0` 且总行数超过阈值时默认只画前 N 行，点击展开全部 |
| 复制源码 | 复制按钮始终复制完整源码（含被折叠的剩余行） |

## 响应式

超长代码行在 `.band-code-scroll` 内横向滚动，不撑破外层页面宽度。

## 代码

```tsx
import { CodeBlock } from "band-design";

<CodeBlock
  filename="src/components/Citation.tsx"
  language="tsx"
  lineNumbers
  startLine={42}
  highlightLines={[44]}
  code={`export function Citation({ label, missing }: CitationProps) {\n  return <button data-missing={missing ? "" : undefined}>{label}</button>;\n}`}
/>
```
