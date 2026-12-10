# 命令面板

支持关键词过滤、分组、上下键高亮与快捷键提示的命令检索面板，既可内联展示，也可传入 `open` 作为全局模态弹窗唤起。

## 何时用 / 何时不用

- 用：全站或工作区内的快捷命令检索、跨页跳转或带快捷键提示的动作集中入口。
- 不用：表单里的单选或多选候选（用 [可搜索选择](./combobox.md)）；围绕单个按钮展开的小型操作列表（用 [菜单](./menu.md)）。

## 看一看

<ReactStage demo="command-palettes" label="命令面板：分组检索、键盘高亮与模态唤起" />
<ReactStage demo="command-palettes" label="命令面板（390）" narrow />

- 过滤、上下键循环高亮与回车执行由 `@ui-sdk/react/command` 提供，模态模式下焦点困住与 IME 安全的 Esc 由 `@ui-sdk/react/dialog` 提供。
- 仅最外层一圈 `--rule` 细边与 `--shadow-pop`，内部零分隔线，高亮项使用中性 `--fill`。

## 零件

| 零件 | 说明 |
|---|---|
| 搜索框 | 顶部无边框输入框配搜索图标，输入时实时筛选所有分组 |
| 分组与命令项 | 分组标题、可选前置图标、命令名称与右侧等宽快捷键提示 |
| 空态提示 | 无命中项时展示「未找到匹配命令」 |

## 行为

| 状态 | 行为 |
|---|---|
| 内联与模态 | 省略 `open` 时直接作为面板渲染；传入 `open` 与 `onOpenChange` 时自动以顶层弹窗打开 |
| 键盘执行 | 上下方向键切换高亮项，Enter 执行并触发 `onSelect`，禁用项自动跳过 |

## 响应式

模态模式宽度自适应 `min(560px, 100vw - 24px)`，触屏下每行最小高度升至 40px。

## 代码

```tsx
import { CommandPalette } from "band-design";

<CommandPalette
  onSelect={(item) => runCommand(item.id)}
  items={[
    { id: "new-doc", label: "新建文档", group: "文档", shortcut: "⌘N" },
    { id: "settings", label: "项目设置", group: "导航", keywords: "config" },
  ]}
/>
```
