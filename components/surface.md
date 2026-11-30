# 卡片

一块有边的内容面：把一件事的标题、说明和几个小字放在一起，在列表或网格里并排。卡片只管面和间距，里面怎么排自己决定。

<Specimen set="surface" label="卡片的三种样子" />

## 构成

- 圆角 `--r-lg`，内边距 `--space-4`（16），子元素之间 `--space-3`（12），底是 `--panel`，边是 `--shadow-card` 的一圈细边加极淡的影。
- `.flat` 只留描边、没有投影：卡片多、挤在一起，或者放在已经有投影的面板里时用。
- `.sunk` 用凹下去的底色，不画边：嵌在卡片里的次级块。
- `.tight` 内边距缩到 `--space-3`、间距缩到 `--space-2`：窄的侧栏、密的列表。
- 约定的几个内部件：`.surface-h` 头（标题一行，右侧放状态标签或操作）、`.surface-t` 标题、`.surface-p` 说明（`--muted`）、`.surface-f` 脚（小字）。都可以不用。

## 状态

- 平时的卡片不能点、不画悬停。整张卡片要点就写成 `<a>` 或 `<button>` 并加 `.interactive`：悬停时影加深，按下时微缩，键盘焦点出一圈焦点环。
- 不要在 `.interactive` 的卡片里再放链接或按钮：两层点击目标，读屏和键盘都会乱。卡片里要放操作，就别让整张卡片可点，把标题做成链接。

## 何时用 / 何时不用

- 要：一件事的标题、说明和几个小字放在一起，在列表或网格里并排；一张卡片说一件事，标题在最上。
- 要：整张可点时写成 `<a>` 或 `<button>` 并加 `.interactive`；嵌套用 `.sunk`。
- 不要：把整个页面区块都包成卡片。区块之间用留白，或用 [分隔线](./divider.md)。
- 不要：同类的一行行条目。成列的行用 [列表行](./rows.md)，行列整齐的数据用 [表格](./tbl.md)。
- 不要：要挡住页面、必须处理的事。用 [弹窗](./dialog.md)；贴着元素的一小块用 [弹层](./popover.md)。
- 不要：在 `.interactive` 的卡片里再放链接或按钮。卡片里要放操作，就别让整张卡片可点，把标题做成 [链接](./link.md)。

## 键盘与读屏

普通卡片不是控件，不进 Tab 顺序。`.interactive` 的 `<a>` / `<button>` 按它的原生行为：Tab 到达、回车触发，焦点环取 `--focus-ring`。卡片的可访问名称取自里面的文字，标题写在最前，读屏先念到。

## 代码

```html
<div class="surface">
  <div class="surface-h"><span>春季招生页</span><span class="chip s-approved">已交付</span></div>
  <p class="surface-p">3 个版本，最近一次改动在昨天</p>
  <div class="surface-f">王敏 · 2 条意见</div>
</div>

<a class="surface interactive" href="/workshops/spring">
  <p class="surface-t">打开工坊</p>
</a>
```
