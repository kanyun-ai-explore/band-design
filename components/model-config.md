# 模型配置

面向多模态工坊的分步模型与费用归属配置组件族：触发按钮 `ModelConfigButton`、自适应外壳 `ModelConfigPanel`（桌面 `ModelConfigPopover` / 窄屏 `ModelConfigSheet`）与两层内容 `ModelConfig`，覆盖会话内调整（`me`）、项目默认（`project`）与单步重试/重新生成（`once`）三种作用域。

<ReactStage demo="model-configs" label="ModelConfigButton、ModelConfigPanel（桌面浮层/窄屏抽屉）与 once 单步模式" />

## 构成

- `ModelConfigButton`：常驻发送框工具栏的入口按钮，展示对话模型短名（`chatShort`）、付款方小标签（`keyTag`：「工坊」「项目」「个人」）与状态圆点（`edited` 强调点 / `warn` 琥珀点）；无可用对话配置时回退显示「模型配置」+ 琥珀点。
- `ModelConfigPanel`：按 `narrow` 自动在桌面宽浮层 `ModelConfigPopover`（`size="lg"`，第二层带返回按钮）与手机底部抽屉 `ModelConfigSheet`（4/5 高度吸附、可上拉全屏）间切换，关闭时自动将 `page` 重置为 `null`。
- `ModelConfig` 第一层（概览）：可选 `preset` 快速配置（推荐 / 质量优先 / 成本优先 / 自定义）、对话模型行（`chat`、`chatFrom` / `chatReason` / `chatThinking`）、各生成步骤行（`image` / `video` / `tts`，支持 `from` 来源层、`unavailableReason`、`locked`「工坊指定」、`edited`、`running`、`version`）、目录不可用提示（`catalogUnavailable`）与 `onReset`「恢复为项目默认」。
- `ModelConfig` 第二层（选模型）：生成步骤按 `sources` 分组并标明「费用：`payer`」；未配置凭据的来源展示说明与去处按钮（`unconfigured`）；同用途多未锁定步骤支持「同时用于」批量勾选；`once` 模式直接进入第二层并在底部展示 `actions` 确认按钮。对话第二层除费用承担与对话模型外，支持可选 `chatEffort` 思考强度五档分段控件（不设置 / 低 / 中 / 高 / 最高），传入后点选对话模型停留在第二层以便继续调整。

## 状态

| 状态 | 表现 |
|---|---|
| `scope="me"` | 两层可切换，支持快速配置与恢复为项目默认 |
| `scope="project"` | 项目默认配置，成员视图传 `readOnly` 隐藏快速配置并禁止推入第二层 |
| `scope="once"` | 单步重选，直接展示第二层列表与底部确认按钮，不显示「同时用于」 |
| 不可用 / 锁定 | 存在 `unavailableReason` 或 `chatReason` 时直接展示原因且不猜测来源层；`locked` 步骤标「工坊指定」且不可推入修改 |

## 键盘

| 键 | 作用 |
|---|---|
| Enter / 空格 | 在第一层推入对应步骤的第二层，或在第二层确认模型并返回第一层（`once` 模式停留在当前层等待点确认） |
| ↑ / ↓（第二层列表） | 在可用模型间切换单步选中且留在第二层（即使勾选「同时用于」也不立即退出） |
| 换层焦点 | 推入第二层时焦点自动落到当前选中项；返回第一层时焦点自动归还到触发它的步骤行 |
| Esc | 关闭浮层或抽屉，焦点归还触发按钮并重置 `page` |

## 何时用 / 何时不用

- 用：包含图像、视频或语音生成步骤的工坊，需要按步骤清晰呈现模型选择、版本策略与费用承担方时。
- 不用：仅单个纯文本选项的简单下拉选择（用 [可搜索选择](./combobox.md) 或 [菜单](./menu.md)）；全局凭据新增与校验页面（用 [表单](./form.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 按钮使用 `chatShort` 保持工具栏紧凑，并在 `summary` 与 `chatName` 提供完整读屏信息 | 在工具栏按钮上直接拼接冗长来源名与费用说明 |
| 存在 `unavailableReason` 时照实展示服务端原因且不传 `from` | 在配置不可用时自行猜测并渲染来源层 |
| 通过 `ModelConfigPanel` 统一管理桌面与窄屏形态 | 在业务页面分别手写弹窗与抽屉两套状态 |

## 代码

```tsx
import { ModelConfigButton, ModelConfigPanel, type ModelConfigStep } from "band-design";
import { useRef, useState } from "react";

function ModelConfigControl({ chat, steps, onPick }: { chat: ComposerModel; steps: ModelConfigStep[]; onPick: (ids: readonly string[], v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState<string | null>(null);
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <ModelConfigButton
        ref={anchorRef}
        chatName="Claude Sonnet"
        chatShort="Sonnet"
        keyTag="工坊"
        expanded={open}
        onClick={() => setOpen((v) => !v)}
      />
      <ModelConfigPanel
        open={open}
        onOpenChange={setOpen}
        anchor={anchorRef.current}
        scope="me"
        chat={chat}
        chatFrom={{ text: "工坊的 key" }}
        steps={steps}
        page={page}
        onPage={setPage}
        onPick={onPick}
      />
    </>
  );
}
```
