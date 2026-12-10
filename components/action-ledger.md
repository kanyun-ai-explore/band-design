# 变更账本

把 Agent 在仓库、Worktree、云沙箱或外部系统里留下的写操作排成一份可审计账本：标明前后变化、依赖关系与是否可逆；点击「撤销」时原地高亮所有会连带回退的下游项以及无法自动撤回的外部操作，再经原地确认执行。组件是 `band-design` 的 `ActionLedger`。

## 何时用 / 何时不用

- 用：需要审阅 Agent 实际改动了哪些外部状态或分支、判断撤销某一步会牵连哪些后续操作，并诚实标出外部不可逆动作。
- 不用：只要查看文稿段落内的文字增删对比（用 [行内对比与变更摘要](./inline-diff.md)）；要按时间顺序读一轮执行里的思考与工具故事流（用 [活动流](./activity-log.md)）；需要集中审批尚未执行的高风险操作（用 [审批与任务收件箱](./approval-inbox.md)）。

## 看一看

<ReactStage demo="action-ledgers" label="变更账本：依赖级联预演、外部不可逆标示、原地撤销与重做" />
<ReactStage demo="action-ledgers" label="变更账本（390）" narrow />

- 纯函数 `computeUndoImpact(entries, targetId, undoneIds)` 从依赖图（`dependsOn`）推算全部可逆下游（`undoIds`）与不可逆阻塞项（`blockedIds`）。
- 不依赖鼠标悬停：点击「撤销」后在当前行下方展开原地确认条，同时以 `--accent-soft` 标出「将连带撤销」、以 `--warn-soft` 标出「外部不可逆」，桌面与触屏手机同样可靠。
- 账本自身无外框与内框，操作按钮直接复用 `.btn sm` / `.btn sm ghost` / `.btn sm primary`；已撤销条目改用 `--muted` 字色与删除线（不用 `opacity` 降对比度）；真正执行回滚由宿主在 `onUndo(ids)` / `onRedo(id)` 中完成。

## 零件

| 零件 | 说明 |
|---|---|
| 头部 | 标题、执行者名（`agent`）与总改动数 / 已撤销数统计 |
| 账本行 | 系统短标（`system` / `icon`）、动作名与目标对象、前后变化（`change`）、影响标（`将连带撤销` / `外部不可逆`）、时刻与操作按钮 |
| 原地确认条 | 点击「撤销」后展开的无嵌套确认行，写明本次将撤销几项及几项外部操作不会撤回，提供「取消 / 确认撤销」 |

## 行为

| 状态 | 行为 |
|---|---|
| 撤销预演与确认 | 点击「撤销」先展开原地确认条并高亮级联影响行，不立即触发 `onUndo`；点击「确认撤销」后一次性回传目标与全部可逆下游 id |
| 外部不可逆项 | `reversible={false}` 的条目不显示撤销按钮，改显示「不可撤销」，被前置撤销牵连时以琥珀底标「外部不可逆」 |
| 已撤销与重做 | 命中 `undoneIds` 的行切换为 `--muted` 字色并加删除线，支持通过 `onRedo` 重新应用 |
| 空态 | `entries` 为空时显示 `empty` 占位 |

## 响应式

容器查询（`container: band-ledger / inline-size`）在宽度 ≤ 440px 时把右侧时刻与撤销按钮折到正文下方，确认条按钮右对齐，零横向滚动。

## 代码

```tsx
import { ActionLedger, type LedgerEntry } from "band-design";

const entries: LedgerEntry[] = [
  { id: "post", action: "在 #发布通知 发了公告", system: "通知", at: "09:24", reversible: false, dependsOn: ["deploy"] },
  { id: "deploy", action: "部署预览环境", target: "pricing-v2", system: "Cloud", at: "09:23", dependsOn: ["merge"] },
  { id: "merge", action: "合并 PR #482", system: "Git", at: "09:20", change: ["pricing-v2", "main"] },
];

<ActionLedger
  entries={entries}
  agent="总控助手"
  undoneIds={[]}
  onUndo={(ids) => console.log("回滚：", ids)}
/>;
```
