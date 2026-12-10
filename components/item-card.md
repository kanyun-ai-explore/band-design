# 事项卡

面向首页「待处理」与项目页「下一步」的可展开待办卡片 `ItemCard`（含配套布局件 `ItemCardDetail`、`ItemCardList`、`ItemCardActions`），用于呈现需要当前用户就地处理的批准、回答、确认与上传任务，支持处理后收起为带「撤销」的已完成行并自动保持键盘焦点。

<ReactStage demo="item-cards" label="ItemCard：展开处理、回执清单、就地批准与撤销" />

## 构成

- 头部折叠按钮：支持可选产物缩略图 `thumb`、待办说明 `ask`、灰色身份或来源补充 `role`、项目信息行（`lead`、`project`、内嵌阶段进度 `flow`、`step`、`when`）、右侧琥珀色动作类型签（`approve` 批准 / `question` 回答 / `confirm` 确认 / `submit` 上传）与展开箭头。
- 展开详情区：`open` 为真时垫 `--fill` 背景展开全文；`ItemCardDetail` 支持可选 `preview`（宽栏左图右文，容器 ≤ 560px 或 `density="narrow"` 自动上下叠排并隐藏 `step`）；`ItemCardList` 展示改动或回执清单（`tone="ok"` 绿点）；`ItemCardActions` 左侧排布主次按钮、`trailing` 右对齐辅助跳转链接。
- 已处理态（`done`）：传入 `{ text, onUndo }` 后收为单行灰条，保留「撤销」按钮便于误操作回退。

## 状态

| 状态 | 表现 |
|---|---|
| 收起 | 紧凑行展示核心待办与琥珀动作签，点击整行展开 |
| 展开 | 垫浅底展开详情、清单与操作行，`aria-expanded="true"` |
| 已处理（`done`） | 收起为灰色回执行并显示「撤销」；若键盘焦点原本在卡内，自动移至「撤销」按钮 |
| 撤销恢复 | 取消 `done` 后恢复事项卡，并将键盘焦点交回卡片头部按钮，避免丢失到 `body` |
| 减少动态 | 关闭展开位移与箭头旋转动画，仅做柔和淡入 |

## 键盘

| 键 | 作用 |
|---|---|
| Tab / Shift + Tab | 依次聚焦卡片头部、展开区操作按钮、右侧链接或已处理态的「撤销」按钮 |
| Enter、空格 | 展开或收起当前事项卡，或激活聚焦的操作按钮 |

为避免重复正文，建议给 `ItemCard` 传入 `askId`，并在展开区主按钮上设置 `aria-describedby={askId}`。

## 何时用 / 何时不用

- 用：需要当前用户就地完成决策或交付动作（批准、回答、确认、上传）的待办列表。
- 不用：仅供浏览的静态项目或产物预览（用 [纸卡与项目卡](./file-card.md)）；不需逐条展开的系统级提示（用 [通知条](./notice-stack.md) 或 [Toast](./toast.md)）；高风险破坏性二次确认（用 [弹窗](./dialog.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 列表页默认一次只展开一张事项卡，保持视觉聚焦 | 页面初始化时同时展开所有事项卡 |
| 为展开区主按钮绑定 `aria-describedby={askId}` | 在展开区重复抄写一遍与标题相同的问句 |
| 在项目内使用时省略 `project` 字段避免信息冗余 | 在项目详情页的每张事项卡上反复写当前项目名 |

## 代码

```tsx
import { ItemCard, ItemCardActions, ItemCardDetail, ItemCardList } from "band-design";

<ItemCard
  kind="approve"
  ask="「制作」第 3 版待批准"
  askId="item-ask-3"
  role="以评审身份"
  project="春季招生页面"
  flow={itemFlow}
  when="12 分钟前"
  open={open}
  onToggle={toggle}
  done={approved ? { text: "已批准「制作」第 3 版", onUndo: undo } : undefined}
>
  <ItemCardDetail>
    <ItemCardList tone="ok" items={["已更新首屏标题层级", "已适配窄屏折行"]} />
    <ItemCardActions trailing={<a href="/projects/spring" className="link">进入项目</a>}>
      <button type="button" className="btn primary sm" aria-describedby="item-ask-3" onClick={approve}>
        批准
      </button>
    </ItemCardActions>
  </ItemCardDetail>
</ItemCard>
```
