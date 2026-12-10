# 日历与日期选择器

`Calendar` 提供直接落页的月历网格，`DatePicker` 将日期输入框与顶层日历弹层组合，均返回标准 ISO 日期字符串（`YYYY-MM-DD`）。

## 何时用 / 何时不用

- 用：截止日期、排期筛选或表单里的具体日期录入。
- 不用：只需要相对时间展示（用 `When`）；只需展示耗时或走秒（用 [计时器](./timer.md)）。

## 看一看

<ReactStage demo="date-pickers" label="日历与日期选择器：输入框联动与直出月历" />
<ReactStage demo="date-pickers" label="日历与日期选择器（390）" narrow />

- 方向键跨日/跨月游走、最小最大日期限制、本地化解析与顶层浮层定位由 `@ui-sdk/react/calendar` 与 `@ui-sdk/react/date-picker` 提供。
- 输入框保持唯一一圈 `--rule` 细边，日历网格零多余边框，选中日使用 `--accent` 底色，今日用 `--accent-text` 加粗标识。

## 零件

| 零件 | 说明 |
|---|---|
| `Calendar` | 月份切换头（复用 `.btn sm ghost`）与 7 列等宽日期网格 |
| `DatePicker` | 日期输入框、日历触发键与顶层弹出的 `Calendar` 浮层 |

## 行为

| 状态 | 行为 |
|---|---|
| 键入与点选 | 支持在输入框直接键入日期并回车提交，或点开日历格点选 |
| 边界约束 | 传入 `min` / `max` 后超界日期呈 `0.42` 透明度且不可选 |

## 响应式

日历宽度固定为 268px 并自适应窄屏容器，触屏下输入框高度升至 36px。

## 代码

```tsx
import { Calendar, DatePicker } from "band-design";

<DatePicker value={dueDate} onChange={setDueDate} ariaLabel="截止日期" />
<Calendar value={dueDate} onChange={setDueDate} />
```
