# 版本翻页

在产物的多个历史版本之间快速切换的翻页控件 `VersionPager`，提供上一版/下一版步进、当前版本标识、一键返回最新版以及历史版本列表入口。

<ReactStage demo="version-pagers" label="VersionPager：默认模式与紧凑工具栏模式" />

## 构成

- 步进按钮：左/右箭头按钮分别切换至上一版与下一版，在首版（`index === 1`）或末版（`index === count`）自动禁用对应方向。
- 版本标签：通过 `describe(index)` 格式化当前版本名（默认 `v1`、`v2`…），可选展示总数（`showCount`，默认开启）。
- 返回最新（`latest`）：当浏览旧版本时提供一键跳回最新版的快捷入口。
- 历史入口（`onHistory`）：提供打开完整版本历史弹层的触发点，回调传入当前锚点元素便于定位 [弹层](./popover.md)。
- 单版静默隐藏：当 `count < 2` 时直接返回 `null`，避免只有 1 个版本时出现无意义的翻页控件。

## 状态

| 状态 | 表现 |
|---|---|
| 位于最新版 | 下一版按钮禁用，不显示「非最新」提示 |
| 浏览历史版本 | 展示 `latest` 跳回按钮；在 `compact` 模式下标注「· 非最新」 |
| 紧凑模式（`compact`） | 适合嵌入查看器工具栏：版本文字本身即为历史列表触发按钮，减少控件宽度 |
| 读屏播报 | 内置 `<output aria-live="polite">` 在版本切换后礼貌播报当前版本号 |

## 键盘

| 键 | 作用 |
|---|---|
| ← / →（焦点在翻页组内） | 切换到上一版或下一版；输入法组字期间自动屏蔽（`withImeGuard`） |
| Tab / Shift + Tab | 在步进按钮、返回最新按钮与历史记录按钮间移动 |
| Enter、空格 | 触发当前聚焦按钮 |

## 何时用 / 何时不用

- 用：在有序递增的产物版本（`v1` 到 `vN`）之间按顺序翻阅、对比，并需要随时回到最新版或展开版本列表的场景。
- 不用：切换同级功能视图（用 [标签页](./tabs.md)）；在 2–4 个数据范围之间筛选（用 [分段](./seg.md)）；带页码跳转的多页表格分页。

## 要与不要

| 要 | 不要 |
|---|---|
| 传入 1 起始的 `index` 与 `count`，与视觉版本号保持一致 | 传入 0 起始索引导致边界按钮状态错位 |
| 浏览旧版本时通过 `latest` 提供明确的一键返回路径 | 让用户在查看旧版本时必须连续点击多次才能回到最新 |
| 工具栏空间紧张时启用 `compact` | 手动缩窄按钮或隐藏版本文字导致失去位置感 |

## 代码

```tsx
import { VersionPager } from "band-design";

<VersionPager
  label="产物版本"
  count={totalVersions}
  index={currentVersion}
  onChange={setCurrentVersion}
  describe={(i) => `v${i}`}
  latest={
    currentVersion < totalVersions
      ? { label: "回到最新", onSelect: () => setCurrentVersion(totalVersions) }
      : undefined
  }
  onHistory={(anchor) => openHistoryPopover(anchor)}
/>

{/* 嵌入查看器工具栏的紧凑模式 */}
<VersionPager
  label="产物版本"
  compact
  count={totalVersions}
  index={currentVersion}
  onChange={setCurrentVersion}
  onHistory={(anchor) => openHistoryPopover(anchor)}
/>
```
