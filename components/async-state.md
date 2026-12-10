# 异步状态容器

统一封装数据面板的加载中、空态、读取失败与就绪四态切换，避免各页面重复拼装骨架与错误提示。

## 何时用 / 何时不用

- 用：任意远程加载数据的列表、详情区或插件面板，需要规范呈现 `loading` / `empty` / `error` / `ready` 四种状态。
- 不用：只需要画局部骨架占位（直接用 [骨架屏](./skeleton.md)）；只需要在表单底部贴一行错误（直接用 [错误提示](./error-note.md)）。

## 看一看

<ReactStage demo="async-states" label="异步状态容器：四态实时切换演示" />
<ReactStage demo="async-states" label="异步状态容器（390）" narrow />

- `loading` 复用 `SkeletonRegion` 与 `SkeletonLines`（也支持 `loadingFallback` 自定义布局骨架）。
- `error` 直接复用全站统一的 `ErrorNote` 与行尾「重试」按钮；`ready` 无额外外框直接渲染正文。

## 零件

| 零件 | 说明 |
|---|---|
| 加载态 | 读屏提示 + 默认文字骨架或自定义 `loadingFallback` |
| 空态 | 标题、说明与可选 `emptyAction` 引导按钮 |
| 错误态 | 原生 `ErrorNote` + 可选 `onRetry` 重试按钮 |

## 行为

| 状态 | 行为 |
|---|---|
| 四态切换 | 由 `status` 唯一决定当前渲染分支，零额外包裹边框 |
| 重试回调 | `status="error"` 且传入 `onRetry` 时自动带 `role="alert"` 与「重试」按钮 |

## 响应式

四种状态均按父容器宽度自然流式排版，在 390px 窄屏无横向溢出。

## 代码

```tsx
import { AsyncState } from "band-design";

<AsyncState
  status={status}
  emptyTitle="尚无评审记录"
  emptyDescription="发起一次评审后会出现在这里。"
  errorMessage="无法读取评审记录"
  onRetry={reload}
>
  <ReviewList items={items} />
</AsyncState>
```
