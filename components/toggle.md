# 按压开关按钮

带按下态（`aria-pressed`）的开关按钮与分组，用于工具栏即时状态切换。

## 何时用 / 何时不用

- 用：工具栏中切换自动换行、显示行号、置顶、格式加粗等即时开关状态，或支持多选/可取消单选的轻量开关组。
- 不用：表单设置页的布尔开关（用 [开关](./switch.md)）；一组里恰好必须选一个的互斥切换（用 [分段控制](./seg.md)）；一次性动作（用 [按钮](./button.md)）。

## 看一看

<ReactStage demo="toggles" label="按压开关按钮：单个开关与多选开关组" />
<ReactStage demo="toggles" label="按压开关按钮（390）" narrow />

- 遵循 [边界与圆角](../foundations/shape.md)：圆角走 `--control-r-sm`（6px）与 `--r`（8px），不做成 999px 胶囊。
- 悬停统一用中性 `--fill`；按下态默认 `--accent-soft` + `--accent-text`，也可选 `tone="neutral"` 中性浅灰底。

## 零件

| 零件 | 说明 |
|---|---|
| `Toggle` | 单个按压按钮，支持 `pressed` / `defaultPressed`、`size`、`tone` 与 `icon` |
| `ToggleGroup` | 多选（默认）或可取消单选的开关组 |

## 行为

| 状态 | 行为 |
|---|---|
| 受控与非受控 | 支持 `pressed` + `onPressedChange` 受控，或 `defaultPressed` 非受控 |
| 禁用态 | 禁用时保持 `0.42` 透明度且不响应点击 |

## 响应式

触屏设备下按钮最小高度自动提升至 36px，组内按钮在窄屏自然折行。

## 代码

```tsx
import { Toggle, ToggleGroup } from "band-design";

<Toggle defaultPressed>自动换行</Toggle>

<ToggleGroup
  ariaLabel="代码显示"
  defaultValue={["wrap"]}
  items={[
    { value: "wrap", label: "自动换行" },
    { value: "lines", label: "显示行号" },
  ]}
/>
```
