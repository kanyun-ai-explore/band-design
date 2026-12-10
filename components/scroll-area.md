# 滚动区

保留浏览器原生滚轮、触控与页内查找体验，并叠以静默轻量的 Band Design 自绘细滚动条。

## 何时用 / 何时不用

- 用：侧栏目录、长日志片段、代码预览或定高浮层内需要视觉克制的局部滚动区域。
- 不用：整页主内容滚动（直接交给浏览器文档流滚动即可）；需要拖拽分割多个面板（用 [可拖拽分栏](./resizable.md)）。

## 看一看

<ReactStage demo="scroll-areas" label="滚动区：定高容器与悬停淡入细滚动条" />
<ReactStage demo="scroll-areas" label="滚动区（390）" narrow />

- 滚动条位置同步、拖拽与边缘检测由 `@ui-sdk/react/scroll-area` 提供。
- 无外框，细滚动条使用中性 `--fill-2`，平时静默隐藏，悬停或滚动时以 `--sixteenth` 淡入。

## 零件

| 零件 | 说明 |
|---|---|
| 视口 | 真实滚动容器，传 `ariaLabel` 时自动标记 `role="region"` |
| 滚动条 | 按 `axis`（`vertical` / `horizontal` / `both`）按需挂载 |

## 行为

| 状态 | 行为 |
|---|---|
| 原生滚动 | 滚轮、触控板、键盘方向键与浏览器页内查找均原生生效 |
| 减少动态 | 遵循 `prefers-reduced-motion: reduce`，关闭淡入过渡 |

## 响应式

容器宽度跟随父级自适应，不占用额外滚动条占位宽度，窄屏下零抖动。

## 代码

```tsx
import { ScrollArea } from "band-design";

<ScrollArea maxHeight="180px" ariaLabel="变更日志">
  {items.map((item) => <div key={item.id}>{item.text}</div>)}
</ScrollArea>
```
