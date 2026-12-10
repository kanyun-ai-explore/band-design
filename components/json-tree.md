# 数据树

分层折叠查看 JSON 与结构化对象：展开各层级对象与数组、收起时显示字段数或项数，并内置一键复制完整 JSON。

## 何时用 / 何时不用

- 用：查看工具返回体、配置对象、事件负载等嵌套结构化数据，需要按需展开子层级。
- 不用：要展示带行号与高亮行的源码片段（用 [代码块](./code-block.md)）；要展示扁平的 6–12 个键值对属性（用 [属性表](./property-list.md)）。

## 看一看

<ReactStage demo="json-trees" label="数据树：按层级默认展开、折叠统计与一键复制" />
<ReactStage demo="json-trees" label="数据树（390）" narrow />

- 整块落在单层 `--sunk` 代码面上，无外框与内嵌白块；所有键值均以纯文本节点渲染，不拼接 HTML。
- 右上角复用 `CopyButton` 一键复制格式化 JSON。

## 零件

| 零件 | 说明 |
|---|---|
| 头部 | 可选标题与右侧复制按钮 |
| 分支节点 | 展开箭头、键名、大括号或方括号；收起时展示「N 个字段 / N 项」 |
| 叶子值 | 字符串（`--ok`）、数值与布尔（`--accent-text`）、空值（`--muted`） |

## 行为

| 状态 | 行为 |
|---|---|
| 默认展开深度 | 通过 `defaultExpandDepth`（默认 `1`）控制初始展开层级 |
| 点击折叠 | 点击任意对象或数组行切换展开与收起，`aria-expanded` 同步更新 |

## 响应式

超深或超长内容在 `.band-jtree-body` 内横向滚动，不撑破外层页面。

## 代码

```tsx
import { JsonTree } from "band-design";

<JsonTree
  title="任务参数"
  defaultExpandDepth={1}
  data={{
    stage: "review",
    checks: ["syntax", "contrast", "motion"],
    limits: { timeoutMs: 3000, retries: 2 },
  }}
/>
```
