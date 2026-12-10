# 集合页

对象集合页的标准骨架 `CollectionPage`，组合 [页头](./app-header.md)、顶部辅助区、左侧作用域/批量工具栏与右侧固定控制组（搜索、筛选、视图切换），避免各业务列表页重复拼接布局与响应式折行。

<ReactStage demo="collection-pages" label="CollectionPage：范围切换、搜索、筛选、视图与批量模式" />
<ReactStage demo="collection-pages" label="CollectionPage（390）" narrow />

## 构成

- 外层容器：默认渲染 `<main class="band-collection">` 与内置页头；嵌入自带头部的容器（如弹窗资料库）时传 `bare`，改用 `<div>` 且隐藏页头，仅保留工具栏与内容区。
- 页头区：内置 `AppHeader`（默认启用 `keepCrumbRow` 保持跨集合页基线对齐），支持 `crumbs`、`title`、`desc`、`actions`。
- 顶部插入区（`beforeToolbar`）：位于页头与工具栏之间，用于放置 [通知条](./notice-stack.md) 等跨列表提示。
- 工具栏左区（`toolbar`）：常规状态下放置范围 [分段](./seg.md) 或快捷筛选；进入批量选择时传入 `toolbarLabel`，容器自动带上 `role="toolbar"` 与无障碍名称。
- 工具栏右区（固定顺序）：依次为 [搜索框](./search-field.md)（`search`）、带计数角标的筛选触发按钮与 [弹层](./popover.md)（`filter`）、以及网格/列表双态视图切换（`view`）。

## 状态

| 状态 | 表现 |
|---|---|
| 常规浏览 | 工具栏左放范围切换，右放搜索、筛选与网格/列表切换 |
| 已启用筛选 | 筛选按钮显示当前生效条件数（`filter.count`），点击打开筛选弹层 |
| 批量操作 | 传入 `toolbarLabel` 与批量动作条，工具栏切换为 `role="toolbar"` |
| 窄屏（≤ 599px） | 自动隐藏 `desc`，搜索与筛选折叠到放大镜图标按钮后，展开时不产生横向滚动 |

## 键盘

| 键 | 作用 |
|---|---|
| Tab / Shift + Tab | 依次进入页头操作、左侧工具栏、搜索框、筛选按钮、视图切换与主体内容 |
| Esc | 收起展开的筛选弹层或窄屏搜索条，焦点返回对应触发按钮 |

## 何时用 / 何时不用

- 用：需要浏览、检索、筛选、切换视图或批量管理一组同类型对象（如项目、工坊、成员、素材集合）的页面。
- 不用：单对象详情页或纯标题页（直接使用 [页头](./app-header.md)）；左侧带固定分区导航的配置页（使用 [视图 · 设置](../views/settings.md)）；纯行级数据展示片段（使用 [行](./rows.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 保持右侧控制组固定为「搜索 → 筛选 → 视图」顺序 | 在不同列表页随意调换搜索、筛选与视图按钮的位置 |
| 弹窗或子区域内嵌时传入 `bare` | 在已有 `<main>` 内再嵌套默认 `<main>` 地标 |
| 批量模式提供 `toolbarLabel` 描述当前批量作用域 | 仅靠视觉高亮暗示批量模式而缺少语义标签 |

## 代码

```tsx
import { CollectionPage, Popover, SearchField, SegmentedControl } from "band-design";

<CollectionPage
  crumbs={[{ label: "工作台", href: "/" }]}
  title="项目"
  desc="按状态检索、筛选并切换网格或列表视图。"
  actions={<button type="button" className="btn primary">新建项目</button>}
  toolbar={
    <SegmentedControl
      label="项目范围"
      size="sm"
      value={scope}
      onChange={setScope}
      options={[
        { value: "all", label: "全部" },
        { value: "mine", label: "我负责的" },
      ]}
    />
  }
  search={
    <SearchField value={query} onChange={setQuery} label="搜索项目" placeholder="搜索项目" size="sm" />
  }
  searchActive={Boolean(query.trim())}
  onSearchClear={() => setQuery("")}
  filter={{
    count: activeFilterCount,
    open: filterOpen,
    onOpen: () => setFilterOpen((v) => !v),
    ref: filterBtnRef,
    popover: (
      <Popover open={filterOpen} onOpenChange={setFilterOpen} anchor={filterBtnRef.current} title="筛选条件" align="end">
        {/* 筛选表单 */}
      </Popover>
    ),
  }}
  view={{ value: view, onChange: setView }}
>
  {/* 网格或列表内容 */}
</CollectionPage>
```
