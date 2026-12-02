---
outline: [2, 2]
---

# 面板

面板是项目页四周的一块界面：流程、对话与意见、动态，或者工坊自己的分镜墙、合规清单、发布记录。宿主给面板一个元素，它是一列 flex 容器，面板在里面画什么都行，但要守下面这些规矩，放进项目页才不显得是外来的。

## 构成

下面是流程栏的样子：阶段一行一个，产物挂在交出它的阶段下面，批准卡片跟在流程后面。

<div class="spec-fig">
  <div class="ds-pa-col">
    <div class="panel-anat">
      <div class="pa-cap">流程</div>
      <div class="ds-pa-stage">
        <div class="ds-pa-head"><span class="glyph done"></span><b>教学设计</b><span class="ds-pa-st">已通过</span></div>
        <div class="ds-pa-who"><i class="ds-pa-ag"></i>Rondo 来做</div>
        <div class="ds-pa-file"><i class="ds-pa-fic" style="--pa-fc: var(--av2)"></i><span>教学设计</span><em>v2</em></div>
      </div>
      <div class="ds-pa-stage cur">
        <div class="ds-pa-head"><span class="glyph waiting"></span><b>制作</b><span class="ds-pa-st">已交付 v4，待确认</span></div>
        <div class="ds-pa-who"><i class="ds-pa-ag"></i>Rondo 来做</div>
        <div class="ds-pa-file sel"><i class="ds-pa-fic" style="--pa-fc: var(--av4)"></i><span>教具</span><em>v4</em></div>
      </div>
      <div class="ds-pa-stage later">
        <div class="ds-pa-head"><span class="glyph queued"></span><b>使用说明</b><span class="ds-pa-st">等上游</span></div>
        <div class="ds-pa-who"><i class="ds-pa-ag"></i>Rondo 来做</div>
        <div class="ds-pa-file"><i class="ds-pa-fic"></i><span>使用说明</span><em class="none">还没有版本</em></div>
      </div>
      <span class="ds-pa-mats">素材 3 · 在资料库里看</span>
    </div>
    <div class="ds-pa-gate">
      <div class="ds-pa-gate-h"><b>制作 · 批准</b><small>一人批准即可</small></div>
      <div class="ds-pa-gate-r"><i></i>老师</div>
      <small>本阶段还有 <u>3 条意见没关闭</u>，也可以先批准</small>
      <small>批准后 Rondo 开始做「使用说明」。</small>
      <span class="btn primary">批准 v4</span>
    </div>
  </div>
  <ol class="pa-notes">
    <li><b>小标题</b> <code>--fs-meta</code>、600、<code>--muted</code>。分组靠它和间距，不靠线。</li>
    <li><b>阶段行</b> 状态符号、阶段名（500）、行尾状态；下一行写谁来做。阶段之间一条 1.5px 的竖线把符号连起来，是这一列的骨架。</li>
    <li><b>产物卡</b> 挂在交出它的阶段下面，一份一张：小文件图标（颜色按产物类型）、名字、版本胶囊；还没有版本的写「还没有版本」。</li>
    <li><b>当前与选中</b> 当前阶段整块垫 <code>--fill-2</code>，悬停垫 <code>--fill</code>，圆角 9；选中的产物卡画一圈 1.5px 墨色。不用蓝色背景。</li>
    <li><b>最后一行</b> 不属于任何阶段的素材收成一行「素材 N · 在资料库里看」。</li>
    <li><b>批准卡片</b> 锁定插件画，<code>--sunk</code> 底、圆角 12、不加边框；「批准 vN」占满一行，是这一页唯一的墨色。</li>
  </ol>
</div>

## 字与间距

字号只写令牌，不写像素。桌面和触屏用同一组令牌，触屏时令牌自己收成五级（见[字](/theme/type)）。

| 用在哪 | 令牌 | 桌面 | 触屏 | 颜色 |
|---|---|---|---|---|
| 行的主文字（阶段名、产物名） | `--fs-ui` | 13 | 15 | `--ink` |
| 小标题、行尾状态、谁来做、时间 | `--fs-meta` | 12 | 13 | `--muted` |
| 次要入口（「素材 N · 在资料库里看」） | `--fs-dense` | 12.5 | 13 | `--muted` |
| 编号、路径、分支 | `--fs-meta`，`--mono` | 12 | 13 | `--muted` |

面板里不用 `--fs-title` 以上的字号；对话正文和项目页头不归面板管。

## 标题和计数

- **右栏排成标签页时，面板不再画自己的标题**，标签上写的就是标题。要显示一个数（未关闭的意见数），报给标签，宿主写成「意见 3」，不写在面板里。
- 意见并进对话的工坊（网页、scrum、走查）没有单独的「意见」标签，标签行右端是一个「未解决 N」筛选，点了只看还没关闭的意见。
- 在左栏这种上下排的区里，面板第一行放小标题（「流程」），和下面的行对齐左边距。

有单独「意见」标签的工坊：

<div class="spec-fig wide">
  <div class="ds-pa-tabs">
    <span class="on">对话</span><span>意见 <em>3</em></span><span>动态</span>
  </div>
</div>

意见并进对话的工坊：

<div class="spec-fig wide">
  <div class="ds-pa-tabs">
    <span class="on">对话</span><span>动态</span>
    <span class="ds-pa-tabs-f">未解决 3</span>
  </div>
</div>

## 五种状态都要画

| 状态 | 怎么画 |
|---|---|
| 有内容 | 正常显示 |
| 加载中 | 按真实布局画骨架（band-design 的 `Skeleton`、`SkeletonListItem`、`Pending`），不画整块遮罩；等待短于 200ms 不画，画出后至少留 400ms，位置先占住，内容到了原地替换。再次加载保留旧内容，角上标一个小的「更新中」 |
| 空 | 一句话说明为什么空、下一步做什么（「这个版本还没有分镜，等生成阶段交付」）；整块空白时用 `Empty`，带休止符插画 |
| 读不到 | 用 `ErrorNote` 说清是什么没读到，给一个「重试」；不把异常抛给宿主 |
| 没权限 | 只对有权的人有意义的动作不画；流程入口置灰，悬停说明写原因；不显示一个空表格 |

**切版本时先清空，再显示新内容。** 读不到新版本的数据时显示说明，绝不留着上一个版本的行，尤其是带「删除」按钮的表格：人会以为自己在删新版本的东西。

## 交互

- **选中一行就写进共享选中**（[选中与焦点](./selection.md)），别的面板和查看器会跟着变。选中态用底色或一圈墨色，不用蓝色背景；蓝色只留给焦点环和 Agent。
- **想让人提意见、批准，请锁定插件打开对应界面**，不在面板里仿一个评论框或批准按钮。
- **悬停 125ms 过渡**，按下不做缩放。整行可点时，行本身就是按钮，用键盘 Tab 能走到，Enter 和空格都能触发。
- **长内容在面板里自己滚动**，不把整页撑长。滚动区上下不加阴影，滚到尽头不带动外层。

## 在手机上

主区宽度不到 600 时，项目页一次只放一样东西，面板不再常驻在两边：

- **对话是主体**，整页就是项目的那一段对话。
- **流程从输入框上方的进度入口拉起**：那一行写当前阶段和状态（「制作 · 待评审」），点开是一张抽屉，里面是流程面板。
- **产物在产物面板里看**，从底部拉起，默认占屏幕 80% 高；**意见在意见抽屉里看**，盖在产物上，系统返回先收抽屉。

所以面板要能放进抽屉：不依赖固定的宽高，在 390 宽下不横向滚动；悬停才出的动作在触屏上一直显示，或者放进长按菜单；整行可点的行至少 44 高。

## 样式

- 只用 Band Design 的 CSS 变量，不写死颜色；浅色、深色自动跟着变。
- 有组件就用组件：面板头 `PaneHeader`，按钮 `Button`，分段 `SegmentedControl`，搜索 `SearchField`，空状态 `Empty`，读不到 `ErrorNote`，加载 `Skeleton`、`Pending`。不装 React 的插件用对应的类（`.btn`、`.field`、`.seg`、`.tabs`、`.checkbox`），不自己画按钮和输入框。
- 自己的类名带插件名前缀，每条规则的选择器最多一个类，状态写进 `:where()`。
- **琥珀色只表示「需要你」**：未关闭意见的计数、等你批的那一条。面板里想强调什么，用字重和位置。
