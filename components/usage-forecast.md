# 用量预估条

在一根进度轨道上同时展示已用量、预计新增量与配额上限，超出限额时转为危险色提醒。

## 何时用 / 何时不用

- 用：上下文预算、月度调用额度、批量任务执行前预估消耗与剩余空间。
- 不用：只需展示单一当前进度（用 [进度条](./progress.md)）；多项类目横向排行对比（用 [条形排行](./bar-list.md)）。

## 看一看

<ReactStage demo="usage-forecasts" label="用量预估条：正常余量与超额预警" />
<ReactStage demo="usage-forecasts" label="用量预估条（390）" narrow />

- 默认无外框透明落入页面，也可选 `surface="sunk"` 浅底块。
- 常规状态用 `--accent`（已用）+ `--accent-soft`（预计），仅在 `used + projected > limit` 时转为 `--bad` / `--bad-soft`，不滥用琥珀色。

## 零件

| 零件 | 说明 |
|---|---|
| 头部行 | 左侧配额名称与右侧等宽 `已用+预计 / 限额` 读数 |
| 双段轨道 | `role="meter"`，实色段表示已用，浅色段表示预计新增 |
| 底部图例 | 简洁色块图例与右侧周期/重置说明 `note` |

## 行为

| 状态 | 行为 |
|---|---|
| 正常余量 | 蓝色双段条展示已用与预计占比 |
| 超出限额 | 总量超过 `limit` 时自动切至红色读数与红色进度条 |

## 响应式

头部与底部图例在窄屏下自动折行，轨道宽度自适应填满父容器。

## 代码

```tsx
import { UsageForecast } from "band-design";

<UsageForecast
  label="本月调用额度"
  used={620}
  projected={180}
  limit={1000}
  formatValue={(v) => `${v} 次`}
  note="距周期重置还有 6 天"
/>
```
