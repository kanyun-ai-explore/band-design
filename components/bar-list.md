# 对比条图

以无边框横向条形直观对比一组类目的数值大小（如工坊活跃度、模型调用占比或阶段耗时分布），条宽按比例铺在行底，数值等宽右对齐。

## 何时用 / 何时不用

- 用：展示 3–10 个类目的排名或占比对比，需要一眼看出量级差距同时保留清晰文字标签。
- 不用：只要展示 2–4 个独立核心数字（用 [指标块](./stat-tile.md)）；要展示单一配额的消耗进度（用 [用量条](./usage.md)）。

## 看一看

<ReactStage demo="bar-lists" label="对比条图：按数值排序、浅底占比条与可点击行" />
<ReactStage demo="bar-lists" label="对比条图（390）" narrow />

- 无外框、无行间分隔线；普通行占比条用 `--fill`，需要突出 Agent 或当前焦点类目时设为 `tone="accent"`（`--accent-soft`）；悬停统一用中性 `--fill-2`。
- 传 `onSelect` 或 `href` 时整行可点击并自动获得焦点环。

## 零件

| 零件 | 说明 |
|---|---|
| 占比条 | 按 `value / max` 铺在行底的浅色条，宽度变化遵循 `--eighth` 节拍 |
| 标签与附注 | 左侧类目名与可选灰字附注，超长单行省略 |
| 等宽数值 | 右侧 `displayValue` 或原始数值，使用 `tabular-nums` 对齐 |

## 行为

| 状态 | 行为 |
|---|---|
| 自动排序 | `sort={true}` 按 `value` 降序排列；默认保持传入顺序 |
| 自定义基准 | 传 `max` 可固定 100% 基准（如多组对比条图统一刻度） |
| 减少动态 | 开启减少动态时取消条宽过渡动画 |

## 响应式

类目名称在窄屏下自动单行省略，数值保持 `white-space: nowrap` 不折行，零横向滚动。

## 代码

```tsx
import { BarList } from "band-design";

<BarList
  sort
  items={[
    { id: "review", label: "代码审校", value: 48, displayValue: "48 次", tone: "accent" },
    { id: "doc", label: "文档写作", value: 31, displayValue: "31 次" },
    { id: "data", label: "数据分析", value: 19, displayValue: "19 次" },
  ]}
/>
```
