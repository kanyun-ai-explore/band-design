# 文件引用

行内文件与行号引用胶囊，嵌入对话正文、评审意见或执行摘要里，点击即可定位到具体文件与行号。

## 何时用 / 何时不用

- 用：在正文句子或工具摘要中行内提及某个代码文件、行范围或文档章节，方便一键打开。
- 不用：要展示带预览图或大小的独立文件卡片（用 [纸卡与项目卡](./file-card.md)）；要引用结论背后的原文摘录与防幻觉核验（用 [溯源引用与来源列表](./citation.md)）。

## 看一看

<ReactStage demo="file-references" label="文件引用：代码行范围、文档章节与新增/修改/删除状态点" />
<ReactStage demo="file-references" label="文件引用（390）" narrow />

- 默认 `compact` 自动把深层目录折叠为 `…/上一级目录/文件名`，完整路径放进原生 `title` 悬停可见。
- 无边框浅底（`--fill`），悬停用中性 `--fill-2`（不用 `--accent-soft`）；变更标识采用等宽符号 `+` / `~` / `-` 而非彩色圆点；传 `onClick` 渲染为 `<button>`，传 `href` 渲染为 `<a>`，都不传则为静态只读标签。

## 零件

| 零件 | 说明 |
|---|---|
| 类型图标 | 根据扩展名自动区分代码文件与文稿图标 |
| 路径段 | 灰字目录前缀 + 加粗文件名，超长单行省略 |
| 位置后缀 | `:42`、`:42-58` 或 `· 第 3 节` |
| 变更符号 | 可选等宽符号：`+` 新增、`~` 已修改、`-` 已删除（附带读屏标签） |

## 行为

| 状态 | 行为 |
|---|---|
| 交互态 | 传 `onClick` 或 `href` 时启用悬停高亮与焦点环 |
| 只读态 | 不传交互属性时渲染为行内 `<span>`，不抢键盘焦点 |

## 响应式

`max-width: 100%` 配合内部路径 `text-overflow: ellipsis`，在 390px 窄列里不撑破正文行宽。

## 代码

```tsx
import { FileReference } from "band-design";

<p>
  已更新 <FileReference path="src/components/Citation.tsx" line={42} endLine={68} change="modified" onClick={() => {}} /> 中的角标配色，
  并同步了 <FileReference path="docs/退款规则.md" section="第 3.2 条" />。
</p>
```
