# 页头

应用级标准页头 `AppHeader`，统一承载面包屑导航、页面标题、右侧操作区、说明文字与贴底标签栏，保证跨页面标题基线对齐、移动端自动折叠上级返回。

<ReactStage demo="app-headers" label="AppHeader：面包屑、图标位、操作区与贴底标签栏" />
<ReactStage demo="app-headers" label="AppHeader（390）" narrow />

## 构成

- 面包屑行（`crumbs`）：桌面端展示完整路径与当前页标题（`crumbTitle` 默认取 `title`）；移动端自动收敛为单行「‹ 上一层」返回链接。顶级页面传 `keepCrumbRow` 可保留占位行高，确保页间切换时标题位置不跳动。
- 标题行：左侧放置可选前置槽位 `lead`（图标、徽章等）与 `<h1>` 标题，右侧放置 `actions` 操作区（最多一个主按钮）。
- 说明行（`desc`）：标题下方一句简短说明，概括当前页面的范围或状态。
- 底部扩展区（`children`）：可选贴底放置 `.tabs.plain` 标签栏，共享底部分隔线。

## 状态

| 状态 | 表现 |
|---|---|
| 顶级页 | 无面包屑链接；传 `keepCrumbRow` 保留等高占位行以稳定标题位置 |
| 多级子页 | 展示完整面包屑路径，末项标记 `aria-current="page"` |
| 窄屏（≤ 599px） | 面包屑折叠为「‹ 上一层」单链接；操作区按需折行，不发生横向溢出 |

## 键盘

| 键 | 作用 |
|---|---|
| Tab / Shift + Tab | 依次经过面包屑链接、右侧操作按钮与底部标签栏 |
| Enter | 激活当前面包屑链接或操作按钮；按住修饰键（⌘/Ctrl/Shift/Alt）点击面包屑走浏览器默认新标签页打开 |

## 何时用 / 何时不用

- 用：整页视图的顶部标题区，需要统一的面包屑、主操作布局与贴底标签栏。
- 不用：对象集合列表页（直接使用包含页头与工具栏的 [集合页](./collection-page.md)）；设置分区的内部页头（使用 [表单](./form.md) 中的 `SettingsHead`）；右栏或抽屉内部的局部标题条（使用 [面板头](./pane-header.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 主操作放在右侧 `actions`，一页最多一个主按钮 | 在页头右侧并列塞入多个主按钮 |
| 使用 `crumbs` 数组传入路径，让组件统一处理窄屏折叠 | 自行手写 `<nav>` 面包屑覆盖样式 |
| 说明文字控制在一句以内，直述页面范围 | 在 `desc` 中堆砌多段长文或内嵌表单 |

## 代码

```tsx
import { AppHeader, Icon } from "band-design";
import { FolderOpen, Plus } from "lucide-react";

<AppHeader
  crumbs={[
    { label: "全部工坊", href: "/workshops", onClick: () => navigate("/workshops") },
    { label: "视觉工坊", href: "/workshops/visual", onClick: () => navigate("/workshops/visual") },
  ]}
  lead={<Icon icon={FolderOpen} size={20} />}
  title="春季新品发布"
  desc="汇总主视觉、落地页与宣传片交付物。"
  actions={
    <button type="button" className="btn primary" onClick={createTask}>
      <Icon icon={Plus} />
      新建任务
    </button>
  }
>
  <div className="tabs plain" role="tablist" aria-label="项目分区">
    <button type="button" role="tab" aria-selected="true">概览</button>
    <button type="button" role="tab" aria-selected="false">版本记录</button>
  </div>
</AppHeader>
```
