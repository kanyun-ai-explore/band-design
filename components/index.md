# 组件

表单控件、按钮、分段与标签页全部由 Band Design 画，不留浏览器默认样式。每个控件都有悬停、键盘焦点（Agent 蓝：按钮类是隔开一道的外环，分段与标签页贴边一圈，输入框是晕开的圈）、禁用、出错几种状态，深色模式跟着令牌切。用 Tab 键走一遍试试。

## 选择

复选框挑几项，单选在几个选项里挑一个，开关是拨了就生效的一项设置。整行文字都能点。

<DesignDemo demo="toggles" label="复选框、单选与开关" />

## 输入

单独的输入框画一圈；在已经有边框的容器里（评论弹层、发送框）不画。出错时是红圈，并且写清缺什么。

<DesignDemo demo="inputs" label="输入框与下拉" />

## 切换与按钮

分段用来切范围，标签页用来切视图，栏头用不带底槽的标签页。主按钮是墨色，一屏只放一个。

<DesignDemo demo="switchers" label="分段、标签页与按钮" />

## 逐个看

每个组件一页，结构一样：全部状态的真控件 → 变体与构成 → 状态怎么变、为什么 → 键盘 → 要与不要 → 代码。尺寸是从渲染出来的控件上量的，和 CSS 对得上。

| 组件 | 类名 | 用来 |
|---|---|---|
| [按钮](./button.md) | `.btn` `.iconbtn` | 点下去马上发生一件事 |
| [输入框](./field.md) | `.field` | 写一段文字；表单里的下拉 |
| [工具栏下拉](./select.md) | `.select` | 工具栏里切换一个值 |
| [分段](./seg.md) | `.seg` | 在两三个范围之间切换 |
| [标签页](./tabs.md) | `.tabs` | 在同一位置切换几种视图 |
| [复选框](./checkbox.md) | `.checkbox` `.choice` | 挑几项；要等保存才生效的设置 |
| [单选](./radio.md) | `.radio` | 在摊开的几项里挑一个 |
| [开关](./switch.md) | `.switch` | 拨了马上生效的一项设置 |
| [状态标签与标签](./chip.md) | `.chip` `.tag` | 说状态；给东西归类 |
| [头像](./avatar.md) | `.av` | 认出是谁：人或 Agent |
| [弹层](./popover.md) | `.pop` | 贴着元素的一小块：评论框、菜单 |

Band 自己的几个组件：

| 组件 | 类名 | 用来 |
|---|---|---|
| [意见卡与回执](./thread.md) | `.thread` `.receipt` | 一条意见从提出到解决；Agent 交回的改动说明 |
| [意见编号](./pin.md) | `.pin` | 产物上标出哪一处有意见 |
| [发送框](./composer.md) | `.composer` `.mention` `.at` | 把一句话交给 Agent 或成员 |
| [状态符号](../foundations/glyphs.md) | `.glyph` | 一行最右边的 16px 符号：需要你、工作中、有新结果 |
| [列表行](./rows.md) | `.srow` `.ib` | 侧栏里的项目、首页的待办事项 |
| [队列](./queue.md) | `.qlist` `.qitem` | 交给 Agent、还在等的事 |
| [回合轨迹](./agent-trace.md) | `AgentTrace` | 一回合 Agent 做了什么：步骤、流水、等门禁、去哪重试 |
| [可搜索选择](./combobox.md) | `Combobox` | 在一长串候选里搜着挑一个或几个 |
| [标签输入](./tag-input.md) | `TagInput` | 敲一串自由标签，粘贴自动拆开 |
| [人员选择器](./person-picker.md) | `PersonPicker` | 按组织关系选人：搜人、按部门进入、勾整个部门 |
| [分组筛选](./filter-menu.md) | `FilterMenu` | 按几个维度筛一张列表，带计数 |
| [Toast](./toast.md) | `toast()` | 一次性回执：做完了、没做成、还在做 |
| [空状态与加载](./empty.md) | `.rest` `.tuning` | 一块地方没内容、或还在路上 |
| [表单](./form.md) | React：`SettingsForm` `SettingsField` | 设置里的表单：字段行、三档保存反馈、离开与危险操作确认 |
| [徽标](./badge.md) | `.badge` | 数字或一个点，挂在别的东西旁边 |
| [卡片](./surface.md) | `.surface` | 一块有边的内容面 |
| [分隔线](./divider.md) | `.divider` | 分开相邻的两块内容 |
| [按键](./kbd.md) | `.kbd` | 展示快捷键的键帽 |
| [表格](./tbl.md) | `table.tbl`（只认 table 元素） `.tbl-wrap` | 行列整齐的数据 |
| [定比例框](./ratio.md) | `.ratio` | 固定宽高比的内容框 |
| [进度条](./progress.md) | `.progress` | 一件事做到哪里 |
| [用量条](./usage.md) | `.usage` | 有上限的东西用了多少 |
| [链接](./link.md) | `.link` | 正文里去往别处 |
| [面包屑](./crumbs.md) | `.crumbs` | 现在在哪一层 |

## 用 React 写插件

上面这些类是样式层，插件可以直接写。用 React 写时，`band-design` 还有一层只由 props 驱动的组件（头像、状态符号、提示、面板头、工坊 icon 与标志，以及可搜索选择、标签输入、分组筛选、Toast），画法与状态和这里一致，活的示例在 [React 组件](./react.md)。
