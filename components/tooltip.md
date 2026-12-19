# 提示

给一个控件起名，或补一句一眼能读完的说明：悬停一会儿或键盘走到它，在旁边出现一小条字。组件是 `band-design` 的 `Tooltip`，包在触发器外面，不多包一层元素。

<ReactStage demo="tooltips" label="提示：图标按钮、带字的按钮、带快捷键、同一个按钮上还有菜单" />

## 何时用 / 何时不用

- 要：没有字的图标按钮，提示文字就是它的名字（读屏也读它）；带字的按钮想补半句说明（「按住 Shift 可多选」）；有快捷键的动作，用 `shortcut` 把键写在文字右边。
- 要：同一个按钮既要提示又要弹菜单，把 Tooltip 套进 [菜单](./menu.md) 的 `trigger` 里，见下面「代码」。
- 不要：放链接、按钮、输入框。提示本身拿不到焦点，鼠标移过去它就收了；要放能点的内容用 [弹层](./popover.md)。
- 不要：写一整段话。提示是几个字；要读的说明写在页面上，错误和结果用 [Toast](./toast.md) 或表单里的保存反馈。
- 不要：只在悬停时才告诉用户重要的事。触屏没有悬停，提示不出现；关键信息必须在页面上有别的地方看得到。
- 不要：拿它代替按钮上的字。意思不明显的动作用带字的按钮（见 [按钮](./button.md)）。
- `shortcut` 只是显示的字，不绑定按键；按键仍在你自己的处理函数里写。

## 状态

提示只有出现与不出现，也可由外层通过 `open` / `onOpenChange` 受控，或传 `disabled` 暂时压住显示（触发器仍留在原地，不拆包裹、不丢焦点与 ref）：

| 状态 | 画什么 |
|---|---|
| 关着 | 提示留在文档里但是隐藏的，读屏跳过它，也点不到 |
| 悬停 | 指针停在触发器上 600 毫秒后出现；移开就收。太早不出现，免得鼠标划过就闪 |
| 键盘焦点 | Tab 走到触发器立刻出现，不等延时 |
| 接着上一条 | 在一排按钮上移动时，后一条直接出现，不再重放进场动画 |
| 触屏 | 轻点只触发按钮本身，提示不出现 |
| 点击触发器 | 提示收起，不盖住点击带来的变化 |
| 暂停（`disabled`） | 提示收起且悬停/聚焦不再出现（如按钮对应的弹层已打开）；触发器照常工作，读屏名与描述保留 |

位置：缺省在触发器上方（`side="top"`），可选 `bottom`、`left`、`right`；放不下时翻到另一面。

## 键盘

| 按键 | 行为 |
|---|---|
| Tab | 焦点走到触发器，提示立刻出现；提示本身不进 Tab 顺序 |
| Esc | 关掉提示，焦点留在触发器上 |

## 代码

```tsx
import { Menu, Tooltip } from "band-design";

// 图标按钮：提示文字就是它的名字
<Tooltip label="新建项目">
  <button type="button" className="iconbtn">
    <PlusIcon />
  </button>
</Tooltip>

// 带快捷键：只是显示，按键自己绑
<Tooltip label="搜索" shortcut="⌘K" side="bottom">
  <button type="button" className="iconbtn" aria-label="搜索">
    <SearchIcon />
  </button>
</Tooltip>

// 同一个按钮既有提示又弹菜单
<Menu
  label="项目操作"
  trigger={
    <Tooltip label="更多操作">
      <button type="button" className="iconbtn">
        <MoreIcon />
      </button>
    </Tooltip>
  }
  items={[{ id: "rename", label: "重命名", onSelect: rename }]}
/>

// 同一个按钮既有提示又弹浮层：浮层打开时传 disabled 避免叠层，不拆包裹、焦点与 ref 不变
<Tooltip label="完整说明" side="bottom" disabled={open}>
  <button
    ref={setAnchor}
    type="button"
    className="btn ghost sm"
    aria-haspopup="dialog"
    aria-expanded={open}
    onClick={() => setOpen(!open)}
  >
    查看说明
  </button>
</Tooltip>
<Popover open={open} onOpenChange={setOpen} anchor={anchor} title="说明">
  <p>完整说明文字</p>
</Popover>
```

- 触发器必须是一个可聚焦的元素（通常是 `button` 或 `.iconbtn`），写在 `children` 里；Tooltip 把触发器要的属性与 ref 交给它，同名的属性合并：`onXxx` 两边都跑、`ref` 两边都拿到，你自己的类名、属性、点击处理函数都保留，页面上只有这一个按钮。这也是它能套进 Menu 的 `trigger` 的原因：Menu 把自己要的属性递给 Tooltip，Tooltip 再转给里面的按钮。
- 按钮自己已经有名字（`aria-label` 或文字）时，提示是补充说明（`aria-describedby`），不改它的名字；没有名字时提示文字成为它的名字。

## 行为

下表的每一行对应组件包里提示行为测试的一条用例，顺序一致。jsdom 里没有布局，翻面这类要真浏览器看的在「位置」一行说明。

| 场景 | 行为 |
|---|---|
| 悬停 | 指针停在触发器上 600 毫秒才出现，200 毫秒时还没有；指针走远就收 |
| 键盘 | Tab 走到触发器立刻出现，不等延时 |
| Esc | 提示关掉，焦点留在触发器上 |
| 触屏 | 轻点只触发按钮自己的点击，悬停不出现，提示不出现 |
| 点击触发器 | 提示收起，不盖住点击带来的变化 |
| 读屏：没有名字的图标按钮 | 提示文字就是按钮的名字 |
| 读屏：已有名字的按钮 | 提示是补充说明（`aria-describedby` 指向它），按钮的名字不变 |
| 关着时 | 提示留在文档里但带 `hidden`：不抢读屏的位置，也点不到 |
| 提示本身 | 不可聚焦（没有 `tabindex`）；要放链接、按钮的内容用弹层 |
| 触发器 | 就是调用方给的那个元素：不多包一层按钮，类名、属性、点击处理函数都在 |
| 放进 Menu 的触发器 | 按钮自己的 `onClick` 照样执行、`ref` 照样拿到、类名都在，菜单也照样打开（同名属性合并，不互相顶掉） |
| 快捷键 | 画在文字旁边（`kbd`），只是文字：不绑按键，按下 ⌘K 不触发按钮，也不写 `aria-keyshortcuts` |
| 位置 | 缺省在上面（`data-side="top"`），`side="right"` 就从右面出；放不下时翻面由 ui-sdk 在真浏览器里做，jsdom 不测 |
| 受控 `open` | 由外层决定开合，`onOpenChange` 收到交互意图；切态时不重挂触发器，焦点、ref 与 `aria-describedby` 不变 |
| 受控锁定关闭 | 只传 `open={false}` 不传 `onOpenChange` 时锁定关闭，悬停与键盘聚焦都不打开 |
| 暂停（`disabled`） | 禁止出现且立即收起已开提示，切回 `false` 后不自动弹回；触发器照常可点，焦点、ref 与读屏名不变 |
| 包着 Popover 触发器 | 鼠标、键盘、触控三种方式打开浮层时都不叠加提示，不拆包裹，Esc 关浮层后焦点回到同一个按钮 |
