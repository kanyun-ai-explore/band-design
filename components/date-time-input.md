# 日期与时间分段输入框

按区域顺序逐段录入年/月/日与时/分的键盘友好输入框（`DateInput`、`TimeInput`、`DateTimeInput`），均返回标准 ISO 字符串。

## 何时用 / 何时不用

- 用：用户明确知道日期与时刻（如排期时间、定时任务触发点、会议开始时刻），需要纯键盘快速键入与上下键步进。
- 不用：需要打开月历网格直观挑选星期与日期（用 [日历与日期选择器](./date-picker.md)）。

## 看一看

<ReactStage demo="date-time-inputs" label="日期与时间分段输入框：组合录入、单独日期与时间" />
<ReactStage demo="date-time-inputs" label="日期与时间分段输入框（390）" narrow />

- 分段顺序、闰年日期钳位、上下键步进与整串粘贴解析由 `@ui-sdk/react/date-input` 与 `@ui-sdk/react/time-input` 提供。
- 外围保持唯一一圈 `--rule` 输入框细边，聚焦段使用 `--accent-soft` + `--accent-text`，数字采用 `tabular-nums`。

## 零件

| 零件 | 说明 |
|---|---|
| `DateInput` | 独立分段日期输入框，输出 `YYYY-MM-DD` 或 `null` |
| `TimeInput` | 独立分段时刻输入框，支持 12 / 24 小时制，输出 `HH:MM` 或 `null` |
| `DateTimeInput` | 同一输入框外圈内并排录入日期与时间，无多余内描边 |

## 行为

| 状态 | 行为 |
|---|---|
| 自动跳段 | 输满当前分段（或键入 `/`、`:`）自动跳到下一分段；上下键步进数值 |
| 禁用态 | 整体透明度降为 `0.42` 且禁止聚焦修改 |

## 响应式

触屏下整体高度自动提升至 36px，等宽数字不折行抖动。

## 代码

```tsx
import { DateTimeInput } from "band-design";

<DateTimeInput
  date={date}
  onDateChange={setDate}
  time={time}
  onTimeChange={setTime}
  ariaLabel="定时发布时间"
/>
```
