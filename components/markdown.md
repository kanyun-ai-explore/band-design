# Markdown

人写给人看的正文：评论、对话、修改请求、批准说明、发布说明、记忆、反馈。显示与输入同一套规则，写的时候预览里看到什么，发出去就显示什么。组件都从 `band-design` 引：`Markdown`（显示）、`markdownPlainText`（一行摘要）、`MarkdownInput`（独立的长内容输入框）、`useMarkdownPreview`（给自带输入框的宿主：一颗切换按钮加一块预览）。

<ReactStage demo="markdown-display" label="Markdown 显示：两种疏密、被挡掉的写法、摘要" />

## 何时用 / 何时不用

- 用：一段人写的文字要显示给别人看（评论、对话、说明、记忆），或要让人写长一点的正文。
- 不用：整篇文档的编辑与批注（文档查看器负责）；结构化的字段（用 [输入框](./field.md)）；只要一行文字、不需要格式（直接放文本）；一堆标签（用 [标签输入](./tag-input.md)）。

## 看一看

显示只有一个渲染器，三条安全规则固定，不给调用方开口子：

| 写法 | 显示 |
|---|---|
| 原始 HTML（块级、行内） | 丢弃：不渲染、不执行，页面里没有 `script` 元素与 `on*` 属性 |
| 链接 | 只认 `http` / `https` 的绝对地址；`javascript:`、`data:`、`mailto:`、相对路径、协议相对（`//x`）只留文字 |
| 图片（行内与引用式） | 只留替代文字，不发任何图片请求 |

放行的链接一律在新标签页打开，带 `rel="noreferrer noopener"`。超长代码块和表格在自己的框里横向滚，不撑破宿主，窄屏也不出现整页横向滚动。

两个会改显示的开关：

- `breaks`：段内的单换行按换行显示。缺省关（Markdown 的标准写法，单换行显示成空格，说明文档照这个）；评论、对话这类「回车就是换行」的地方传 `true`。**预览与显示处必须传同一个值。**
- `density`：`comment`（`Markdown` 缺省，段距小，评论与对话）、`document`（段距大，说明与记忆；`MarkdownInput` 的预览缺省 `document`）。**预览与显示处也必须传同一个 `density`、`headingOffset`**，否则写时看到的段距、标题层级和发出去的不同。`headingOffset` 决定标题降几级（缺省 2，排在宿主自己的标题下面）。

### 输入

输入是「纯文本框加预览」，不上富文本。预览画的就是显示用的那个组件。

<ReactStage demo="markdown-inputs" label="Markdown 输入框：boxed 与 fill、禁用、只读、校验未过" />

- 切换是输入框底栏里的一颗按钮，不另起一行页签，所以一句话的输入框不会因此变高。写态时字是「预览」，预览态是「继续写」。
- ⌘⇧P（Windows、Linux 是 Ctrl+Shift+P）来回切；输入法组字中按它不切。
- 预览区与文本框同宽同高，切换不跳；超出时预览区自己滚。
- `boxed` 画一圈（单独放一个时用），`fill` 浅底加底线（放在卡片、对话框、设置页里的表单里用；放进对话框、设置页、弹层或抽屉内省略 `appearance` 时默认按 `fill` 呈现，避免外层容器与输入框双重闭合边框）。
- 高度按 `minRows` 保底并随输入自适应撑高至 `60vh`，超出后内部滚动；预览区同高叠放不跳。

### 给自带输入框的宿主

发送框、评论框有自己的文本框和底栏，用 `useMarkdownPreview` 拿到按钮与预览区，自己摆位置：按钮放在发送键左边，把文本框与预览区放进 `stackProps` 的同一个容器，预览区就叠在文本框同一格（同宽同高，样式随模块注入，不用自己写）。窄屏放不下时哪些收进「+」由宿主定，hook 只给按钮与预览。

<ReactStage demo="markdown-host" label="自带输入框的宿主：评论框" />

## 零件

| 零件 | 说明 |
|---|---|
| `Markdown` | 显示，props：`text`、`breaks`、`density`、`headingOffset`。外层只挂疏密（`data-density`），不占盒子，宿主的布局不受影响 |
| `markdownPlainText(text)` | 一行摘要（卡片、队列行、引用片段）：去掉标记、折叠空白，不渲染块级 |
| `MarkdownInput` | 文本框 + 底栏的切换按钮 + 预览区，一个组件；容器挂 `.field-host`，里面的文本框是 `.field.bare` |
| `useMarkdownPreview` | `previewing`、`setPreviewing`、`toggleProps`（按钮 props）、`onKeyDown`（⌘⇧P，已包输入法判定，直接挂）、`stackProps`（叠放容器）、`preview`（预览区）；可选 `breaks`、`density`、`headingOffset`（都要与显示处相同）、`inputRef`（传了就在切换时记下并还原光标、转移焦点） |

## 行为

参照 [ui-sdk](https://ui-sdk.dev/docs) 写组件行为的分类，逐类写出我们实际做的。

### 键盘

| 按键 | 行为 |
|---|---|
| ⌘⇧P / Ctrl+Shift+P | 写态与预览态来回切；焦点在文本框、在预览区都管用 |
| 只按 ⌘P、⇧P 或别的组合 | 不切 |
| 输入法组字中（`isComposing`，或 keyCode 229）按 ⌘⇧P | 不切，也不拦默认动作：切换会把文本框换走，组字与光标一起丢 |
| 预览区里按可打字的键 | 回写态，这个字写进文本框 |
| 预览区里按方向键、Tab，或带 ⌘ / Ctrl 的键（⌘C 复制） | 不回写态 |
| 预览区里输入法组字中的键 | 归输入法，不回写态 |
| 写态粘贴 | 保留原文，不转富文本；预览态文本框看不见，不接粘贴 |

### 焦点去向

| 动作 | 焦点 |
|---|---|
| 点「预览」 | 留在按钮上，不抢到预览区 |
| 在文本框里按 ⌘⇧P 切到预览 | 文本框要隐藏了，焦点转到预览区，快捷键才仍然管用 |
| 点「继续写」、点预览区、预览区按可打字的键 | 回到文本框，光标（含选区）回到切走前的位置 |
| 点预览区里的链接，或选了字（要复制） | 不回写态 |

### 显示

| 写法 | 行为 |
|---|---|
| 原始 HTML（块级、行内，含 `<script>`、`<img onerror>`） | 按原文字面显示成文字：不生成元素、不执行，页面里没有对应元素与 `on*` 属性 |

### 关闭方式

没有浮层，无需关闭。预览态照常可发，发出去的是原文；发送后宿主调用 `setPreviewing(false)` 回写态。

### 异步

没有异步状态：值全由调用方受控。

### 空状态

预览区写「还没有内容」（`--muted`，居中）；只有空白也算空。

### 读屏

| 位置 | 角色与播报 |
|---|---|
| 预览区 | `role="region"`，名字「预览」 |
| 切换按钮 | `aria-pressed` 表示是否在预览 |
| 文本框 | `label` 是无障碍名；表单里由外层 `SettingsField` 的 label 关联时可不传；`invalid` 时带 `aria-invalid` |

### 状态

| 状态 | 表现 |
|---|---|
| `maxLength` | 透传给文本框，浏览器拦超长输入 |
| `disabled` | 文本框与切换按钮都不可操作 |
| `readOnly` | 不能改文字，仍能切到预览看渲染 |
| `invalid` | `boxed` 整圈换错误色，`fill` 底边换错误色 |

### 我们的选择

| 点 | 选择与理由 |
|---|---|
| 写 / 预览的切换 | 底栏一颗按钮，不用上方一行页签（GitHub 式）：对话、评论是一句话的输入框，多一行会让框变高、首屏少一行内容 |
| 渲染规则按场景放行 | 不放行：说明里允许相对链接、记忆里允许 `mailto` 的口子一开，调用方就各自要；需要文档级渲染的用文档查看器 |
| 富文本编辑 | 不做：评论框不用富文本，写的是纯文本，预览才画格式 |

## 响应式

文本框与预览区跟着容器宽度。窄屏（390）下仍是同一颗按钮、字不缩；发送键始终在最右，「预览」紧挨在它左边。底栏放不下时收进「+」的是哪几项由宿主定。

## 代码

```tsx
import { Markdown, MarkdownInput } from "band-design";

// 显示：评论、对话传 breaks（回车就是换行）
<Markdown text={comment.body} breaks />

// 输入：预览的 breaks 必须与显示处相同
const [body, setBody] = useState("");
<MarkdownInput label="发布说明" value={body} onChange={setBody} />
```

自带输入框的宿主：

```tsx
const area = useRef<HTMLTextAreaElement>(null);
const preview = useMarkdownPreview({ value: text, breaks: true, inputRef: area });

<div onKeyDown={preview.onKeyDown}>
  <div {...preview.stackProps}>
    <textarea ref={area} value={text} onChange={(e) => setText(e.target.value)} />
    {preview.preview}
  </div>
  <button {...preview.toggleProps} />
</div>
```
