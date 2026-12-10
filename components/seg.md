# 分段

在两三个范围之间切换，切了马上生效，看的是同一份东西的不同部分：「全部 / 未关闭 / 我的」。

<Specimen set="seg" label="分段的状态" />

格子里的状态加在第二段（未选中的那段）上；第一段是选中态。

React 场景直接使用 `band-design` 的 `SegmentedControl`：自带弹簧滑块指示器（`--eighth` 与 `--ease-spring`），支持文字档、`display="icon"` 图标档、`size="sm"` 紧凑档与单项禁用。

<ReactStage demo="segmented-controls" label="SegmentedControl：文字、图标、紧凑与禁用" />

## 构成

- 槽：`--fill-2` 底，内边距 2，圆角 9。
- 每段：内边距 3 / 12，圆角 7，字号 `--fs-ui`，`--muted` 色。
- 选中的一段：白底、墨色、字重 500、一层很浅的投影，像从槽里浮起来的一块。

## 状态

| 状态 | 怎么变 |
|---|---|
| 悬停 | 字从 `--muted` 变成墨色，底不变 |
| 选中 | 白底浮起，字加粗 |
| 键盘焦点 | 2px Agent 蓝的环，贴着这一段 |
| 禁用 | 透明度 .42 |

## 分段还是标签页

| 分段 | [标签页](./tabs.md) |
|---|---|
| 切的是**范围**：同一张列表筛一下 | 切的是**视图**：预览和代码是两样东西 |
| 用 `aria-pressed` | 用 `role="tab"` 与 `aria-selected` |
| 每段都在 Tab 顺序里 | 只有选中的那页在 Tab 顺序里，方向键切换 |

## 键盘

| 键 | 作用 |
|---|---|
| Tab | 在原生 `.seg` 按钮组中依次移动；在 `SegmentedControl` 中作为一个单选组进入与离开 |
| ← →、Home、End | 在 `SegmentedControl` 中切换选项并自动跳过禁用项 |
| Enter、空格 | 选中当前分段 |

## 行为

下表每一行对应 `seg.test.tsx` 里的一条用例，顺序一致；用例渲染的就是本页预览台上的那份 HTML，在 jsdom 里按键、点击。jsdom 不画样式，焦点环与动效不在这里测。把 ``<button>`` 换成 `<div>` 后这些用例会变红。

| 场景 | 行为 | 测试 |
|---|---|---|
| 读屏 | 一组按钮，组名来自 `aria-label`；选中的那段 `aria-pressed="true"`，其余为 `false` | 「读屏：一组按钮，组名是「范围」，选中的那段 aria-pressed 为真」 |
| Tab | 在各段之间依次移动，每段都在 Tab 顺序里（和标签页不同，不做「只停选中那一段」） | 「Tab 在各段之间依次移动，每段都在 Tab 顺序里」 |
| Enter | 选中当前这一段（触发它的点击） | 「Enter 选中当前这一段」 |
| 空格 | 同上 | 「空格选中当前这一段」 |
| 禁用 | 那一段拿不到焦点，点了没有反应，Tab 直接跳过 | 「禁用的那一段跳过：拿不到焦点，点了没有反应」 |

类名只管样式：点了以后哪一段 `aria-pressed` 为真，由插件自己改。

## 何时用 / 何时不用

- 用：在两三个范围之间切换，切了马上生效，看的是同一份东西的不同部分。
- 不用：切的是不同的视图（用 [标签页](./tabs.md)）；选项多或会变（用 [工具栏下拉](./select.md)）；表单里的互斥选择（用 [单选](./radio.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 2–4 段，每段一两个词 | 六段，或者段里写一句话 |
| 段的宽度跟字走 | 硬拉成等宽，短词两边留一大块空 |
| 一个范围能清空时，留一个「全部」 | 什么都不选的状态 |

## 代码

```tsx
import { Icon, SegmentedControl } from "band-design";
import { LayoutGrid, List } from "lucide-react";

<SegmentedControl
  label="范围"
  value={scope}
  onChange={setScope}
  options={[
    { value: "all", label: "全部" },
    { value: "mine", label: "我的" },
    { value: "shared", label: "团队共享" },
  ]}
/>

<SegmentedControl
  label="视图"
  display="icon"
  size="sm"
  value={view}
  onChange={setView}
  options={[
    { value: "grid", label: "卡片视图", icon: <Icon icon={LayoutGrid} /> },
    { value: "list", label: "列表视图", icon: <Icon icon={List} /> },
  ]}
/>
```

静态 HTML 或自定义宿主使用 `.seg` 类名：

```html
<div class="seg" role="group" aria-label="范围">
  <button type="button" aria-pressed="true">全部</button>
  <button type="button" aria-pressed="false">未关闭</button>
  <button type="button" aria-pressed="false">我的</button>
</div>
```
