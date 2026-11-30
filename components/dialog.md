# 弹窗

盖住页面、请用户专心做完或答完一件事的一块：填一张小表单，或在收不回的动作前确认一句。两个组件：`Dialog`（通用，标题、说明、正文、动作区）与 `ConfirmDialog`（确认专用，只有后果、取消和确认），都是 `band-design` 的导出。打开后焦点进弹窗，背后的页面不能操作；关闭后焦点回到打开它的那个元素。

<ReactStage demo="dialogs" label="弹窗：表单弹窗（里面能弹出 toast）、删除确认（带进行中）" />

## 何时用 / 何时不用

- 要：一件要专心做完的事，做之前别的都不该动：重命名、填几项设置、选一个产物。用 `Dialog`。
- 要：动作收不回来（删除工坊、停用、覆盖），先把后果写清再让用户点。用 `ConfirmDialog`。
- 要：确认键写动作本身（「删除工坊」「覆盖版本」），不写「确定」「好的」：读到按钮就知道点了会发生什么。有危险时传 `danger` 标出这是危险动作；打开后焦点先落在「取消」上，不落在确认键上。
- 不要：一件小事、不需要挡住页面：写一条意见、选一个人，用 [弹层](./popover.md)，它贴着触发的元素，背后的页面照常能点。两者的区别见 [弹层还是弹窗](./popover.md#弹层还是弹窗)。
- 不要：只是告诉用户做完了、没做成。回执用 [Toast](./toast.md)；设置与表单里的保存反馈贴在触发它的地方，见 [表单 · 保存反馈](./form.md#保存反馈)。必须处理才能继续的事才用弹窗。
- 不要：为一个提示、一句解释弹窗。几个字的名字或说明用 [提示](./tooltip.md)。
- 不要：在弹窗里再叠很多层。需要时可以在弹窗里开 `ConfirmDialog`：Esc 先关上面那个，下面的还在。
- 进行中的动作不让用户关掉：`Dialog` 传 `dismissible={false}`，`ConfirmDialog` 传 `busy`。

## 状态

| 状态 | 画什么 |
|---|---|
| 关着 | 什么也不画；`open` 为真才出现 |
| 打开 | 居中，遮罩用 `--scrim`；焦点进里面第一个可聚焦元素（正文里没有就是关闭按钮），`ConfirmDialog` 进「取消」；页面其余内容不可操作 |
| 尺寸（`size`） | `sm` 380、`md`（缺省）460、`lg` 640 像素宽，窄屏取屏宽减 32；`ConfirmDialog` 固定 `sm` |
| 动作区 | 最左固定一个关闭按钮：传了 `actions` 叫「取消」，没传叫「关闭」，`closeLabel` 可改；调用方的 `actions` 排在它后面，主按钮在最右。`Dialog` 没有右上角 ×，触屏上也没有 Esc，所以不靠调用方自己放 |
| 不许关（`dismissible={false}`） | Esc 与点遮罩都不关；关闭按钮 `aria-disabled`，点、回车、空格都不关；动作区里调用方的按钮照常工作 |
| 确认（`danger`） | 确认键用危险色（`--bad` 底、面板色字）；平时是主按钮 |
| 进行中（`busy`） | 确认键 `aria-disabled` 并转圈，点了不再调 `onConfirm`；「取消」同样不可点，Esc 也不关 |

进行中的说法由调用方写：`busy` 期间把 `confirmLabel` 换成进行中的字（「删除中…」），完成后再关。`ConfirmDialog` 点确认不会自己关：请求成功了由调用方把 `open` 置为 false，失败了留在这里让用户重试。

弹窗开着时来的 Toast 画在弹窗上面：Toast 的容器会挂进最上层的弹窗里，能点、不被遮罩压住；弹窗关了回到页面上。Toast 上按 Esc 只收那一条，不会把弹窗一起关掉。演示里「存为草稿」就是这样。

## 键盘

| 按键 | 行为 |
|---|---|
| 打开时 | 焦点进里面第一个可聚焦元素；`ConfirmDialog` 进「取消」 |
| Tab、Shift + Tab | 焦点困在弹窗里循环，不漏到页面上 |
| Esc | 触发 `onOpenChange(false)`，由调用方决定关不关；`dismissible={false}` 与 `busy` 时不关 |
| 点遮罩 | `Dialog` 同 Esc；`ConfirmDialog` 点遮罩不关：收不回的动作要明确答一句 |
| 关闭后 | 焦点回到打开它的那个元素 |
| 输入法组字中 | Esc 归输入法，弹窗不关 |
| 叠放时 | Esc 先关最上面那个，下面的还在、焦点回到下面的按钮 |

## 代码

```tsx
import { ConfirmDialog, Dialog } from "band-design";

// 表单弹窗：动作区最左固定是「取消」（不用自己放），你只放主按钮
<Dialog
  open={open}
  onOpenChange={setOpen}
  title="重命名工坊"
  description="新名字会显示在所有项目里"
  actions={
    <button type="button" className="btn primary" onClick={save}>
      保存
    </button>
  }
>
  <input className="field" aria-label="工坊名称" value={name} onChange={onName} />
</Dialog>

// 确认：确认键写动作本身，进行中换成进行中的说法，成功后由你关
<ConfirmDialog
  open={asking}
  onOpenChange={setAsking}
  title="删除「周报」工坊？"
  consequence="工坊里的 3 个项目会一起删掉，删除后找不回来。"
  confirmLabel={busy ? "删除中…" : "删除工坊"}
  danger
  busy={busy}
  onConfirm={async () => {
    setBusy(true);
    await remove();
    setBusy(false);
    setAsking(false);
  }}
/>
```

- `Dialog` 的动作区固定带关闭按钮：传了 `actions` 叫「取消」，没传叫「关闭」，用 `closeLabel` 换字；`actions` 里别再放取消。
- `Dialog` 没有自己的触发器：打开它的按钮你自己写，`open` 由你管（受控）。
- `Dialog` 的说明（`description`）可以放块级内容；没有说明就不挂说明。
- `ConfirmDialog` 的取消字缺省「取消」，可用 `cancelLabel` 换；`consequence` 写清会删掉什么、能不能找回。
- 从 [菜单](./menu.md) 的删除项打开确认：在 `onSelect` 里把 `asking` 置为 true。

## 行为

下表的每一行对应三类测试里的一条用例，顺序一致：组件包里的弹窗行为测试（`Dialog` 与 `ConfirmDialog` 各一组）、弹窗开着时的 Toast 测试，最后一行来自弹窗与菜单装进真运行时的测试。jsdom 里没有顶层与布局，「真的在浏览器顶层之上、点得到」要真浏览器核对。

### Dialog

| 场景 | 行为 |
|---|---|
| 关着 | 什么也不画；`open` 为真才出现 |
| 读屏 | 是模态对话框（`aria-modal`），名字是标题，说明挂在它上面（`aria-describedby`）；没有说明就不挂 |
| 焦点：打开 | 进里面第一个可聚焦元素 |
| 焦点：Tab | 困在里面循环，不漏到页面上 |
| 焦点：关闭 | 回到打开它的那个按钮（`Dialog` 自己没有触发器，靠打开前的焦点） |
| 背景 | 打开时页面上其余内容不可交互（`inert`），读屏读不到 |
| Esc | 触发 `onOpenChange(false)`，不替调用方关（受控） |
| 点遮罩 | 点弹窗外面触发 `onOpenChange(false)` |
| 点弹窗里面 | 不关 |
| 进行中不许关 | `dismissible={false}` 时 Esc 与点遮罩都不关，动作区的按钮照常工作 |
| 输入法组字中 | Esc 归输入法，弹窗不关；不带组字标记的 Esc 则关 |
| 尺寸 | `size` 写到内容上（`data-size`，样式按它定宽），缺省 `md` |
| 动作区 | 在正文之后；最左固定是关闭按钮，调用方的 `actions` 排在它后面（主按钮放最右） |
| 关闭按钮：没有 `actions` | 也有，叫「关闭」，点了触发 `onOpenChange(false)` |
| 关闭按钮：有 `actions` | 叫「取消」，排在 `actions` 前面，点了触发 `onOpenChange(false)` |
| 关闭按钮的字 | `closeLabel` 可改 |
| 关闭按钮：不许关 | `dismissible={false}` 时同一个按钮加上 `aria-disabled`，点、回车、空格都不关 |
| 关闭按钮：翻转时焦点不掉 | `dismissible` 来回翻转时焦点留在它上面，不掉出弹窗（始终是同一个元素，不卸载重挂） |
| 关闭按钮：键盘 | 在 Tab 顺序里；没有正文时打开就落在它上面，和动作区最后一个按钮之间两头绕回 |
| 叠放 | 弹窗里再开 `ConfirmDialog`，Esc 先关上面那个，下面的还在、焦点回到下面的按钮 |

### ConfirmDialog

| 场景 | 行为 |
|---|---|
| 读屏 | 是警示对话框（`alertdialog`），后果写在说明里 |
| 焦点 | 打开进「取消」，不是危险的那一个 |
| 取消的字 | 缺省「取消」，`cancelLabel` 可改 |
| 关闭 | 点取消、Esc 都触发 `onOpenChange(false)`，焦点回到打开它的按钮 |
| 点遮罩 | 不关：收不回的动作要明确答一句 |
| 确认 | 点一下调 `onConfirm` 一次；不自己关，成功与否由调用方决定 |
| 危险 | `danger` 时确认键用危险色（`band-plugin-react-dialog-danger`，`--bad` 底），平时是主按钮 |
| 进行中 | 确认键 `aria-disabled` 并 `aria-busy`，点了不再调 `onConfirm` |
| 焦点：后果里有链接 | 打开仍落在「取消」上，不落到链接（回车不会去点链接） |
| 进行中焦点不掉 | `busy` 来回翻转时焦点留在「取消」上，不掉出弹窗（确认失败留在弹窗里重试的那条路） |
| 进行中不能关 | 同一个取消按钮加上 `aria-disabled`；点取消、在取消上按回车或空格、Esc 都不关 |
| 输入法组字中 | Esc 归输入法，不关；不带组字标记的 Esc 则关 |

### 弹窗开着时的 Toast

Toast 的容器（一页一个，见 [Toast](./toast.md)）会搬进最上层的弹窗里，弹窗里的东西不是 `inert`，所以 toast 的按钮点得到。

| 场景 | 行为 |
|---|---|
| `Dialog` 开着弹 toast | 容器挂进弹窗里，能点、不被遮罩压住 |
| `ConfirmDialog` 开着 | 同样，容器挂进警示对话框里 |
| toast 先在、弹窗后开 | 容器搬进去，已经进过场的那条不重放进场动画；弹窗关了回到页面 |
| toast 上按 Esc | 只收那一条，弹窗不跟着关 |
| toast 里的动作 | 弹窗开着时点得动 |
| 关掉的弹窗不再算开着 | `open` 变 false 后内容还留在文档里（退场），标记随即摘掉，toast 不往里搬（标记随 `open` 另有单独的测试守） |
| 与原生模态叠放：Band 弹窗先开 | 原生模态后开、之后才来第一条 toast：落进原生那个（后开的在上） |
| 与原生模态叠放：原生先开 | Band 弹窗后开：落进 Band 弹窗 |
| 压上原生模态 | toast 在、Band 弹窗开着，再压上一个原生模态：toast 跟过去；原生关了再回来 |

### 装进运行时

| 场景 | 行为 |
|---|---|
| 测试台 | 一个工坊插件在自己的挂载面里：菜单开对话框、保存、再开确认弹窗、Esc 取消、再确认，走完一遍，不发任何请求，装载无诊断错误 |
