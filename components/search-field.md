# 搜索框

带前置放大镜图标与可选快捷键提示帽的搜索输入框 `SearchField`，提供默认（`md`）与工具栏紧凑（`sm`）两档尺寸，供 [集合页](./collection-page.md)、设置弹窗导航、抽屉顶栏等列表过滤场景统一复用。

<ReactStage demo="search-fields" label="SearchField：默认档（带快捷键提示）与紧凑档（sm）" />

## 构成

- 外层容器：渲染 `<label class="band-search">`，点击图标或输入框任意区域均可聚焦内部 `<input type="search">`。
- 搜索图标：内置 Lucide `Search` 图标（装饰态，不干扰读屏名称）。
- 输入控件：接收标准 `input` 属性与 `ref`，`onChange(value, event)` 直接传回字符串值；通过 `label` 设置无障碍名称（`aria-label`）。
- 快捷键提示（`shortcut`）：右侧可选渲染 `<kbd class="band-search-key">` 并自动设置 `aria-keyshortcuts`。该属性仅用于视觉与读屏提示，不自动绑定全局键盘监听，全局快捷键由宿主按上下文注册。

## 状态

| 状态 | 表现 |
|---|---|
| 默认（`md`） | 用于设置导航顶栏、独立检索条等常规密度区域 |
| 紧凑（`sm`） | 用于 [集合页](./collection-page.md) 工具栏、抽屉固定顶栏等紧凑行 |
| 聚焦 | 外框高亮聚焦环，输入内容时按浏览器原生搜索框提供清除能力 |
| 禁用 | 降低透明度且不可输入 |

## 键盘

| 键 | 作用 |
|---|---|
| Tab | 聚焦到搜索框内输入文字 |
| Esc | 原生 `<input type="search">` 清空当前搜索词（宿主可在 `onKeyDown` 中扩展为失焦或退出搜索） |
| 快捷键（如 `/`） | 若传入 `shortcut="/"`，需由宿主在焦点不在其他输入控件时监听并调用输入框 `ref.current.focus()` |

## 何时用 / 何时不用

- 用：按关键词实时过滤当前列表、设置分区、目录树或抽屉选项的轻量级搜索框。
- 不用：需要从候选列表中明确选中单个结构化条目的下拉选择器（用 [可搜索选择](./combobox.md)）；普通表单字段输入（用 [输入框](./field.md)）；需要发送多行指令或附带文件的对话入口（用 [发送框](./composer.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 始终提供语义明确的 `label`（如「搜索项目」「搜索设置」） | 只写 `placeholder` 而漏掉 `label` 导致读屏缺失控件名 |
| 声明 `shortcut` 时同步在宿主实现对应的键盘聚焦监听 | 展示「/」快捷键提示帽却未绑定实际按键 |
| 工具栏与抽屉顶栏统一选用 `size="sm"` | 手写行内样式强行压缩高度 |

## 代码

```tsx
import { SearchField } from "band-design";
import { useRef, useState } from "react";

function FilterBar() {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <SearchField
      ref={inputRef}
      value={query}
      onChange={setQuery}
      label="搜索项目"
      placeholder="搜索项目"
      shortcut="/"
      size="sm"
    />
  );
}
```
