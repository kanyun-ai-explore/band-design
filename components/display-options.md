# 显示选项

收纳视图切换、排序方式与可见列开关的浮层面板，避免列表工具栏平铺过多控件。

## 何时用 / 何时不用

- 用：集合页、任务列表或产物库需要同时调整视图布局、排序规则与显示字段。
- 不用：只需要按属性过滤条目（用 [筛选菜单](./filter-menu.md)）；只有一个二选一视图切换（直接放 [分段控制](./seg.md)）。

## 看一看

<ReactStage demo="display-options" label="显示选项：视图、排序与字段开关浮层" />
<ReactStage demo="display-options" label="显示选项（390）" narrow />

- 触发按钮复用 `.btn sm`，浮层仅外围一圈 `--rule` 细边与 `--shadow-float`。
- 面板内部直接复用 `.seg`、`.select` 与 `.switch`，零内嵌白块卡片、零分隔线。

## 零件

| 零件 | 说明 |
|---|---|
| 触发按钮 | `.btn sm` 带设置图标与「显示选项」文案 |
| 浮层内容 | 按需展示视图分段、排序下拉、字段开关行与底部「恢复默认」按钮 |

## 行为

| 状态 | 行为 |
|---|---|
| 受控配置 | 视图、排序、字段开关均由调用方受控管理，立即可见结果 |
| 关闭浮层 | 按 `Esc`、点击外部或再次点击触发键收起 |

## 响应式

浮层最大宽度不超过视口宽减 24px，触屏下字段开关行最小高度升至 36px。

## 代码

```tsx
import { DisplayOptions } from "band-design";

<DisplayOptions
  views={[{ value: "list", label: "列表" }, { value: "grid", label: "网格" }]}
  view={view}
  onViewChange={setView}
  sortOptions={[{ value: "updated", label: "最近更新" }, { value: "name", label: "名称" }]}
  sortBy={sort}
  onSortChange={setSort}
  fields={fields}
  onToggleField={toggleField}
/>
```
