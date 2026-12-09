# Agent 乐器

工坊自己定义的 Agent 用的头像符号：一个 Agent 一件乐器，表示它在这支乐队里演哪个声部。Rondo 不在这里，它是默认 Agent，头像是标志中间的蓝色符头。规则见设计站「乐器：谁在演」一节。

| id | 乐器 |
|---|---|
| `sax` | 萨克斯 |
| `keys` | 键盘 |
| `guitar` | 吉他 |
| `drum` | 鼓 |
| `trumpet` | 小号 |
| `violin` | 小提琴 |

- `viewBox="0 0 24 24"` 线稿，按设计站「图标」的标准画：线宽 2.1、圆头圆角、`currentColor`。放进 `.av.bot` 当遮罩，跟 Rondo 的符头一样是 `--accent` 画在 `--accent-soft` 上，16 / 20 / 24px 三档都要认得出。
- 键盘、吉他、鼓是 lucide 的 `piano`、`guitar`、`drum`（ISC，路径原样，文件里注明出处）；萨克斯、小号、小提琴 lucide 没有，自画，路径和 `packages/design/src/band-icons.ts` 的 `Saxophone`、`Trumpet`、`Violin` 一致（单测核对）。
- 和 [曲风 icon](../genres/README.md) 是两套图：曲风是 48 网格的插画、放在方底板上、带英文名，代表一支乐队；乐器是 24 网格的图标、放在圆里，代表一个 Agent。
- SVG 是 `aria-hidden`：乐器只是图，读屏念 Agent 的名字（`Avatar` 的 `aria-label`），不念乐器。
- `index.json` 是有序数组。缺省分配是名字的 FNV-1a（32 位）对数组取模，同工坊的 Agent 按名字排序依次分配，冲突顺延到下一件，所以数组顺序是契约（`band-design` 的测试核对两边一致）。新加的 Agent 跟已有的撞了时，名字排在后面的那个会顺延，换掉原来的乐器。实现是 `band-design` 的 `instrumentOf`，`Avatar` 的 `instrument` 画它。
- 按图标标准重画。新增乐器：加同名 SVG，在 `index.json` 末尾追加。注意数组变长会改变取模结果、换掉已有工坊的缺省乐器，新增前先让作者写死字段，更新本表。
