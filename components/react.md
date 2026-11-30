# React 组件

`band-design` 里不读宿主数据的那一层：只由 props 决定画什么，不 import `ctx`、不发请求。写视图插件时直接用它们，画出来的和产品里一模一样——下面每一块都是真的 React 组件，跑在隔开的 shadow DOM 里，样式就是包里随模块注入的那一份。

读 `ctx` 的组件（发送框 `PromptInput`、状态消息 `StatusMessage`、审核中心、用量页）不在这一页：它们演的是与宿主的状态机，不是外观；要试它们，用 `band dev` 起的本地宿主。

## 头像

人的底色按成员顺序取，同一个项目里同一个人永远同一种颜色；Agent 画符头，工坊自己定义的 Agent 画它的乐器。

<ReactStage demo="avatars" label="头像：成员、尺寸与 Agent" />

`size` 有 `md`（24，成员列表）、`sm`（20，意见卡与动态流，缺省）、`xs`（16，行内）。`order` 传 `memberOrder(members)`，旁边的文字已经写了名字就把 `decorative` 打开，读屏不再念一遍。

## 状态符号

一行最右边一个 16px 符号，同一个符号在任何位置含义相同；含义由同一行的文字说清，符号本身读屏跳过。

<ReactStage demo="glyphs" label="状态符号：七种状态与后台点" />

## 提示与面板头

读数据失败只走一个出口：一条提示，后面跟「重试」；不是错误的一句说明不抢眼。面板的标题在左，筛选与按钮在右。

<ReactStage demo="notes" label="提示与面板头" />

## 工坊 icon

小号只画乐器，48 及以上是带流派名的完整版；图标认不出时退回标志简版。

<ReactStage demo="icons" label="工坊 icon：简版与完整版" />

## 标志

简版给头像位与图标，字标给页头。都是装饰性的，名字由旁边的文字给出。

<ReactStage demo="marks" label="Band 标志：简版与字标" />

## 何时用 / 何时不用

- 用：写视图插件时直接用不读宿主数据的展示件：头像、状态符号、提示与面板头、工坊 icon、标志。
- 不用：读 `ctx` 的组件（如发送框 `PromptInput`，见 [发送框](./composer.md)）；设置与表单（用 [表单](./form.md) 的 `Settings*`）；自己再画一套同样的展示件。

## 代码

```tsx
import { Avatar, memberOrder } from "band-design";

<Avatar id={m.actor.id} name={m.displayName} order={memberOrder(members)} decorative />
```

组件、函数、类型一律从 `band-design` 引，不写子路径。
