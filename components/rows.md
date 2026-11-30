# 列表行

一行一件事，点整行进去。Band 里有两种：侧栏里的项目行（窄、一行字），首页「待我处理」里的事项行（宽、两行字加一个动作）。行和行之间不画线、不套框，靠分组标题和间距分开。

## 侧栏行

<Specimen set="srow" label="侧栏行的几种样子" />

### 构成

- `.srow`：三栏，左边项目名（占满，放不下就省略号），中间时间（`--fs-dense`、`--muted`、等宽数字），右边 16 的[状态符号](../foundations/glyphs.md)。内边距 7 / 10，圆角 9，字号 `--fs-body`。
- 分组 `.sgroup`：一个工坊一组，组头 `.sgroup-h` 写工坊名（`--fs-dense`、`--muted`），右边有事时写「2 需要你」（琥珀，见[颜色](../foundations/color.md)）。组和组之间间隔 14。
- 导航行 `.side-nav .srow`：侧栏最上面几行（待我处理、工坊……），字是 `--muted`，右边是琥珀底的计数 `.count`，没有事就不画。Band Design 默认三列：18px 图标 `.ic`、名字 `.nm`、计数；不放图标的插件要自己把列改成 `minmax(0, 1fr) auto`（外壳就是这么做的），不然名字会被挤进 18px 的图标列。

### 状态

| 状态 | 怎么变 | 为什么 |
|---|---|---|
| 悬停 | 垫一层 `--side-hover` | 侧栏是浅灰底，这个颜色在两种主题里都看得出 |
| 当前页 `aria-current="page"` | 白底加一层 `--shadow-card`，像从侧栏里浮起来一块 | 和[分段](./seg.md)的选中是同一种语言 |
| 需要你 `.unread` | 项目名加粗到 650，右边是「需要你」符号 | 扫一眼侧栏，粗的就是要处理的 |

行的顺序：同一个工坊里按最近活动排，最近的在上面。符号按「工作中 › 需要你 › 排队」取一个，Agent 在跑而后面还有排队时在符号右上角加一个后台点。

## 事项行

<Specimen set="ib" label="事项行" />

### 构成

- `.ib`：状态符号、两行字（`.ib-t` 主行加粗、`--fs-body`；`.ib-d` 副行 `--fs-ui`、`--muted`，写项目名和时间）、右边一个动作词。内边距 10，圆角 10，行间隔 2。
- Band Design 的 `.ib` 只管排版，不带按钮的重置。整行做成 `<button>` 时，插件自己补上去掉按钮外观的几条、动作词 `.act` 的样子和焦点环，见下面[代码](#代码)。
- 主行写这件事本身，带意见编号：「Rondo 改好了你的意见 #3，确认是否解决」。
- 动作词写点进去要做什么：「去确认」「去批准」「去回复」，`--fill-2` 底的小块，看上去像按钮，但整行才是按钮。
- `.inbox.quiet`：「正在进行」那一组，主行降到 500，动作词只写「去看」、不垫底：这些事不用你做，只是让你知道。
- 另一种写法：行本身是 `<div>`，右边放一个真的 `.btn`，只有按钮能点。这种写法在手机上（640 以下）`.btn` 挪到第二行、和字左对齐。首页用的是整行可点的写法。

### 状态

| 状态 | 怎么变 |
|---|---|
| 悬停 | 整行垫 `--fill`，动作词的底加深一档 |
| 键盘焦点 | 一圈 2 的 `--accent` 环。Band Design 还没给 `.ib` 和 `.srow` 画焦点环，插件自己加 `box-shadow: 0 0 0 2px var(--accent)` |

## 键盘

| 键 | 作用 |
|---|---|
| Tab | 整行可点时一行一停；行是 `<div>` 时停在行里的按钮上 |
| Enter、空格 | 进入这一行，或按下行里的按钮 |

整行是 `<button>`（或链接）时，里面不能再放按钮：按钮套按钮在浏览器和读屏里都会坏。要第二个动作，就换成 `<div>` 加 `.btn` 的写法，或者放进点进去以后的页面。

## 行为

下表每一行对应 `rows.test.tsx` 里的一条用例，顺序一致；用例渲染的就是本页预览台上的那份 HTML，在 jsdom 里按键、点击。jsdom 不画样式，焦点环与动效不在这里测。悬停、当前页的浮起、加粗是样式，不在这里测。

### 侧栏行

| 场景 | 行为 | 测试 |
|---|---|---|
| 读屏 | 是按钮，名字是项目名加时间 | 「侧栏行：是按钮，名字是项目名加时间」 |
| 状态符号 | 对读屏隐藏，名字里没有状态词：只靠符号区分状态的读屏用户听不到，插件要让状态读得出，得在行里另给文字 | 「侧栏行：状态符号对读屏隐藏，名字里没有状态词」 |
| 键盘 | Enter、空格各点一次 | 「侧栏行：Enter、空格各点一次」 |
| 当前页 | `aria-current="page"` 写在行上，别的行没有 | 「当前页：aria-current=page 写在行上」 |
| 导航行 | 在带名字的导航里，计数是名字的一部分 | 「导航行：在带名字的导航里，计数是名字的一部分」 |

### 事项行

| 场景 | 行为 | 测试 |
|---|---|---|
| 整行可点 | 整行是一个按钮，主行、副行、动作词都在名字里 | 「事项行：整行是一个按钮，主行、副行、动作词都在名字里」 |
| 键盘 | Enter、空格各点一次；动作词不是第二个按钮 | 「事项行：Enter、空格各点一次，动作词不是第二个按钮」 |
| 正在进行 | 动作词只写「去看」，状态符号对读屏隐藏 | 「正在进行：动作词只写「去看」，状态符号对读屏隐藏」 |

## 何时用 / 何时不用

- 用：一行一件事、点整行进去：侧栏的项目行、首页「待我处理」的事项行。
- 不用：对话里的一条话（用 [消息](./message.md)）；一条意见（用 [意见卡](./thread.md)）；要排序、多列对比的表格数据；队列里的等待项（用 [队列](./queue.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 一行一件事，主行写清是什么事 | 主行只写项目名，事情藏在副行 |
| 分组标题加间距分开 | 每行之间画一根线，或给每行套一个框 |
| 名字太长就省略，给行加 `title` 让悬停能看全 | 折成两行把列表撑乱 |
| 空了写一句话（见[空状态与加载](./empty.md)） | 空着一块白 |

## 代码

```html
<div class="sgroup">
  <div class="sgroup-h"><span>教研工坊</span><span class="needs">1 需要你</span></div>
  <button type="button" class="srow unread" title="分牛问题">
    <span class="nm">分牛问题</span><span class="tm">2 分钟前</span>
    <span class="glyph needs" aria-hidden="true"></span>
  </button>
</div>

<div class="inbox">
  <button type="button" class="ib">
    <span class="glyph waiting" aria-hidden="true"></span>
    <span class="ib-m">
      <span class="ib-t">Rondo 改好了你的意见 #3，确认是否解决</span>
      <span class="ib-d">2026 春招活动页 · 10:42</span>
    </span>
    <span class="act">去确认</span>
  </button>
</div>
```

整行是按钮的事项行，插件自己补这几条（Band Design 没管）：

```css
button.ib { border: 0; background: none; width: 100%; text-align: left; color: inherit; font: inherit; cursor: pointer; grid-template-columns: 16px minmax(0, 1fr) auto; }
.ib:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--accent); }
.ib .act { font-size: var(--fs-dense); background: var(--fill-2); border-radius: 7px; padding: 2px 10px; white-space: nowrap; transition: background var(--sixteenth) var(--ease); }
.ib:hover .act { background: var(--fill-3); }
.inbox.quiet .act { background: none; color: var(--muted); }
.inbox.quiet .ib:hover .act { background: none; color: var(--ink); }
```
