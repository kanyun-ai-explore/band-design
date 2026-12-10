# 行内编辑文本

常态保持素净纯文本，点击或按回车原地切换为标准输入框 `.field`，保存后自动还原为文本，适合项目标题、文档名或分组名快速改名。

## 何时用 / 何时不用

- 用：标题、卡片名、章节名等极少量字段需要就地点击改名，不必为此弹出对话框或切换整页编辑态。
- 不用：常规表单里的多字段录入（用 [输入框](./field.md) 或 [设置表单](./form.md)）；需要 Markdown 富文本撰写（用 [Markdown](./markdown.md)）。

## 看一看

<ReactStage demo="editable-texts" label="行内编辑文本：点击即改、回车提交、Esc 取消与禁用态" />
<ReactStage demo="editable-texts" label="行内编辑文本（390）" narrow />

- 展示态无边框、无下划线，悬停或聚焦时轻铺 `--fill` 并浮现编辑图标（触屏设备上图标常驻可见）；编辑态直接复用 Band Design `.field`。
- 键盘提交与取消经 `withImeGuard` 保护中文输入法选词，不会在拼字按回车时误提交。

## 零件

| 零件 | 说明 |
|---|---|
| 展示按钮 | 原生 `<button>` 展示当前文字与悬停编辑图标，禁用态遵循 `.42` 透明度 |
| 编辑输入框 | 复用 `.field`，进入编辑自动聚焦并全选当前文字 |

## 行为

| 状态 | 行为 |
|---|---|
| 提交 | 按 `Enter` 或失焦时裁剪首尾空白，内容有变化即回调 `onCommit`；默认不允许提交空串（可设 `allowEmpty`） |
| 取消 | 按 `Escape` 放弃修改、退出编辑并把焦点交回展示按钮 |

## 响应式

长文本自然折行（`overflow-wrap: anywhere`），触屏下最小点击高度升至 36px 且编辑图标常驻可见。

## 代码

```tsx
import { EditableText } from "band-design";

<EditableText
  value="春季发布说明"
  ariaLabel="文档标题"
  onCommit={(next) => console.log("新标题：", next)}
/>
```
