# 分隔线

一条细线，把相邻的两块内容分开。它是辅助，能用留白分开就不画线。

<Specimen set="divider" label="分隔线的几种样子" />

## 构成

- 横线 `.divider`：1px，`--rule` 色，上下各 `--space-3`（12）的外距；写成 `<hr>`，自带分隔线的语义。
- `.strong` 换成 `--rule-strong`：深色背景或两块内容差别很大时用。
- `.label` 中间夹一句字（「或者」），两边的线自动撑开，字号 `--fs-meta`、`--muted`。写在 `<div role="separator">` 里。
- `.v` 竖线，行内，高度跟着字号走，用在一行里并排的几项之间（「版本 3 | 已交付」），带 `role="separator"` 与 `aria-orientation="vertical"`。

## 何时用 / 何时不用

- 要：只在两块内容性质不同时画；能用留白分开就不画线，用 `--rule` 这一档，淡淡的就够。
- 要：竖线只分隔行内并排的几项（「版本 3 | 已交付」）。
- 不要：给每一行下面都画一条。成列的行用 [列表行](./rows.md) 自带的行间距；要把一件事圈成一块，用 [卡片](./surface.md)。
- 不要：在菜单里自己画线。[菜单](./menu.md) 的分隔项自带语义，危险项前面隔一条就用它。
- 不要：用竖线撑出表格的列。行列整齐的数据用 [表格](./tbl.md)。
- 不要：用空 `<div>` 加背景色冒充。纯装饰的分隔也保留语义标签。

## 键盘与读屏

分隔线不进 Tab 顺序。`<hr>` 读屏会念成「分隔符」；只为装饰、不想被念时，写在容器上 `aria-hidden="true"`，别用来表达结构。

## 代码

```html
<hr class="divider" />
<div class="divider label" role="separator">或者</div>
<span>版本 3<span class="divider v" role="separator" aria-orientation="vertical"></span>已交付</span>
```
