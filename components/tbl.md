# 表格

行列整齐的数据：同一类对象，每一列是一个属性。这一页只管版式，不带排序、筛选、分页这些行为。

<Specimen set="tbl" label="默认与紧凑的表格" />

## 构成

- 类名写在 `<table class="tbl">` 上（样式写成 `:where(table).tbl`，只认 table 元素：写在 `div` 上什么都不发生。`.tbl` 这条根规则的特异度是一个类，页面自己写一条 `.tbl` 就能覆盖；`th`、`td` 这类派生规则与页面写的 `.tbl th` 同特异度，页面要覆盖就写全，并放在组件样式之后）。外面包一层 `.tbl-wrap`：圆角、一圈描边，窄屏下横向滚动，而不是把页面撑宽。
- 表头 `th`：`--fs-meta`、`--muted`、底是 `--sunk`；行高 `--control-h-md`（32），左右内边距 `--space-4`。
- 行与行之间一条 `--rule` 细线；悬停整行淡淡高亮。
- 数字列的 `th` 与 `td` 都加 `.num`：右对齐、等宽数字，小数点上下对齐。
- `.dense` 行高缩到 `--control-h-sm`（28）、内边距缩到 `--space-3`、字号用 `--fs-dense`：放在侧栏或弹层里的小表。
- 需要说明的表写 `<caption>`，放在表头上方，字号 `--fs-meta`。

## 何时用 / 何时不用

- 要：同一类对象，每一列是一个属性；文字列左对齐，数字列右对齐。
- 要：窄屏让 `.tbl-wrap` 横向滚动，不要隐藏列。状态用带字的 [状态标签](./chip.md)。
- 不要：少于三列的内容。两列的键值对和一行行条目用 [列表行](./rows.md)。
- 不要：设置里的字段与保存。用 [表单](./form.md)，它管字段行、保存反馈和离开确认。
- 不要：一个个并排的内容块。要有各自标题与说明的，用 [卡片](./surface.md)。
- 不要：一格里塞几样东西，靠换行分隔；也不要指望它带排序、筛选、分页，这一页只管版式。

## 键盘与读屏

用真正的 `<table>`、`<thead>`、`<th scope="col">`，读屏才能报出「第几行第几列、列名是什么」。`.tbl-wrap` 可横向滚动时，给它加 `tabindex="0"` 与 `role="region"` 加 `aria-label`，键盘用户才能用方向键滚动。

## 代码

```html
<div class="tbl-wrap">
  <table class="tbl">
    <thead><tr><th scope="col">产物</th><th scope="col">状态</th><th scope="col" class="num">版本</th></tr></thead>
    <tbody>
      <tr><td>价格表</td><td><span class="chip s-approved">已通过</span></td><td class="num">v3</td></tr>
    </tbody>
  </table>
</div>
```
