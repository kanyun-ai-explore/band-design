# 离席汇总

成员隔几小时或次日回到项目，或后台多任务结束后切回对话时，插在上次停留处的一张紧凑汇总卡：自动按「待处理 → 失败 → 已完成」排序，每条可直达对应操作；点「收起」原地折成一行细分隔线，不打断原有对话流。组件是 `band-design` 的 `AwaySummary`。

## 何时用 / 何时不用

- 用：异步长阶段项目或后台多任务结束后，帮回来的成员用三秒扫完「哪些待处理、哪里失败了、完成了什么」。
- 不用：要集中筛选、展开步骤并逐条批复大量任务（用 [审批与任务收件箱](./approval-inbox.md)）；只要在页头下挂一条系统级通知（用 [通知条](./notice-stack.md)）；要看正在运行中的单回合状态（用 [AgentRun](./agent-run.md)）。

## 看一看

<ReactStage demo="away-summaries" label="离席汇总：自动优先级排序、点击跳转与折成单行分隔线" />
<ReactStage demo="away-summaries" label="离席汇总（390）" narrow />

- 作为对话流中的独立插卡，展开态只画最外层一圈细边框，内部行不画框、不加分隔线，靠间距与悬停底色区分；收起/展开按钮直接复用 `.btn sm ghost`。
- `sortAwayItems(items)` 保证无论数据以什么顺序到达，永远先列「待处理」，再列「失败」，最后列「已完成」，行尾复用 Band Design 原生 `<Glyph>`（延长记号 / 红标 / 实心勾）。
- 点「收起」后卡片收束为一行带左右细线的分隔条，需要回看时随时可以再点展开。

## 零件

| 零件 | 说明 |
|---|---|
| 头部 | 标题（默认「离开期间摘要」）、时间跨度说明（`since`）与右侧「收起」按钮 |
| 汇总行 | 一句话结论、来源与时刻（`sub`）、右侧引导词（`actionLabel`）与行尾原生 `<Glyph>`；传 `onSelect` 时整行可点击聚焦 |
| 折叠分隔线 | 收起后替代整卡的一行细线与「展开」按钮 |

## 行为

| 状态 | 行为 |
|---|---|
| 优先级排序 | 自动按 `needs → failed → done` 排序，同级保留原始顺序 |
| 点击直达 | 传入 `onSelect` 后每行渲染为原生 `<button>`，支持 Tab 聚焦与回车触发 |
| 折叠与展开 | 点击「收起」折成单行分隔线并回调 `onDismissChange(true)`；点击分隔线按钮可重新展开 |
| 空列表 | `items` 为空时不渲染任何内容 |

## 响应式

容器查询（`container: band-away / inline-size`）在宽度 ≤ 400px（含 390px 移动端）时把右侧引导词折到结论下方，长文本自然换行，零横向滚动。

## 代码

```tsx
import { AwaySummary, type AwaySummaryItem } from "band-design";

const items: AwaySummaryItem[] = [
  { id: "1", kind: "done", text: "生成了定价页 v4", sub: "Rondo · 08:40", actionLabel: "查看" },
  { id: "2", kind: "failed", text: "测试环境部署超时", sub: "Cloud · 09:05", actionLabel: "重试" },
  { id: "3", kind: "needs", text: "PR #482 等待合并批准", sub: "总控助手 · 09:20", actionLabel: "去确认" },
];

<AwaySummary
  items={items}
  since="过去 3 小时"
  onSelect={(item) => console.log("跳转到：", item.id)}
/>;
```
