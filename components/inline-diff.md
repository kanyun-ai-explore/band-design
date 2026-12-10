# 行内对比与变更摘要

面向交付物审校与版本复核的两件套：`InlineDiff` 在散文或字段段落内直接标出词句级删改（支持行内与分栏对照两种视图，以及逐条采纳/保留原文的宿主插槽），`ChangeSummary` 把一个版本里改了哪些文件、章节或关键指标压成扫一眼就能看懂的清单。

## 何时用 / 何时不用

- 用：审稿人需要看清两版文案、脚本、条款或配置具体改了哪几个词，或在查看器上方快速扫一遍本版涉及的文件与指标变化。
- 不用：要看整条回执的概括与意见状态流转（用 [意见卡与回执](./thread.md)）；需要查看执行过程中的逐步工具动作（用 [活动流](./activity-log.md)）；需要按完整表格排序和筛选大量记录（用 [表格](./tbl.md)）。

## 看一看

<ReactStage demo="inline-diffs" label="行内对比（行内 / 分栏切换与逐条审阅插槽）与变更摘要" />
<ReactStage demo="inline-diffs" label="行内对比与变更摘要（390）" narrow />

- `InlineDiff` 内置中英文混合分词的纯函数 `diffText(before, after)`：中文按字精准定位删改，英文和数字按整词对比，零外部依赖。
- 增删底色使用满足对比度的 `--ok-soft` / `--ok` 与 `--bad-soft` / `--bad`，删除文字同时保留删除线，不单靠颜色传达差异。
- 采纳、保留原文或撤销等写状态动作通过 `actions` / `renderActions` 插槽交给宿主或锁定插件；传入 `resolution: "accepted" | "rejected"` 后该条自动收束为定稿文本与状态标签。

## 零件

| 零件 | 说明 |
|---|---|
| `InlineDiff` 头部 | 标题、总改动数与剩余待确认数、右侧附加区（`headerEnd`，可放视图切换分段） |
| 改动条目 | 位置标签（`location`）、修改说明（`note`）、审阅态徽标、带 `<del>` / `<ins>` 的段落正文或左右「改前 / 改后」分栏、底部操作插槽 |
| `ChangeSummary` 头部 | 标题、版本跨度（如 `v3 → v4`）、总项数与可选总增删行数（`+N -M`，等宽对齐） |
| 摘要行 | 「增 / 改 / 删」色标、对象名与简述、右侧增删计数或「改前 → 改后」数值变化；传 `onSelect` 时整行可点击聚焦 |

## 行为

| 状态 | 行为 |
|---|---|
| 行内模式（`mode="inline"`） | 在同一段文字中以 `<del>`（删除线 + 浅红底）和 `<ins>`（浅绿底）标注变化 |
| 分栏模式（`mode="compare"`） | 左右分栏分别展示「改前」与「改后」，窄容器下自动上下堆叠 |
| 已采纳 / 已保留原文 | `resolution="accepted"` 只展示 `after` 并标「已采纳」；`resolution="rejected"` 恢复 `before` 并标「已保留原文」 |
| 变更摘要点击 | 传入 `onSelect` 后每行渲染为原生 `<button>`，支持键盘焦点与回车触发跳转 |
| 空态 | `changes` 为空时展示 `empty` 占位（默认「两个版本没有文字差异」） |

## 响应式

两个组件都通过容器查询适配窄栏与 390px 移动端：`InlineDiff` 在容器宽 ≤ 480px 时将分栏对照自动切为单列上下排；`ChangeSummary` 在容器宽 ≤ 420px 时把右侧数值变化折到对象名下方，零横向滚动。

## 代码

```tsx
import { ChangeSummary, InlineDiff, type ChangeSummaryItem, type DiffChange } from "band-design";

const summary: ChangeSummaryItem[] = [
  { id: "f1", name: "定价说明.md", kind: "modified", detail: "延长试用期并补充退款条款", added: 18, removed: 6 },
  { id: "m1", name: "免费试用天数", kind: "modified", before: "7 天", after: "14 天" },
];

const changes: DiffChange[] = [
  {
    id: "c1",
    location: "第 1 段 · 副标题",
    note: "按意见 #3 调整试用口径",
    before: "提供 7 天免费试用，随时取消。",
    after: "提供 14 天完整试用，到期前三天提醒。",
  },
];

<ChangeSummary items={summary} version="v3 → v4" />
<InlineDiff
  changes={changes}
  mode="inline"
  renderActions={(c) => (
    <>
      <button type="button" className="btn primary sm">采纳</button>
      <button type="button" className="btn ghost sm">保留原文</button>
    </>
  )}
/>;
```
