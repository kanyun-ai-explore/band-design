# 工具栏

单 Tab 停点、支持方向键在动作与开关之间漫游的通用工具栏（`Toolbar`、`ToolbarButton`、`ToolbarGroup`、`ToolbarSeparator`）。

## 何时用 / 何时不用

- 用：编辑器、画布或面板顶部的动作按钮与开关组合，希望键盘用户一次 Tab 进栏、方向键快速切换。
- 不用：划词后的轻浮原地动作泡（用 [划词浮泡](./selection-bubble.md)）；列表多选后的底部批量浮条（用 [批量选择条](./selection-bar.md)）；顶层站点导航链接（用 [分级导航菜单](./nav-menu.md)）。

## 看一看

<ReactStage demo="toolbars" label="工具栏：透明、浅底与浮影三种承载面" />
<ReactStage demo="toolbars" label="工具栏（390）" narrow />

- 单 Tab 停点、左右/上下方向键漫游与 Home / End 跳转由 `@ui-sdk/react/toolbar` 提供。
- 按钮直接复用 Band Design `.btn sm ghost` / `.btn sm` / `.btn sm primary`，分组间仅用一道极淡 `--rule` 细线隔开。

## 零件

| 零件 | 说明 |
|---|---|
| `Toolbar` | 根容器，支持 `horizontal` / `vertical` 方向与 `plain` / `sunk` / `float` 三种面 |
| `ToolbarButton` | 自动参与方向键漫游的工具栏按钮 |
| `ToolbarGroup` / `ToolbarSeparator` | 关联按钮分组与细线分隔 |

## 行为

| 状态 | 行为 |
|---|---|
| 键盘漫游 | Tab 进入工具栏一次，方向键在所有未禁用按钮与 `Toggle` 间移动 |
| 承载面 | `plain` 无外框；`sunk` 浅灰托底；`float` 外围单圈描边 + `--shadow-pop` |

## 响应式

窄屏下按钮自然折行，按钮圆角与触屏热区继承 `.btn` 规范。

## 代码

```tsx
import { Toolbar, ToolbarButton, ToolbarSeparator } from "band-design";

<Toolbar ariaLabel="编辑工具栏" surface="sunk">
  <ToolbarButton onClick={undo}>撤销</ToolbarButton>
  <ToolbarButton onClick={redo}>重做</ToolbarButton>
  <ToolbarSeparator />
  <ToolbarButton variant="primary" onClick={publish}>发布</ToolbarButton>
</Toolbar>
```
