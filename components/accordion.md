# 手风琴

无边框、无分隔线的分节折叠组，支持单项互斥展开或多项同时展开，展开与收起复用 `Reveal` 过渡容器。

## 何时用 / 何时不用

- 用：长说明、参数说明分组或常见问题需要按章节收起，减少首屏信息密度。
- 不用：只需要单个区域的展开收起原语（用 [展开过渡容器](./reveal.md)）；需要平级切换且每次只展示一页内容（用 [标签页](./tabs.md)）。

## 看一看

<ReactStage demo="accordions" label="手风琴：单项互斥展开、多项展开与禁用项" />
<ReactStage demo="accordions" label="手风琴（390）" narrow />

- 遵循 [边界与圆角](../foundations/shape.md)：不画外框，也不在行与行之间画分隔线，靠间距与悬停 `--fill` 分开。
- 折叠正文复用 `Reveal`，收起时内部节点自动 `inert`，不拦截键盘 Tab 顺序。

## 零件

| 零件 | 说明 |
|---|---|
| 标题触发行 | 旋转箭头、标题与可选右侧灰字附注（`meta`），禁用态遵循 `.42` 透明度 |
| 折叠内容区 | 缩进对齐标题文字，随 `Reveal` 平滑展开与收起 |

## 行为

| 状态 | 行为 |
|---|---|
| 单项互斥（默认） | 展开新项时自动收起已展开项；设 `multiple` 允许同时展开多项 |
| 受控与非受控 | 支持 `defaultOpenIds` 非受控初始展开，或 `openIds` + `onOpenIdsChange` 完全受控 |

## 响应式

长标题与正文自动折行，触屏下每行触发器最小高度升至 40px。

## 代码

```tsx
import { Accordion } from "band-design";

<Accordion
  defaultOpenIds={["scope"]}
  items={[
    { id: "scope", title: "适用范围", meta: "3 条", content: "适用于所有公开工坊与内置面板。" },
    { id: "motion", title: "动效节拍", content: "统一采用 125ms / 250ms / 500ms / 2s 四档节拍。" },
  ]}
/>
```
