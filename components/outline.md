# 目录大纲

文档与长页面的右侧章节导航，标出当前阅读位置并支持点击跳转。

## 何时用 / 何时不用

- 用：规范页、长说明书或报告查看器需要按标题层级浏览并高亮当前章节。
- 不用：平级标签切换且每页互斥展示（用 [标签页](./tabs.md)）；需要展开收起多层文件目录（用 [结构树](./tree.md)）。

## 看一看

<ReactStage demo="outlines" label="目录大纲：三级缩进与当前章节指示" />
<ReactStage demo="outlines" label="目录大纲（390）" narrow />

- 左侧仅保留一条极淡细轨 `--rule`，当前阅读章节以 2px `--accent` 竖线与墨色字标出。
- 条目支持传 `href` 渲染原生锚点链接，或省略 `href` 走 `onSelect` 按钮回调。

## 零件

| 零件 | 说明 |
|---|---|
| 标题 | 可选顶部弱化标题（如「本页目录」） |
| 章节列表 | 按 `level`（1 / 2 / 3）阶梯缩进，当前项带 `aria-current="location"` |

## 行为

| 状态 | 行为 |
|---|---|
| 当前位置 | `activeId` 命中的条目显示蓝色左侧指示线与加粗墨色文字 |
| 悬停与跳转 | 悬停底色为中性 `--fill`，点击触发 `onSelect` 或锚点滚动 |

## 响应式

条目超出宽度时自动单行省略，触屏下增加上下点击留白。

## 代码

```tsx
import { Outline } from "band-design";

<Outline
  title="本页目录"
  activeId="tokens"
  items={[
    { id: "overview", label: "概览", level: 1 },
    { id: "tokens", label: "设计令牌", level: 2 },
    { id: "examples", label: "交互示例", level: 2 },
  ]}
/>
```
