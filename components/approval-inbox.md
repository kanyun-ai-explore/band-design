# 审批与任务收件箱

汇聚后台并发运行的 Agent 任务、失败重试与等待你拍板的审批项：按「需要你 / 进行中 / 已完成」收束，支持列表与三列看板切换，点击任意项原地展开步骤与影响说明。组件是 `band-design` 的 `ApprovalInbox`。

## 何时用 / 何时不用

- 用：需要在一个入口里集中处理多个异步审批、高风险操作确认、合规复核或后台执行任务（如团队总控审批队列、反馈分诊与逐条过会）。
- 不用：只要在对话流里针对单个方案分岔做一次选项拍板（用 [决策卡](./decision-card.md)）；要看单次运行里各步骤与子执行者的时间故事流（用 [活动流](./activity-log.md)）；只需展示当前单条排队等待项（用 [队列](./queue.md)）。

## 看一看

<ReactStage demo="approval-inboxes" label="审批与任务收件箱：状态筛选、列表 / 看板切换、原地展开与宿主动作插槽" />
<ReactStage demo="approval-inboxes" label="审批与任务收件箱（390）" narrow />

- 遵循「最多一圈边框」：收件箱自身不画外框与嵌套内框，列表展开垫 `--sunk`，看板三列用 `--sunk` 承托无边框 `--panel` 卡片。
- `waiting`（琥珀点）与 `failed`（红点）自动归入「需要你」一栏，确保需要人介入的项永远浮在最前。
- 批准、驳回、重试等写操作全部经 `item.actions` / `renderActions` 插槽交给宿主或锁定插件，展示件本身不持有状态变更逻辑。

## 零件

| 零件 | 说明 |
|---|---|
| 头部 | 标题、待处理计数、状态筛选分段（列表模式）与列表 / 看板视角切换 |
| 状态点与标题行 | 语义色点（琥珀=等确认、红=失败、蓝呼吸=进行中、绿=已完成）、标题、风险标签（`high` / `medium`）与可选运行载体短标（`runtime`） |
| 摘要与元信息 | 两行截断说明、发起方（`source`）、轻量指标（`metrics`）与右侧时刻 |
| 原地展开区 | 影响预览（`preview`）、最近步骤清单（`steps`）与宿主操作插槽（`actions` / `renderActions`） |

## 行为

`groupInboxItems(items)` 纯函数同入口导出，负责把条目分到 `needs / running / done` 三桶。

| 状态 | 行为 |
|---|---|
| 状态筛选 | 列表模式下可按「全部 / 需要你 / 进行中 / 已完成」切换，计数实时等宽对齐 |
| 列表与看板切换 | 宽容器下可在列表与三列看板间切换；点击卡片原地展开或收起（`aria-expanded`） |
| 运行中动效 | `running` 状态圆点按 `--beat` 节拍呼吸；减少动态或全站暂停时静止 |
| 空态 | 列表或筛选结果为空时展示 `empty` 占位 |

## 响应式

容器查询（`container: band-inbox / inline-size`）在宽度 ≤ 620px 时自动将三列看板退化为单列堆叠并隐藏视图切换按钮；≤ 420px（含 390px 移动端）将时刻折到正文下方，零横向滚动。

## 代码

```tsx
import { ApprovalInbox, type ApprovalInboxItem } from "band-design";

const items: ApprovalInboxItem[] = [
  {
    id: "p1",
    title: "合并 PR #482 到 main",
    description: "定价页年付切换与币种格式修复，12/12 检查通过。",
    status: "waiting",
    source: "PM · 定价页",
    runtime: "Cloud · 4C8G",
    risk: "high",
    time: "2 分钟前",
    preview: "合并后将触发生产环境发布流水线。",
  },
];

<ApprovalInbox
  items={items}
  renderActions={(item) =>
    item.status === "waiting" ? (
      <>
        <button type="button" className="btn primary sm">批准</button>
        <button type="button" className="btn ghost sm">驳回</button>
      </>
    ) : null
  }
/>;
```
