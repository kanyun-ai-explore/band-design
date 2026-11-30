# 图标

按钮、菜单项、行尾动作上的通用线构图标：搜索、复制、删除、加号。组件是 `band-design` 的 `Icon`，包一个 [lucide](https://lucide.dev/icons/) 图标，管尺寸档、线宽和读屏；颜色跟着文字走（`currentColor`），明暗主题与语义色不用另写。

<ReactStage demo="line-icons" label="图标：三档尺寸、带字的按钮、只有图标的按钮、单独表意时给读屏名" />

## 尺寸与线宽

- `size` 只有 16、20、24 三档，缺省 16，和正文同高。
- 线宽缺省随档位（lucide 原生是 2）：图标画在 24 的网格上，16、20 档用 2.1——16 档渲染出来正好 1.4px，和 Band 手画的图标一样粗，20 档 1.75px；24 档用 1.75，渲染出来也是 1.75px，和 20 档、品牌标记的线同粗，不再按比例变粗。个别笔画太密的图标可以显式传 `strokeWidth`。
- 除 `icon`、`size`、`strokeWidth`、`label` 外，其余 SVG 原生属性（`className`、`style`、`onClick` 之类）原样透传；宽高与读屏相关的属性（`width`、`height`、`role`、`aria-label`、`aria-hidden`）由组件定，不接受覆盖。

## Band 符号

图标分三层，各有各的规矩：

| 层 | 用什么 | 例子 |
|---|---|---|
| 通用图标 | lucide，经 `Icon` | 搜索、复制、删除、箭头、勾 |
| Band 符号 | Band 自己画，照 lucide 的标准，经 `Icon` | 状态符号、Agent 乐器 |
| 品牌资产 | 不动 | 标志、Rondo 的符头、工坊曲风方块 |

lucide 有的不自己画；当图标用的字符（› ‹ ✓ ＋ →）也一律换成图标。Band 符号只在 lucide 没有、或者意思不对时才画，画法和 lucide 一致，放在 lucide 旁边看起来是一套：

- 24 网格，四边留 2；
- 线宽不写进图形，交给 `Icon`（16 档 1.4px）；
- 圆头、圆角；
- 只用 `currentColor`，颜色由所在位置的语义色给；
- 实心只用在三处：终态（已完成、失败）、新结果的点、乐谱记号（电平条、延长记号）。

Band 的特点来自题材和谱面，不来自笔法：电平条和延长记号保留实心的谱面记号，其余和 lucide 同一种线。

| 图标 | 含义 | 画法 |
|---|---|---|
| `Meter` | 工作中 | 三根实心电平条，在行里会跳 |
| `Fermata` | 需要你 | 延长记号：弧中间粗两头尖，下面一个点 |
| `NewDot` | 有新结果 | 实心小圆点 |
| `DoneDisc` | 已完成 | 实心圆，勾镂空 |
| `WaitingRing` | 待确认 | 圆环加圆心 |
| `FailedDisc` | 失败 | 实心圆，叹号镂空 |
| `Saxophone`、`Trumpet`、`Violin` | Agent 乐器 | 线构；键盘、吉他、鼓直接用 lucide 的 `Piano`、`Guitar`、`Drum` |

已看过、排队中两种状态直接用 lucide 的 `Check`、`CircleDashed`。一行最右边的状态符号仍然写成类名 `.glyph.<状态>`（见[状态符号](./react.md)），和这里的图标是同一组路径。

```tsx
import { DoneDisc, Icon } from "band-design";

<Icon icon={DoneDisc} label="已完成" />
```

这些图标随下一版 `band-design` 发布；发布前本页只列规范，不放活示例。

## 读屏

| 写法 | 读屏 |
|---|---|
| 不给 `label`（缺省） | 图标是装饰，`aria-hidden`，读屏跳过；名字由旁边的文字或按钮的 `aria-label` 给 |
| 给 `label` | 图标单独表意，`role="img"` 加这个名字（如表示「已保存」的勾） |

只有图标的按钮，名字写在按钮上（`aria-label` 或包一层 [提示](./tooltip.md)），图标本身不给 `label`，否则会读两遍。

## 何时用 / 何时不用

- 要：按钮、菜单项、行尾动作这类通用动作的图形，从 lucide 里挑。
- 要：lucide 没有、或有但意思不对的 Band 符号（状态符号、Agent 乐器），用上面「Band 符号」里的图标，同样经 `Icon` 画。
- 不要：拿它画工坊 icon、Band 标志。这些是品牌资产，用 [状态符号与标志](./react.md) 里的 `WorkshopIcon`、`BandMark`。
- 不要：按字符串名查图标（`<Icon name="check" />` 这种）。会把整个图标库打进构建；只用静态具名 import。
- 不要：自己再包一层定尺寸、线宽。用 `size` 三档；要的尺寸不在里面，先在 Band 仓提出来。

## 代码

`Icon` 在 `band-design` 里，宿主提供，插件不用安装。`lucide-react` 不在宿主共享模块名单里：插件在自己的 `package.json` 写 `"lucide-react": "1.73.0"`，用到哪个图标 import 哪个，构建时只打进用到的。

```tsx
import { Icon } from "band-design";
import { Check, Copy, Trash2 } from "lucide-react";

// 带字的按钮：图标是装饰
<button type="button" className="btn sm">
  <Icon icon={Copy} />
  复制链接
</button>

// 只有图标的按钮：名字写在按钮上
<button type="button" className="iconbtn" aria-label="删除">
  <Icon icon={Trash2} />
</button>

// 单独表意：给 label
<Icon icon={Check} label="已保存" />
```

图标名跟 lucide 上游一致（`Check`、`GitBranch`、`RotateCcw`）；和 Band 组件撞名时给图标起别名，如 `import { Menu as MenuIcon } from "lucide-react"`。
