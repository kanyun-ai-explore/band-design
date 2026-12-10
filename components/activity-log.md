# 活动流

把一次 Agent 运行的动作按时间写成一条可读的故事流：谁在哪个阶段读了什么、改了什么、出了什么结果，多执行者并行时在左侧细轨平滑分叉并在合入时弯回主线。组件是 `band-design` 的 `ActivityLog`，同时适用于 Band 的单回合过程叙事与多 Worker 编排。

## 何时用 / 何时不用

- 用：需要让人快速读懂一轮执行里 Agent 做了哪些关键动作、碰了哪些文件或外部系统、并行子任务如何分叉与汇合，或在流内挂入需要人拍板的节点。
- 不用：只要在对话末尾贴一条随回合结束即消失的临时状态（用 [AgentRun](./agent-run.md)）；只需按现有回合步骤和纯文本流水展示单回合轨迹（用 [回合轨迹](./agent-trace.md)）；只列等待处理的排队项（用 [队列](./queue.md)）。

## 看一看

<ReactStage demo="activity-logs" label="活动流：多执行者分叉与合入、行内确认插槽、单 Agent 叙事" />
<ReactStage demo="activity-logs" label="活动流（390）" narrow />

- 左侧轨道根据 `thread` 与 `merges` 自动计算分叉和合入曲线，不需要调用方手算坐标；阶段标题（`group`）对齐正文列，不打断轨道连续性。
- 每个 Agent 用基于 `id` 生成的 3×3 对称像素标加非状态色（`--av1`…`--av5`），不与状态色（蓝/琥珀/绿/红）混用。
- 组件本身不执行任何写操作：遇到 `kind: "ask"` 需要批准或确认时，由宿主或锁定插件通过 `entry.actions` / `renderActions` 插槽注入按钮；确认后传入 `answer` 自动收束成一行回执。

## 零件

| 零件 | 说明 |
|---|---|
| 头部 | 标题（默认「执行记录」）、任务副标题（`task`）与右侧状态（存在 `running` 条目时显示「运行中」与原生电平条 `<Glyph kind="working" />`，否则显示条数） |
| 分叉轨道 | 左侧 SVG 细轨：主轨与并行子轨之间自动画平滑 S 弯分叉与合入线，读屏跳过（`aria-hidden`） |
| 语义节点 | 蓝点（运行中按 `--beat` 呼吸、已完成低饱和）、琥珀点（`ask` 待确认）、红点（失败）、绿点（完成） |
| 叙事行 | 3×3 Agent 像素标 + 名字 + 自然语言动词 + 行内实体 `chip`（文件/外部工具/PR，可点可链）+ 等宽 `after` 补充 + 结果 `badge` + 可选 `runtime` 运行载体短标 |
| 引用与操作插槽 | 行内 `quote` 引用卡；`actions` / `renderActions` 插槽由宿主或锁定插件渲染，落定后由 `answer` 接替 |

## 行为

`ActivityLog` 是纯 props 展示件，视图模型 `layoutActivityLog` 同入口导出，纯函数可直接单测拓扑关系。

| 状态 | 行为 |
|---|---|
| 单主线追加 | 所有条目留在主轨（列 0），同 `group` 只在首次出现时画阶段标题 |
| 子执行者分叉与合入 | 带新 `thread` 的条目从上一条主轨节点弯出独立子轨；主轨条目带 `merges` 时把对应子轨弯回主轨并回收轨道列号 |
| 运行中 | 任一条目 `status="running"` 时头部切换为「运行中」并展示电平条 `<Glyph kind="working" />`，对应行垫浅底、节点按 `--beat` 节拍呼吸；减少动态或全站暂停时静止在完整末帧 |
| 需要确认与落定 | `kind="ask"` 未给 `answer` 时节点与引用框呈琥珀态并渲染宿主插槽；传入 `answer` 后隐藏操作插槽，只留回执文字 |
| 空态 | `entries` 为空时渲染 `empty` 占位（默认「暂无执行记录」） |

### 读屏与键盘

- 外层是 `<section aria-label>` 语义区域，头部「运行中 / N 条记录」带 `aria-live="polite"`。
- 每条记录前缀用 `sr-only` 念出中文事件类型（「读取：」「修改：」「需要确认：」「失败：」等），SVG 轨道和像素标均 `aria-hidden`。
- 带 `href` 或 `onClick` 的实体 `chip` 为原生 `<a>` / `<button>`，支持 Tab 聚焦与标准 `--focus-ring` 焦点环。

## 响应式

组件自带容器查询（`container: band-alog / inline-size`）：容器宽度 ≤ 420px（如窄侧栏或 390px 移动端）时，右侧时刻自动折到正文下方，实体 chip 与引用卡自然折行，零横向滚动。

## 代码

```tsx
import { ActivityLog, type ActivityAgent, type ActivityEntry } from "band-design";

const agents: ActivityAgent[] = [
  { id: "pm", name: "总控助手", runtime: "Local" },
  { id: "checkout", name: "支付执行者", runtime: "Cloud · 4C8G" },
];

const entries: ActivityEntry[] = [
  { id: "1", group: "计划", kind: "read", agent: "pm", action: "读取了需求文档", chip: { label: "定价页需求.md" }, at: "09:12" },
  { id: "2", group: "构建", kind: "edit", agent: "checkout", thread: "checkout", action: "更新了套餐逻辑", chip: { label: "checkout.ts" }, after: "+62 -8", at: "09:15" },
  { id: "3", group: "验证", kind: "tool", agent: "pm", merges: ["checkout"], action: "合并改动到", chip: { label: "PR #482", href: "#pr-482" }, at: "09:18" },
  { id: "4", group: "交付", kind: "ask", agent: "pm", action: "准备发布新版", quote: "12 项回归检查全部通过，是否现在发布？", at: "09:20" },
];

<ActivityLog
  entries={entries}
  agents={agents}
  task="上线定价页"
  renderActions={(entry) =>
    entry.kind === "ask" ? (
      <>
        <button type="button" className="btn primary sm">批准发布</button>
        <button type="button" className="btn ghost sm">暂不发布</button>
      </>
    ) : null
  }
/>;
```
