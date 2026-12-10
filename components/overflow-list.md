# 溢出折叠列表

在有限行内空间展示前 N 项（标签、成员、引用等），超出上限的条目自动收进 `+N` 浮层按钮。

## 何时用 / 何时不用

- 用：卡片头部、表格行或属性栏中标签或引用数量不固定，需要限制首行高度且保留完整查看入口。
- 不用：所有条目都必须平铺展开并供筛选（用 [标签与胶囊](./chip.md) 或 [筛选菜单](./filter-menu.md)）。

## 看一看

<ReactStage demo="overflow-lists" label="溢出折叠列表：超出上限收进 +N 浮层" />
<ReactStage demo="overflow-lists" label="溢出折叠列表（390）" narrow />

- `+N` 按钮使用 `--r-sm`（6px）小圆角与中性 `--fill` 浅底，不做成 999px 胶囊按钮。
- 展开的浮层仅外围一圈极淡描边 `--rule` 与 `--shadow-float`，按 `Esc` 或点击外部自动收起。

## 零件

| 零件 | 说明 |
|---|---|
| 可见条目 | 按 `renderItem` 原样渲染前 `maxVisible` 项 |
| `+N` 触发键与浮层 | 剩余条目数量大于 0 时出现，展开后以单层浮泡承载剩余条目 |

## 行为

| 状态 | 行为 |
|---|---|
| 展开收起 | 点击 `+N` 切换浮层，`aria-expanded` 同步更新 |
| 键盘与外部点击 | 按 `Esc` 或点击组件外部自动收起浮层 |

## 响应式

窄屏下可见条目自然折行，浮层宽度限制在 320px 内不溢出视口。

## 代码

```tsx
import { OverflowList } from "band-design";

<OverflowList
  items={["设计规范", "代码审校", "数据看板", "深色模式", "多端适配"]}
  maxVisible={3}
  getKey={(t) => t}
  renderItem={(t) => <span className="chip">{t}</span>}
/>
```
