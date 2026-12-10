# 决策卡

当 Agent 遇到方案分岔、参数拍板或需要人确认的高风险动作时，用一张带编号选项的结构化卡片替代大段文字提问：点一下或按数字键 `1–9` 即可拍板，可选附带一行「自己写一句」自定义补充，确认后收束成一行紧凑摘要留在流内。组件是 `band-design` 的 `DecisionCard`。

## 何时用 / 何时不用

- 用：Agent 需要成员在 2–6 个明确方向或执行策略里拍板，或需要人对某个具体动作做出一次有记录的确认。
- 不用：要打断整页操作、做破坏性二次确认（用 [弹窗](./dialog.md)）；成员要自由撰写长篇修改意见（用 [发送框](./composer.md)）；只是普通的表单字段收集多项设置（用 [表单](./form.md)）。

## 看一看

<ReactStage demo="decision-cards" label="决策卡：方案分岔单选 + 自填一句、多选确认、落定收束态" />
<ReactStage demo="decision-cards" label="决策卡（390）" narrow />

- 每个选项左侧有等宽数字键标（`1`、`2`、`3`…），焦点落在卡片内时可直接按数字键切换，焦点进入自定义输入框时不抢键，且经 `withImeGuard` 保护中文输入法选词。
- `tone="warn"` 会用琥珀色标出边框与徽标，**仅由宿主或锁定审批层用于「需要人拍板才能继续」的节点**；普通工坊插件请使用默认色调。
- 决定完成后传入 `resolved`，整张卡片收束成一行并在行尾展示原生 `<Glyph kind="done" />`，保留决策记录而不占据对话空间；主确认按钮直接复用 `.btn primary`。

## 零件

| 零件 | 说明 |
|---|---|
| 头部 | 问题标题（`title`）、可选状态徽标（`badge`）与背景说明（`description`） |
| 编号选项组 | 单选（`radiogroup` / `radio`）或多选（`group` / `checkbox`）；每项含键号、标题、可选「推荐」标、说明与右侧短注（`meta`） |
| 自定义输入行 | 开启 `allowCustom` 后显示单行输入框，支持按 Enter 提交（未选预设项也能仅凭自填内容提交） |
| 底部动作条 | 左侧快捷键提示（窄屏自动隐藏）、右侧次级插槽（`secondaryAction`，放「稍后再说」「查看详情」）与 `.btn primary` 主确认按钮 |
| 落定收束行 | 传入 `resolved` 后替换卡片正文：原问题 + 最终决定 + 确认人与时间 + 可选 `resolvedAction` 插槽 + 行尾 `<Glyph kind="done" />` |

## 行为

| 状态 | 行为 |
|---|---|
| 单选（默认） | 点击或按 `1–9` 选中一项；再次点击可取消；未选中且自填为空时确认按钮禁用 |
| 多选（`multiple`） | 可同时勾选多项，提交时在 `selectedIds` 中一并返回 |
| 自填补充（`allowCustom`） | 仅输入自填文字即可解锁确认；焦点在输入框内时数字键照常输入、不触发选项切换，中文输入法组合态按 Enter 不误提交 |
| 已落定（`resolved`） | 收束为单行摘要，不再渲染选项列表与提交按钮 |
| 禁用（`disabled`） | 选项、自填框与提交按钮全部禁用（用于提交中或无权操作态） |

## 响应式

容器查询（`container: band-dcard / inline-size`）在 ≤ 420px 时收紧内边距、把选项右侧短注折到说明下方并隐藏键盘提示；触屏下（`pointer: coarse`）选项行高 ≥ 40px、自定义输入框字号升至 16px，避免移动端浏览器自动缩放。

## 代码

```tsx
import { DecisionCard, type DecisionOption } from "band-design";

const options: DecisionOption[] = [
  { id: "annual", label: "保留年付切换", description: "默认展示年付优惠价，改动最小", recommended: true, meta: "约 5 分钟" },
  { id: "split", label: "拆成独立价格页", description: "月付和年付分两页呈现，信息更展开" },
];

<DecisionCard
  title="定价页采用哪种结构？"
  badge="方案分岔"
  description="两版布局都能兼容移动端，选定后我会直接按对应方案改稿。"
  options={options}
  allowCustom
  secondaryAction={<button type="button" className="btn ghost sm">稍后再说</button>}
  onSubmit={(val) => console.log(val)}
/>;
```
