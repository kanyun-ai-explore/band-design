# 选项列表

常显在页面中的单选或多选选项列表，支持键盘上下键游走、字头检索与选中勾选标。

## 何时用 / 何时不用

- 用：配置面板、订阅设置或侧栏中选项数量适中且希望一直保持展开可见。
- 不用：需要收进下拉弹层或支持自由搜索过滤（用 [下拉选择](./select.md) 或 [可搜索选择](./combobox.md)）；存在多级父子目录（用 [结构树](./tree.md)）。

## 看一看

<ReactStage demo="listboxes" label="选项列表：多选与单选常显列表" />
<ReactStage demo="listboxes" label="选项列表（390）" narrow />

- 列表无障碍角色（`role="listbox"` / `role="option"`）、键盘导航与多选状态由 `@ui-sdk/react/listbox` 提供。
- 无外框、无行间分隔线；悬停中性 `--fill`，选中项使用 `--accent-soft` + `--accent-text` 配行尾勾选图标。

## 零件

| 零件 | 说明 |
|---|---|
| 选项行 | 左侧标签、可选右侧弱化 `meta` 与行尾选中勾选图标 |

## 行为

| 状态 | 行为 |
|---|---|
| 单选与多选 | 默认单选；设 `multiple` 支持勾选多项 |
| 键盘与禁用 | 上下键、Home / End 移动焦点，Enter / Space 切换选中；禁用项呈 `0.42` 透明度 |

## 响应式

窄屏下长选项标签自动单行省略，触屏下每行最小高度升至 38px。

## 代码

```tsx
import { Listbox } from "band-design";

<Listbox
  multiple
  ariaLabel="订阅事件"
  value={events}
  onChange={setEvents}
  options={[
    { value: "comment", label: "新增意见", meta: "实时" },
    { value: "approve", label: "批准通过" },
  ]}
/>
```
