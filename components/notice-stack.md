# 通知条

置于页头下方的可折叠通知条 `NoticeStack`，用于聚合一条或多条需要用户关注的持续性待处理提示（如配额告警、凭证即将过期、同步异常），支持单条说明与就地操作按钮。

<ReactStage demo="notice-stacks" label="NoticeStack：折叠摘要、展开明细与就地处理" />

## 构成

- 顶栏按钮：使用 `--warn-soft` 浅琥珀底与 `--warn` 图标强调关注等级；展示摘要文案（`summary`，缺省为「有 N 条通知」）与展开/收起指示箭头。
- 展开列表：经平滑折叠容器展开，逐条渲染 `items`；每条包含正文 `text`、可选补充说明 `note` 以及可选右侧动作按钮 `action`。
- 零条目自动隐藏：当 `items` 为空数组时直接返回 `null`，不留多余空白或边框。

## 状态

| 状态 | 表现 |
|---|---|
| 收起 | 仅显示单行琥珀色摘要条，减少对主内容区的视觉压迫 |
| 展开 | 展示全部通知明细与对应操作按钮，`aria-expanded="true"` |
| 受控 / 非受控 | 传入 `open` 与 `onOpenChange` 时由外部接管展开状态；否则内部维护（默认展开与否由 `defaultOpen` 控制） |
| 清空 | 所有条目被处理移除后整条通知栏平滑消失 |

## 键盘

| 键 | 作用 |
|---|---|
| Tab / Shift + Tab | 聚焦摘要展开按钮；展开后依次进入各条目的操作按钮 |
| Enter、空格 | 在摘要按钮上切换展开或收起，并同步更新 `aria-expanded` 与 `aria-controls` |

## 何时用 / 何时不用

- 用：持续影响当前页面或工作区、需要用户知晓并按需处理的全局提醒（如配额临近上限、凭证即将到期）。
- 不用：瞬时的操作回执（用 [Toast](./toast.md)）；单次数据读取失败并需就地重试的报错（用 [出错提示](./error-note.md)）；必须立即中断当前流程做决断的高风险确认（用 [弹窗](./dialog.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 每条通知写明具体事实，并尽可能给出直接处理入口（`action`） | 只写「系统异常」而不告知影响与处理途径 |
| 通知条数超过一条时提供清晰的 `summary` 摘要 | 在页头下方堆叠多个互不关联的横幅 |
| 处理完成后从 `items` 移除对应项，让通知条自动收净 | 已解决的提醒长期残留占用首屏高度 |

## 代码

```tsx
import { NoticeStack, type NoticeItem } from "band-design";

const items: NoticeItem[] = [
  {
    id: "quota",
    text: "默认模型配置已接近本月额度上限。",
    note: "达到上限后新回合将暂停派发，请及时补充或切换备用配置。",
    action: { label: "前往配置", onClick: openModelSettings },
  },
];

<NoticeStack
  items={items}
  open={open}
  onOpenChange={setOpen}
  summary={`有 ${items.length} 条重要通知需要处理`}
/>
```
