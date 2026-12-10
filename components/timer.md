# 计时器

等宽不抖动（`tabular-nums`）的耗时与实时计时读数，支持 `02:17` 钟表格式与 `2 分 17 秒` 书面中文格式，运行中可选配原生电平条 `<Glyph kind="working" />`。

## 何时用 / 何时不用

- 用：回合条、工具调用、任务行或详情页展示已用时长或实时走秒。
- 不用：要展示整条带进度步骤与停止按钮的回合状态（用 [AgentRun](./agent-run.md)）；要展示某件事发生的相对时刻（如「38 分钟前」，用 `When`）。

## 看一看

<ReactStage demo="timers" label="计时器：钟表格式、中文时长格式与运行中电平条" />
<ReactStage demo="timers" label="计时器（390）" narrow />

- 既支持传入静态 `elapsedMs`（适合已完成记录与确定性渲染），也支持传入 `startedAt` + `running` 按秒递增。
- 纯函数 `formatTimerMs(ms, format)` 同入口导出，方便在其他面板直接复用格式化逻辑。

## 零件

| 零件 | 说明 |
|---|---|
| `<time>` 读数 | 等宽数字字体 + `tabular-nums`，数字变化时宽度稳定不跳动 |
| 电平条符号 | `running` 且 `showGlyph` 为真时在末尾渲染原生 `<Glyph kind="working" />` |

## 行为

| 状态 | 行为 |
|---|---|
| 静态读数 | 传 `elapsedMs` 时不启动定时器，直接渲染对应时长 |
| 实时走秒 | 传 `startedAt` 且 `running={true}` 时每秒更新一次读数，卸载时自动清理定时器 |

## 响应式

单行 `white-space: nowrap`，在窄屏元信息栏内保持整齐。

## 代码

```tsx
import { Timer } from "band-design";

<Timer elapsedMs={137_000} format="clock" />
<Timer elapsedMs={137_000} format="zh" running showGlyph ariaLabel="已耗时" />
```
