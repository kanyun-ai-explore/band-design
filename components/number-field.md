# 数值步进框

精确数字输入与加减步进控件，支持最小/最大值约束、步长、后缀单位与方向键微调。

## 何时用 / 何时不用

- 用：并发数、重试次数、超时秒数、字号等需要输入或按步长微调精确数字的设置项。
- 不用：更关注在连续区间内大致拖动比例（用 [滑块](./slider.md)）；普通文本输入（用 [输入框](./field.md)）。

## 看一看

<ReactStage demo="number-fields" label="数值步进框：带单位步进与禁用态" />
<ReactStage demo="number-fields" label="数值步进框（390）" narrow />

- 外围保持唯一一圈输入框细边 `--rule`（`--r` 8px），内部加减按钮无多余内描边。
- 数值采用等宽数字字体与 `tabular-nums`，步进时宽度稳定不抖动。

## 零件

| 零件 | 说明 |
|---|---|
| 减/加按钮 | 到达 `min` / `max` 时自动禁用（`0.42` 透明度） |
| 数值输入框 | 基于 `@ui-sdk/react/number-input`，支持直接输入、长按步进与失焦自动钳位到合法范围 |
| 单位后缀 | 可选 `unit`（如 `次`、`秒`、`%`）弱化展示 |

## 行为

| 状态 | 行为 |
|---|---|
| 步进与钳位 | 点击加减或按 `ArrowUp` / `ArrowDown` 按 `step` 增减，自动限制在 `[min, max]` 内 |
| 异常输入回滚 | 输入非数字失焦后自动恢复为上次有效数值 |

## 响应式

触屏下整体高度升至 36px、加减热区宽 34px。

## 代码

```tsx
import { NumberField } from "band-design";

<NumberField
  value={3}
  min={1}
  max={10}
  step={1}
  unit="次"
  ariaLabel="最大重试次数"
  onChange={setRetries}
/>
```
