# 骨架屏

等待数据返回或页面切换时的占位组件族，涵盖基础几何块 `Skeleton`、常用组合件 `SkeletonLines` / `SkeletonListItem`、无障碍包裹器 `SkeletonRegion`、200ms 延迟守卫 `Pending`、通用形态占位 `PlaceholderSkeleton` 以及整页布局快照骨架 `PageHeadSkeleton` / `SlotPlaceholder` / `LayoutSkeleton`。

<ReactStage demo="skeletons" label="Skeleton 全家桶：几何块、Pending 延迟守卫、形态占位与整页布局骨架" />

## 构成

- 基础原语 `Skeleton`：支持四种几何形状 `shape`——`line`（文本行，默认）、`block`（区块/卡片）、`pill`（胶囊标签）与 `avatar`（圆形头像），可指定 `width` 与 `height`。
- 常用组合：`SkeletonLines` 渲染多行渐变宽度文本占位；`SkeletonListItem` 渲染「可选头像 + 多行文字」的典型列表行占位。
- 无障碍区域 `SkeletonRegion`：以 `<output aria-busy="true">` 包裹视觉骨架，并通过 `.sr-only` 通知读屏当前加载文案（`label`），避免逐块朗读空白占位。
- 延迟防闪烁 `Pending`：默认延迟 200ms（`SKELETON_DELAY_MS`）才显现骨架，等待不足 200ms 时使用不可见的 `.band-skel-hold` 占住空间避免页面跳动；一旦显现，可通过 `minVisible` 保持最短停留时间防止一闪而过。
- 形态占位 `PlaceholderSkeleton`：按区域内容类型提供 `lines`、`list`、`media`、`form` 四种预设，默认启用延迟防闪烁（可传 `delayed={false}` 立即显示）。
- 整页布局骨架：`PageHeadSkeleton` 占位标准页头，`SlotPlaceholder` 按插槽形状（`SlotShape`）渲染区域占位，`LayoutSkeleton` 消费页面布局快照（`LayoutSnapshot` / `presetLayoutSnapshot`）在首屏切页时还原与真实页面一致的分栏结构。

## 状态

| 状态 | 表现 |
|---|---|
| 200ms 内快速返回 | `Pending` 不显示骨架块，直接呈现真实内容，零闪烁 |
| 超过 200ms 等待 | 展示与目标内容同形的柔和呼吸骨架，并向读屏播报 `label` |
| 减少动态（`prefers-reduced-motion`） | 自动关闭呼吸扫光动画，保持静态浅灰占位 |
| 加载完成 | 平滑替换为真实内容，移除 `aria-busy` |

## 键盘

骨架屏本身为只读加载占位，不进入 Tab 焦点顺序；当真实内容就绪后，页面按正常文档流顺序恢复键盘导航。切勿在骨架块上绑定点击或聚焦事件。

## 何时用 / 何时不用

- 用：已知目标内容结构（列表、卡片、表单、整页分栏）的首次加载或切页等待，用同形占位减少布局跳动。
- 不用：按钮或单行操作提交后的瞬时状态（使用按钮自身的加载文案或 [状态符号](./glyph.md)）；不确定形状且正在进行的多步 AI 执行过程（使用 [正在运行](./agent-run.md) 或 [回合轨迹](./agent-trace.md)）；数据读取失败后的提示（使用 [出错提示](./error-note.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 用 `Pending` 包裹异步区块，让 200ms 内完成的请求不闪骨架 | 请求刚发出就无条件闪一下全屏骨架 |
| 为每块骨架区域提供清晰的 `label`（如「正在加载项目列表」） | 用大量无语义 `<div>` 堆砌占位而忽略读屏提示 |
| 骨架几何轮廓与真实内容高度贴近（列表用 `list`，表单用 `form`） | 所有页面千篇一律只放三行横条 |

## 代码

```tsx
import {
  LayoutSkeleton,
  PageHeadSkeleton,
  Pending,
  PlaceholderSkeleton,
  Skeleton,
  SkeletonLines,
  SkeletonListItem,
  SkeletonRegion,
  SlotPlaceholder,
  presetLayoutSnapshot,
} from "band-design";

// 异步内容防闪烁守卫
<Pending
  pending={isLoading}
  label="正在读取项目列表…"
  fallback={
    <SkeletonRegion label="正在读取项目列表…">
      <SkeletonListItem avatar lines={2} />
      <SkeletonListItem avatar lines={2} />
    </SkeletonRegion>
  }
>
  <ProjectList items={projects} />
</Pending>

// 通用形态占位与整页布局骨架
<PlaceholderSkeleton shape="form" label="正在读取配置表单…" />
<SkeletonRegion label="正在加载页面…">
  <LayoutSkeleton snapshot={presetLayoutSnapshot("flow")} />
</SkeletonRegion>
```
