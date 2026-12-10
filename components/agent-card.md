# Agent 卡片

展示团队中单个 Agent 的头像、名称、分工、当前任务摘要与运行状态，行尾复用 Band Design 原生状态符号 `<Glyph>`，操作交由宿主插槽。

## 何时用 / 何时不用

- 用：多 Agent 协作面板、工坊成员清单或并行执行概览里展示各个 Agent 的职责与实时状态。
- 不用：要在对话末尾贴单回合实时进度条（用 [AgentRun](./agent-run.md)）；要看单回合多步竖向明细（用 [回合轨迹](./agent-trace.md)）；要展示普通事项任务（用 [事项卡](./item-card.md)）。

## 看一看

<ReactStage demo="agent-cards" label="Agent 卡片：运行中、待处理、排队中与独立卡片表面" />
<ReactStage demo="agent-cards" label="Agent 卡片（390）" narrow />

- 默认 `surface="sunk"` 落在白纸内无外框；作为可独立移动卡片时传 `surface="card"`（仅最外层一圈 `--rule` 细边）。
- 行尾统一复用 `<Glyph>`（运行中用电平条、待处理用延长记号、排队中用点线圈、已完成用实心勾、失败用红标）；`needs` 琥珀态仅限宿主级使用。

## 零件

| 零件 | 说明 |
|---|---|
| 身份头 | 原生 `<Avatar agent />`（可由 `avatar` 覆盖）、名称、分工说明与行尾状态词 + `<Glyph>` |
| 任务摘要 | 当前正在处理或刚交付的一句话说明 |
| 底部栏 | 可选等宽 `meta`（耗时 / 模型 / 运行环境）与右侧 `actions` 操作插槽 |

## 行为

| 状态 | 行为 |
|---|---|
| 六种状态 | 支持 `idle`、`working`、`needs`、`queued`、`done`、`failed`，对应正式书面语状态词与原生符号 |
| 操作插槽 | 停止、重试、查看轨迹等写操作或跳转经 `actions` 由宿主注入 |

## 响应式

容器查询（`container: band-acard / inline-size`）在 ≤ 340px 窄栏中把状态行与底部动作自动折到下一行，零横向滚动。

## 代码

```tsx
import { AgentCard } from "band-design";

<AgentCard
  id="rondo"
  name="Rondo"
  role="主笔"
  status="working"
  task="正在整理第 2 节发布说明并核对引用来源"
  meta="2 分 10 秒"
  actions={<button type="button" className="btn sm ghost">查看轨迹</button>}
/>
```
