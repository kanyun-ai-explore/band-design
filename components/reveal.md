# 展开过渡容器

按需平滑展开与收起局部内容的受控容器 `Reveal`。它不自带触发按钮，由外部控件（单选、开关、摘要条）通过 `open` 与 `id` 控制，内置平滑网格高度过渡、收起态 `inert` 隔离与焦点安全归还，避免各页面重复手写易漏焦点的 CSS 折叠。

<ReactStage demo="reveals" label="Reveal：平滑展开过渡、收起 inert 跳过与焦点自动归还" />

## 构成

- 外层网格容器（`.band-reveal`）：通过 `grid-template-rows: 0fr` 与 `1fr` 实现不依赖固定像素高度的平滑过渡（进场 `--ease`，退场 `--ease-exit`）。
- 内层内容区（`.band-reveal-in`）：收起及过渡期间裁切溢出；展开过渡完成（或 `prefers-reduced-motion: reduce` / 初始 `open={true}` 时立即）标记 `is-settled` 并切换 `overflow: visible`，确保内部下拉菜单与焦点环不被裁切。
- 无障碍触发关联：调用方在触发控件上声明 `aria-controls={id}` 与 `aria-expanded={open}`，与 `Reveal` 的 `id` 对应。

## 状态

| 状态 | 表现 |
|---|---|
| `open={false}` | 高度收起为 0，内层自动设置 `inert`（不进 Tab 顺序、读屏跳过） |
| `open={true}`（过渡中） | 平滑展开并临时裁切溢出内容，移除 `inert` |
| `open={true}`（已停稳 `is-settled`） | `overflow: visible`，内部浮层、下拉与焦点环完整显示 |
| 收起时焦点在内部 | 在施加 `inert` 前先归还焦点，优先级：`[aria-controls]` 匹配触发器 → 展开前记录的 `opener` → 容器自身临时 `tabIndex=-1`（防焦点落回 `body`） |

## 键盘

| 键 | 作用 |
|---|---|
| Tab / Shift + Tab | 收起时直接跳过整个 `Reveal` 区域；展开后按正常顺序进入内部控件 |
| 触发器切换收起 | 若当前焦点位于即将收起的区域内部，焦点自动安全回到触发控件 |

## 何时用 / 何时不用

- 用：表单条件项（如选中某单选后展开补充输入框）、通知明细展开等局部渐进披露，且需要平滑高度动画与严格的焦点管理。
- 不用：自带标题栏、动作标签与已处理撤销态的待办展开（用 [事项卡](./item-card.md)）；脱离文档流的悬浮面板（用 [弹层](./popover.md)、[弹窗](./dialog.md) 或 [底部抽屉](./sheet.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 放进带 `gap` 的父容器时，将 `Reveal` 与其前一项包在一起避免收起态留下多余空隙 | 直接作为带大 `gap` 容器的独立子项导致收起时出现双倍间距 |
| 始终将触发控件的 `aria-controls` 指向 `Reveal` 的 `id` | 用 `display: none` 或手写 `max-height` 过渡替代导致焦点丢失或下拉被裁切 |
| 让内部保持标准交互控件，由 `Reveal` 统一管理 `inert` | 手动逐个给内部输入框写 `disabled` 来模拟收起屏蔽 |

## 代码

```tsx
import { Reveal } from "band-design";

<div>
  <label className="choice">
    <input
      type="radio"
      className="radio"
      checked={visibility === "picked"}
      aria-controls="member-picker-reveal"
      aria-expanded={visibility === "picked"}
      onChange={() => setVisibility("picked")}
    />
    指定成员可见
  </label>

  <Reveal open={visibility === "picked"} id="member-picker-reveal">
    <input className="field" aria-label="允许查看的成员" value={members} onChange={onChange} />
  </Reveal>
</div>
```
