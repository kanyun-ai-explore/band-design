# 回合条与计划清单

紧贴发送框上沿的单行进度条 `TurnStrip` 与配套展开计划清单 `PlanList`，用于常驻展示当前项目阶段、回合进展、排队数量与快捷操作（停止、重试），并在需要时向上展开完整阶段计划或原地确认停止。

<ReactStage demo="turn-strips" label="TurnStrip（含原地停止确认与失败态）与展开的 PlanList" />

## 构成

- `TurnStrip` 收起行（固定顺序）：状态符号 `glyph`（`working` / `queued` / `failed` / `done` / `idle`）→ 主文案 `text`（支持 `prioritizedPrefix` 在窄屏优先保留前缀）+ 灰字补充 `sub`（`narrow` 时隐藏）→ 步骤进度小段 `progress` → 用时 `time`（`warn` 时琥珀色）→ 排队徽标 `badge` → 展开箭头（仅在提供 `onOpenChange` 与 `children` 时显示）→ 右侧 `action` 与 `menu`。
- 原地确认（`confirm`）：需要轻确认（如停止运行中的回合）时传入 `confirm`，整行原地替换为确认条，避免额外弹出遮罩弹窗打断上下文。
- `PlanList`：置于 `TurnStrip` 展开区内的有序阶段清单 `<ol>`，每项展示状态点（`ok` / `run` / `wait` / `bad` / `todo`）、阶段名 `name`、右侧元信息 `meta` 与可选 `trailing`；在当前阶段 `current` 下方嵌套当前回合的步骤列表 `steps`。

## 状态

| 状态 | 表现 |
|---|---|
| 可展开 / 静态 | 提供 `onOpenChange` 与 `children` 时主区为 `<button aria-expanded>`；否则渲染静态 `<div data-static>` 且不画展开箭头 |
| 展开 | 向上平滑展开 `PlanList` 或自定义内容，下方发送框位置保持稳定 |
| 原地确认 | 传入 `confirm` 整行切换为确认操作条 |
| 失败 / 告警 | `glyph="failed"` 与 `warn` 突出显示失败原因与重试入口 |

## 键盘

| 键 | 作用 |
|---|---|
| Tab / Shift + Tab | 依次聚焦回合条展开按钮、右侧快捷操作按钮及展开后的计划阶段行 |
| Enter / 空格 | 展开/收起回合条，或触发点击某个计划阶段（`onPick`） |
| Esc | 在展开状态下收起面板并将焦点交回回合条主按钮（经 `withImeGuard` 保护，且尊重子菜单优先处理） |

## 何时用 / 何时不用

- 用：贴在 [发送框](./composer.md) 上沿，常驻汇报当前回合与排队状态，并提供向上展开的阶段计划视图。
- 不用：嵌入对话消息流末尾的详细单回合状态与日志块（用 [AgentRun](./agent-run.md) 或 [AgentTrace](./agent-trace.md)）；独立页面顶部或项目卡里的纯视觉进度条（用 [阶段进度条](./stage-track.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 回合条内的辅助按钮统一使用 `btn sm ghost`，关键确认加 `data-ink` | 在细长的回合条内塞入带边框或高饱和背景的大按钮 |
| 窄屏场景传入 `prioritizedPrefix` 与 `narrow`，避免核心状态词被截断 | 在窄屏同时展示冗长副标题导致右侧按钮被挤出视口 |
| 轻确认动作使用 `confirm` 原地替换 | 每次点击「停止」都强行弹出整页模态弹窗 |

## 代码

```tsx
import { PlanList, TurnStrip, type PlanStage } from "band-design";

const stages: PlanStage[] = [
  { id: "brief", name: "需求梳理", mark: "ok", meta: "已通过" },
  { id: "storyboard", name: "分镜制作", mark: "run", meta: "运行中" },
  { id: "review", name: "成片评审", mark: "todo", meta: "未开始" },
];

<TurnStrip
  glyph="working"
  text="正在生成分镜"
  sub="2/3"
  progress={{ total: 3, at: 1 }}
  time="01:18"
  badge="排队 1"
  open={open}
  onOpenChange={setOpen}
  action={<button type="button" className="btn sm ghost" onClick={askStop}>停止</button>}
>
  <PlanList
    stages={stages}
    current={1}
    steps={{ list: ["读取参考素材", "绘制分镜草图", "打包交付预览"], at: 1 }}
    onPick={(stageId) => focusStage(stageId)}
  />
</TurnStrip>
```
