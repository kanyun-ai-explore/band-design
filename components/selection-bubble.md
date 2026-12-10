# 划词浮泡

划词或选中内容后浮在锚点上方的轻量操作栏，用于就地提意见、引用到发送框或复制片段。

## 何时用 / 何时不用

- 用：用户在文档、对话或产物中框选一段文字或元素后，提供 2–4 个高频原地动作。
- 不用：列表多选后的批量操作汇总（用 [批量选择条](./selection-bar.md)）；需要带分组、快捷键和勾选态的下拉列表（用 [菜单](./menu.md)）。

## 看一看

<ReactStage demo="selection-bubbles" label="划词浮泡：主动作「提意见」与辅助动作复用 .btn sm" />
<ReactStage demo="selection-bubbles" label="划词浮泡（390）" narrow />

- 作为独立浮层，外围仅有一圈极淡描边与 `--shadow-float` 浮层影，内部动作全部复用 `.btn sm ghost`（最多一个 `.btn sm primary` 主动作），无内部分隔线。
- `open={false}` 或 `actions` 为空时不渲染；定位坐标由宿主或浮层容器控制。

## 零件

| 零件 | 说明 |
|---|---|
| 浮泡容器 | `role="toolbar"`，`--r-lg` 圆角与 `--shadow-float` 阴影 |
| 动作按钮 | 可选图标 + 动词短语，直接复用 `.btn sm ghost` / `.btn sm primary` |

## 行为

| 状态 | 行为 |
|---|---|
| 显隐控制 | 通过 `open` 切换渲染状态 |
| 单主动作 | 最多给一项设 `primary: true`（如「提意见」），其余保持透明底按钮 |

## 响应式

容器 `flex-wrap: wrap` 与 `max-width: 100%`，在 390px 移动端按钮自动折行不溢出视口。

## 代码

```tsx
import { SelectionBubble } from "band-design";

<SelectionBubble
  actions={[
    { id: "comment", label: "提意见", primary: true, onSelect: () => {} },
    { id: "quote", label: "引用", onSelect: () => {} },
    { id: "copy", label: "复制", onSelect: () => {} },
  ]}
/>
```
