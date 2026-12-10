# 复制按钮

把剪贴板写入、「已复制」状态反馈与读屏播报收成一个无边框轻按钮，直接放入代码头、命令块、邀请链接或消息操作栏。

## 何时用 / 何时不用

- 用：需要一键复制一段代码、命令、标识符或链接，并给出清晰但不打断浏览的成功反馈。
- 不用：要执行提交、确认或跳转等通用动作（用 [按钮](./button.md)）；需要展开多个相关操作（用 [菜单](./menu.md)）。

## 看一看

<ReactStage demo="copy-buttons" label="复制按钮：纯图标态、带文案态与浅底 subtle 变体" />
<ReactStage demo="copy-buttons" label="复制按钮（390）" narrow />

- 默认 `ghost` 透明底，无边框；复制成功后保持中性底（`--fill-2` / `--ink`）并切换勾选图标（遵循 [颜色](../foundations/color.md)，不用 `--ok` 表示一闪而过的反馈），同时通过 `aria-live="polite"` 向读屏播报「已复制」。
- 支持 `value` 传字符串或惰性函数 `() => string`，避免提前序列化大段文本。

## 零件

| 零件 | 说明 |
|---|---|
| 触发按钮 | 图标 + 可选文案，省略 `label` 时自动进入图标态并保留完整 `aria-label` 与 `title` |
| 状态播报节点 | 视觉隐藏的 `role="status"` 区域，成功时播报 `copiedLabel` |

## 行为

| 状态 | 行为 |
|---|---|
| 点击复制 | 优先调用 `navigator.clipboard.writeText`，不可用时降级为隐藏 `textarea` 复制；成功后保持 `resetMs`（默认 1500ms）后恢复 |
| 重复点击 | 重置计时器并再次写入剪贴板 |
| 失败 | 调用 `onError`，不切为「已复制」 |

## 响应式

保持最小高度 `--control-h-sm` 与不换行（`white-space: nowrap`），在窄屏工具栏中不会折行变形。

## 代码

```tsx
import { CopyButton } from "band-design";

<CopyButton value="pnpm --filter band-design test" label="复制命令" />
<CopyButton value="bd_live_9f2a" ariaLabel="复制令牌" variant="subtle" />
```
