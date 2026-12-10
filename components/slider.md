# 滑块

连续区间数值调节控件，带顶部字段名、等宽当前值读数与可选边界刻度。

## 何时用 / 何时不用

- 用：模型温度、采样系数、缩放比例、权重等在明确区间内连续调节的参数。
- 不用：需要精确键入具体数字且步进范围较大（用 [数值步进框](./number-field.md)）；只有 2 到 4 个离散档位（用 [分段控制](./seg.md)）。

## 看一看

<ReactStage demo="sliders" label="滑块：带等宽读数、边界刻度与禁用态" />
<ReactStage demo="sliders" label="滑块（390）" narrow />

- 无外框，基于原生 `<input type="range">` 保留完整键盘（方向键、Home / End）与读屏语义。
- 已选轨道用 `--accent`，未选轨道用 `--fill-2`，右侧当前值等宽不跳动。

## 零件

| 零件 | 说明 |
|---|---|
| 头部行 | 左侧 `label` 与右侧 `formatValue` 等宽读数 |
| 轨道与滑柄 | `--accent` 已选段与 `--panel` 圆柄（带单圈细边与轻影） |
| 边界刻度 | `showBounds` 为真时在底部展示最小值与最大值 |

## 行为

| 状态 | 行为 |
|---|---|
| 拖动与键盘 | 拖动或按方向键实时触发 `onChange`，传入解析后的数值 |
| 禁用态 | 整体透明度降为 `0.42`，不可拖动 |

## 响应式

宽度默认填满父容器，触屏下热区高度升至 30px、圆柄升至 22px。

## 代码

```tsx
import { Slider } from "band-design";

<Slider
  label="采样温度"
  value={0.7}
  min={0}
  max={2}
  step={0.1}
  showBounds
  formatValue={(v) => v.toFixed(1)}
  onChange={setTemp}
/>
```
