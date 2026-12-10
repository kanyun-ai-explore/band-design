# 消息

对话流和评论框里的一条消息：内容之外带三样东西——悬停或键盘焦点停上去浮出的操作条（回应、复制、更多）、正文下面的表情回应胶囊、触屏上长按弹出的操作单。组件是 `band-design` 的 `Message`，只由 props 决定画什么：回应、更多的动作都由你给，它不读宿主、不发请求。对话流（`band-chat`）与评论框（`band-comment`）在外面包了一层读 ctx 的接线，把线程数据转成这里的 props，那一层不在 `band-design` 里。

<ReactStage demo="messages" label="消息：回应（带进行中）、复制、更多、附件、系统消息，操作的结果写在下面" />

## Agent 发言与独立附件条

除常规消息壳 `Message` 外，本页还包含两件协作消息配套组件：

- `SayMessage`：用于讨论线程中 Agent 的流式发言与落定正文。流式态与落定态共用同一个 `Markdown` 渲染器，流式期间头部显示「正在说」、无正文时显示灰色省略号，且正文区设为 `aria-live="off"` 避免逐字打断读屏；落定后仅去掉「正在说」，布局不跳动。被安全扫描替换的段落以灰色占位行呈现。
- `AttachmentList`：消息附件条的独立组件，可在消息气泡外单独展示图片缩略图、文件卡片与已删除项；图片支持点击打开大图灯箱与左右切换，支持 `compact` 紧凑模式。

<ReactStage demo="say-messages" label="SayMessage：已落定、流式输出、刚起笔与过滤占位" />
<ReactStage demo="attachments" label="AttachmentList：图片缩略图、文件卡片、已删除项与紧凑模式" />

## 何时用 / 何时不用

- 要：一条人发的话、Agent 交的回执、评论里的一句回复，都放进 `Message`：操作条、回应、长按操作单这些全平台一致的东西不要自己再拼。
- 要：消息内容（气泡、回执）作为 `children` 传进来，`Message` 不画内容，只管内容外面的操作。
- 要：想让用户能回应，传 `onReact`；想让「更多」里有动作（引用、复制链接、转为任务），传 `moreActions`。两个都不传，操作条里只剩「复制」，回应胶囊只读。
- 不要：把需要用户逐条处理的事放进「更多」里藏起来。「更多」放的是随手的次要动作；每条消息都得处理的，用意见卡的状态与按钮，见 [意见卡与回执](./thread.md)。
- 不要：用它画列表里的普通一行。行用 [行](./rows.md)，`Message` 带悬停操作条和回应，是对话的形状。
- 系统消息（`message.system`）不带回应与「更多」，仍有「复制」（桌面操作条与触屏操作单都有）。

## 构成

- 操作条：悬停或键盘焦点进到消息时浮出，离开 250ms 后收起；贴消息右上角（`fit="bubble"` 贴气泡，`fit="row"` 占整行，缺省 `row`）。三个按钮：「回应」（有 `onReact` 时）、「复制」、「更多」（有 `moreActions` 时）。「回应」与「更多」都是 [菜单](./menu.md)，位置、键盘、焦点归还照菜单。
- 回应胶囊：正文下面一行，表情加人数；我回过的描蓝（`--accent`）。悬停或聚焦出现谁回的；超过五人写前三个名字加「等 N 人」。有 `onReact` 时胶囊末尾多一个「加回应」。
- 回应菜单：六个表情（👀 看到了、👍 同意、❤️ 喜欢、🎉 庆祝、🚀 上线、🙏 谢谢），我回过的那一项写「你回应过，再点取消」。
- 附件：给了 `attachments` 才画，位置在正文与回应之间：图片一行缩略图，点开是大图浮层（同一条消息的几张图可切换），其他文件是文件卡片；地址由你的 `resolveUrl` 现取，不预取。
- 操作单：触屏没有悬停，长按消息内容 500ms 弹出一个 [弹窗](./dialog.md)，里面是一排表情、「复制」和「更多」里的动作；按在操作条或回应胶囊上不弹。

## 状态

| 状态 | 画什么 |
|---|---|
| 平时 | 只有内容和已有的回应胶囊；操作条隐藏但保留位置，悬停不挤动消息 |
| 悬停、焦点在消息里、菜单开着 | 操作条淡入；菜单开着时它一直在 |
| 我回过的 | 胶囊描 `--accent` 边、读屏读「按下取消」 |
| 回应进行中 | 胶囊半透明，读屏仍是已回应；服务端数据回来后落定 |
| 回应失败 | 胶囊退回原样，下面一行 `role="alert"`「回应没发出去：原因」加「重试」 |
| 只读 | 没有 `onReact`：胶囊是图片角色（`role="img"`），点不动，没有「回应」「加回应」 |
| 已复制 | 「复制」变成对勾停两秒，读屏播报「已复制」；「更多」里的复制为 Markdown、复制链接成功后调用方经 `copied` 点亮同一个对勾 |
| 触屏 | 操作条不画；长按弹操作单 |
| 减少动态 | 操作条与胶囊的过渡关掉，直接出现 |

## 行为

下表的每一行对应组件包里消息视图行为测试的一条用例，顺序一致。读 ctx 的那层接线另有测试守着它与线程数据的对接。jsdom 里没有布局，菜单摆在哪、翻不翻面要真浏览器核对。

| 场景 | 行为 |
|---|---|
| 什么回调都不给 | 操作条里只有「复制」；回应胶囊只读，没有「加回应」 |
| 给了 `onReact` | 操作条多一个「回应」，菜单六个表情，选一个调 `onReact(表情, true)` 并关菜单 |
| 回应的落定 | 先半透明显示；`message.reactions` 带上了我的回应就落定；再点自己回过的胶囊调 `onReact(表情, false)` |
| 回应没发出去 | `onReact` 返回的承诺失败：胶囊退回原样，写出原因，「重试」再发一次 |
| `onReact` 同步抛错 | 与承诺失败同样处理，不把错抛出去弄坏页面 |
| 胶囊的读屏名 | 「表情，谁回的，按下取消 / 按下可添加」；两人用「和」连，超过五人写「前三个名字等 N 人」 |
| 系统消息 | 没有回应、没有更多，仍能复制（操作条与长按操作单里都只剩「复制」） |
| 菜单开着 | 触发按钮 `aria-expanded` 为真；操作条「菜单开着时常显」的样式就靠它（`:has([aria-expanded="true"])`） |
| 给了 `copied` | 「复制」按钮的对勾由调用方点亮（调用方自己做的复制：复制为 Markdown、复制链接），不管消息自己有没有复制过 |
| 复制 | 剪贴板里是去掉 Markdown 记号的纯文本，按钮变对勾，`onCopy(文本, true)`，读屏播报「已复制」 |
| 复制的对勾 | 对勾停两秒后复原成复制图标；给了 `copied` 时由调用方的 `copied` 决定，不受这个计时影响 |
| 复制被浏览器拒了 | `onCopy(文本, false)`，播报让人手动选中复制 |
| 给了 `notice` | 播报归调用方：消息自己的「复制」不再播报，只经 `onCopy` 交出结果 |
| 更多 | 只在 `moreActions` 非空时有；菜单项就是 `MenuEntry`，选中执行并关菜单；空数组没有「更多」 |
| 键盘：操作条 | ← → 在按钮间移动、首尾循环；菜单里 Esc 关闭后焦点回到「更多」 |
| 触屏长按 | 按住内容 500ms 弹操作单（表情、复制、更多里的动作）；随之而来的那一下点击被吞，不打开线程；手指挪开 10 像素以上、或按在操作条与胶囊上，都不弹 |
| 操作单里的动作 | 选表情调 `onReact` 并关单，我回过的表情 `aria-pressed`；勾选项连当前状态写出（「自动换行（已开）」），点一下切换；分隔线与分组标题省掉 |
| 附件 | 给了 `attachments` 才画；图片缩略图经 `resolveUrl(id, { thumb: true })` 现取，文件卡片写类型、名字、大小 |
| 消息列表的键盘 | `useMessageList` 只让一条消息可 Tab 进入（缺省最新一条）；↑ ↓ Home End 在消息间走，停过的那条记住 |

## 键盘

| 按键 | 行为 |
|---|---|
| Tab | 进列表落在一条消息上（上次停的那条，没有就最新一条）；再按进它的操作条 |
| ↑ ↓、Home、End（焦点在消息上） | 在消息间走，到头尾 |
| ← →（焦点在操作条里） | 在按钮间移动，首尾循环 |
| Enter、空格、↓（在「回应」「更多」上） | 打开菜单，焦点停在第一项 |
| Esc | 关菜单，焦点回到按钮；操作单里关操作单，焦点回到打开前的位置 |
| 输入法组字中 | Esc 与方向键归输入法 |

## 代码

```tsx
import { AttachmentList, Message, SayMessage, useMessageList } from "band-design";

function Chat({ messages, members, sayParts, streaming }) {
  const nav = useMessageList<HTMLDivElement>();
  return (
    <div ref={nav.ref} data-band-messages="" onKeyDown={nav.onKeyDown} onFocus={nav.onFocus}>
      {messages.map((m) => (
        <Message
          key={m.id}
          message={{ id: m.id, body: m.markdown, reactions: m.reactions }}
          me={{ kind: "human", id: myId }}
          actorName={(a) => nameOf(a.id)}
          label={`${nameOf(m.authorId)}的消息`}
          fit="bubble"
          // 不给 onReact：回应只读
          onReact={(emoji, on) => api.react(m.id, emoji, on)}
          moreActions={[
            { id: "quote", label: "引用", onSelect: () => quote(m.id) },
            { id: "link", label: "复制链接", onSelect: () => copyLink(m.id) },
          ]}
        >
          <div className="bubble">{m.html}</div>
        </Message>
      ))}
      <SayMessage agent="rondo" members={members} parts={sayParts} streaming={streaming} />
      <AttachmentList items={files} resolveUrl={resolveAttachmentUrl} />
    </div>
  );
}
```

- 读 ctx 的那一层（线程、成员、附件清单）由宿主接好：它把 `ctx.threads.react`、引用、深链接好再交给这里的 `Message`，不在 `band-design` 里。
- 消息列表要让键盘能在消息间走：外层放 `useMessageList` 的 `ref` 与两个处理函数，并给列表容器 `data-band-messages`；每条 `Message` 自带 `data-band-message`。
- `onReact` 返回承诺；成功后别立刻去改 `message.reactions` 以外的状态，消息自己会先半透明显示、等 `reactions` 追上再落定。

