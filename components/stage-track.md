# 阶段进度条

以乐谱小节隐喻呈现多阶段项目进度的 `StageTrack` 与配套状态文字 `StageWord`，直接消费服务端投影对象 `ProjectFlow`，清晰区分已完成、运行中、待本人处理、待他人处理、失败与未开始六种阶段状态。

<ReactStage demo="stage-tracks" label="StageTrack 与 StageWord：运行中、本人/他人卡点、截窗终态与失败态" />

## 构成

- `StageTrack`：渲染多格乐谱小节，支持两种尺寸——`size="md"`（默认，最多 `max=8` 格，展示阶段名与状态）与 `size="sm"`（紧凑，最多 `max=6` 格，仅画小节线与符号，适合嵌入 [项目卡](./file-card.md) 或 [事项卡](./item-card.md)）。
- 窗口裁剪：当总步数超出展示窗口时，前端自动标注 `+{offset + start}`；全部完成时末格绘制双终止竖线（`data-final`）。当 `stages` 为空时不渲染。
- `StageWord`：与 `StageTrack` 配套的当前阶段与状态词；传入 `statusOnly` 时仅显示状态词。默认标记 `aria-hidden="true"`，避免与 `StageTrack` 的完整 `aria-label` 重复朗读。

## 状态

| 小节状态 | 视觉与语义 |
|---|---|
| `done` | 绿色粗线，终态末格附双终止竖线（已通过） |
| `run` | 强调蓝进度播放头；非减弱动态时带柔和扫描动效（运行中） |
| `gate` | 琥珀色线与延长记号，明确提示需当前用户处理（待本人处理） |
| `wait` | 半透明等待色与记号，区分需协作者处理（待他人处理） |
| `bad` | 红色线与失败记号（失败） |
| `todo` | 浅灰细线（未开始） |

## 键盘

`StageTrack` 与 `StageWord` 为纯只读进度展示组件，不进入 Tab 焦点顺序。`StageTrack` 在根节点提供 `role="img"` 与完整中文 `aria-label`（包含完整步数、当前阶段与状态，以及窗口内其余阶段摘要），保证读屏一次听全进度。

## 何时用 / 何时不用

- 用：展示多阶段项目的整体进展、当前卡点归属（本人 vs 他人）或失败位置。
- 不用：单一长任务的百分比或连续加载条（用 [进度条](./progress.md)）；单回合内实时的执行细节与日志（用 [AgentRun](./agent-run.md) 或 [回合条](./turn-strip.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 直接传入服务端投影的 `ProjectFlow`，由组件统一截取窗口 | 在前端手工重算阶段状态或自行拼接读屏文案 |
| 卡片与紧凑列表中使用 `size="sm"` | 在窄卡片内硬塞 `md` 尺寸导致阶段名重叠截断 |
| 将 `StageWord` 与 `StageTrack` 配对使用，避免读屏重复念两遍 | 去掉 `StageTrack` 只单独放 `StageWord`（会缺少无障碍文本） |

## 代码

```tsx
import { StageTrack, StageWord, type StageTrackProps } from "band-design";

const flow: StageTrackProps["flow"] = {
  stages: [
    { label: "方案", state: "done" },
    { label: "制作", state: "gate" },
    { label: "发布", state: "todo" },
  ],
  step: 2,
  steps: 3,
  offset: 0,
  now: "approve",
};

<StageTrack flow={flow} size="md" />
<StageWord flow={flow} />
```
