# 等待小游戏

面向长回合等待场景的轻量解压组件族：`WaitGame`（内置捏泡泡、敲木鱼、扫雷三款小游戏）、兼容封装 `LazyWaitGame` 以及延迟触发入口 `WaitGameEntry`。组件严格置于回合状态读屏区域之外，不干扰正常任务播报，也不在挂载时主动发声或抢夺焦点。

<ReactStage demo="wait-games" label="WaitGame：捏泡泡、敲木鱼与扫雷（固定 3:2 舞台与一键静音）" />

## 构成

- `WaitGame`：顶部通过 [分段](./seg.md) 在三款小游戏之间切换并保留各自盘面；三款游戏共享固定 3:2 舞台与定高底栏，切换时零高度抖动。支持 `variant="paper"`（主区白纸，容器 ≥ 420px 自动切大棋盘，窄于 420px 切小棋盘）与 `variant="card"`（聊天卡片小张，固定窄规格）；可选顶部 `headline` 与右上 `actions`。
- 音效与偏好：采用 Web Audio 实时合成音效，仅在用户主动交互后创建音频上下文；提供一键静音开关并立即停止所有在播与待播音效，偏好与计数写入本地存储（存储受限时内存仍正常工作）。
- `LazyWaitGame`：与 `WaitGame` 同接口的兼容封装（接受可选 `fallback`），用于统一按需接入位。
- `WaitGameEntry`：聊天卡片内的克制入口。仅当回合 `startedAt` 经过满 `WAIT_GAME_AFTER_MS`（30 秒）且用户未关闭偏好时才露出提示行与「小游戏」按钮，从不自动展开；展开后自带收起按钮。

## 状态

| 状态 | 表现 |
|---|---|
| `variant="paper"` | 适合主区等待页，随容器宽度在 9×6 / 6×4 泡泡与 12×8 / 9×6 扫雷间自适应 |
| `variant="card"` | 适合对话流内嵌，保持固定紧凑网格 |
| `WaitGameEntry` 未满 30 秒 | 返回 `null`，不打扰短时等待 |
| 减少动态（`prefers-reduced-motion`） | 关闭压扁、涟漪、飘字与悬停缩放动效 |

## 键盘

| 键 | 作用 |
|---|---|
| Tab / Shift + Tab | 进入名为「小游戏」的区域，在游戏切换分段、音效开关、棋盘与重开按钮间移动 |
| ↑ ↓ ← →（扫雷） | 在雷区格子间移动焦点；棋盘宽窄自适应变化时自动保留有效焦点入口 |
| Enter / 空格 | 捏破泡泡、敲击木鱼或翻开当前扫雷格 |
| F（扫雷） | 快捷插旗或取消旗标（亦可通过插旗模式按钮操作） |

## 何时用 / 何时不用

- 用：Agent 执行耗时较长（超过 30 秒）且用户暂无其他交互可做时，作为可选、不抢焦点的轻松解压入口。
- 不用：几秒即可返回的短耗时加载（用 [骨架屏](./skeleton.md)）；需要用户立即介入决策或确认的阻塞状态（用 [事项卡](./item-card.md) 或 [弹窗](./dialog.md)）；展示任务本身进度与耗时（用 [AgentRun](./agent-run.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 将 `WaitGame` 放在回合状态 `<output>` 读屏区域之外 | 把小游戏嵌套进状态 `aria-live` 区域造成读屏噪声 |
| 聊天场景通过 `WaitGameEntry` 等待 30 秒后由用户手动点开 | 回合刚开始就自动弹出小游戏抢占焦点 |
| 尊重用户静音与关闭偏好 | 挂载组件时自动播放背景音或覆盖本地偏好 |

## 代码

```tsx
import { LazyWaitGame, WaitGame, WaitGameEntry } from "band-design";

// 主区白纸等待页
<WaitGame variant="paper" headline="正在制作第一版 · 第 2 步，共 4 步" />

// 聊天卡片中的 30 秒延迟入口（永不自动展开）
<WaitGameEntry startedAt={turn.startedAt} />

// 兼容按需位封装
<LazyWaitGame variant="paper" />
```
