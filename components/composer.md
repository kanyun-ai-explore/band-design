# 发送框

把一句话交出去的地方：首页给 Agent 提需求、对话里发消息、意见里回复。它由 `band-design` 里的 `Composer` 画；内置 Markdown 预览切换的版本是 `PromptInput`；从外部文档平台导入参考快照的配套面板是 `ExternalImportPanel`。写插件的人直接用它们，不要自己拼一个。

<Specimen set="composer" label="发送框的状态" />

<ReactStage demo="composers" label="Composer：大框、回复、不能发" />
<ReactStage demo="composers" label="Composer（390）" narrow />

## PromptInput 与外部文档导入

- `PromptInput`：在 `Composer` 基础上自动接入 `useMarkdownPreview`，底栏自带「预览 / 编辑」切换按钮并支持 `⌘⇧P` / `Ctrl+Shift+P` 快捷键；不需要预览时传入 `noPreview`。
- `ExternalImportPanel`：发送框「+」菜单里「从外部文档导入」对应的面板，通过 `source` 回调读取连接状态与文档快照，不直接请求网络；支持「粘贴链接」与可选「浏览目录」双模式，窄屏带目录浏览时自动使用底部抽屉。

<ReactStage demo="prompt-inputs" label="PromptInput（Markdown 预览）与 ExternalImportPanel" />

## 构成

- `.composer`：`--panel` 底，圆角 20，一层浮起的投影 `--shadow-float`。首页上它是唯一一块闭合的形状，一眼就知道从哪里开始。
- 输入区：不画边框，字号 `--fs-lead`，内边距 14 / 18，随内容长高到 240 为止。
- 底栏 `.composer-bar`：左边是「+」（添加文件、来源、连接器）和「/ 能力」，中间空出来，右边是按键提示和发送键。
- 发送键 `.send`：32 的圆，墨色底。有字（或传入 `allowEmpty` 且非必填缺字）、能发、不在窄屏时画回车图标（`CornerDownLeft`，按回车就能发）；没字禁用、窄屏、Markdown 预览时画朝上的箭头（`ArrowUp`），禁用时是 `--fill-3` 底、`--muted` 图标。图标都是 lucide，经 `Icon` 画，不用字符。
- 在评论和回复里，发送键换成带字的小号主按钮（「发布」「回复」）。

## 状态

| 状态 | 怎么变 | 为什么 |
|---|---|---|
| 悬停 | 投影加深一档（`--shadow-float-hover`） | 只动投影，框不动 |
| 输入中 | 投影换成带 Agent 蓝的一圈（`--shadow-float-focus`） | 整个框都是输入区，焦点画在框上，而不是框里的文字区 |
| 没字 | 发送键禁用（传入 `allowEmpty` 且未受其他门禁限制时可发） | 空消息发出去没有意义 |
| 附件还在传 | 发送键里是一个进度圈，点一下取消「传完就发」 | 不让人以为卡住了 |
| 不能发 | 整个发送框换成一行说明：「你在这个项目里不能提意见，只能查看。」（`disabledReason`） | 不给一个点不动又不说原因的框 |

## @、# 与 /

- 打 `@` 弹出成员候选（`.mention`），人和 Agent 一起列。选中后正文里是一个提及块 `.at`：人是头像加名字，Agent 是蓝底等宽字的 `@Rondo`。
- 打 `#` 引用产物或意见，选中后在输入区下面加一个 `#` 开头的小标签，点 × 去掉。
- 在行首打 `/` 选能力，同样变成输入区下面的小标签。

<Specimen set="mention" label="@ 候选与正文里的提及" />

## 键盘

| 键 | 作用 |
|---|---|
| Enter | 发送（所有场景一致：首页、对话、评论、回复） |
| Shift + Enter | 换行 |
| ↑ ↓、Enter、Esc | 候选列表打开时：移动、选中、关掉列表 |
| ⌘/Ctrl + U | 添加文件 |

底栏右边的提示永远写当前这一个框的发送键，换了场景跟着换。

## 行为

下表每一行对应 `composer.test.tsx` 里的一条用例；用例渲染的是 `band-design` 里的真 `Composer`（受控，外面包一层 `useState`），在 jsdom 里打字、点击、按键。jsdom 不画样式，焦点环与动效不在这里测。

### 发送

| 动作 | 行为 | 测试 |
|---|---|---|
| 正文为空、也没有附件或引用 | 发送键禁用；能力与连接器本身不算内容 | 「空：正文为空、没有附件，发送键禁用；有字就能发」 |
| 发送成功 | 清空草稿 | 「发送成功：清空草稿」 |
| `onSubmit` 抛错 | 错误写在框上方，草稿与附件原样保留 | 「onSubmit 抛错：错误写在框上方，草稿原样保留」 |
| `onSubmit` 返回 `false` | 宿主已自己说明原因：不写错误，草稿原样保留 | 「onSubmit 返回 false：不写错误，草稿原样保留」 |
| `busy` | 发送键禁用，仍能继续打字 | 「busy：发送键禁用，仍能继续打字」 |
| `required` 且正文空 | 发送键可按；按了不发，正文标红（`aria-invalid`）、焦点回到正文，再调 `onMissing` | 「required 且正文空：按了不发，正文标红、焦点回到正文，再调 onMissing」 |
| `allowEmpty` 且草稿空 | 发送键可按且支持 Enter 提交；仍受 `disabledReason`、`busy`、内部提交/导入阻塞、`quotaOut` 与 `required` 约束 | 「allowEmpty 且草稿空：可点发送与 Enter 提交，仍受 busy 与 required 门禁约束」 |
| 附件还在传 | 发送键换成进度圈；再点一下取消「传完就发」 | 「附件还在传：发送键换成进度圈，再点一下取消「传完就发」」 |
| Enter、Shift + Enter | Enter 发送，Shift + Enter 换行 | 「Enter 发送、Shift+Enter 换行」 |

### 粘贴

| 动作 | 行为 | 测试 |
|---|---|---|
| 粘贴超长纯文本（`foldPaste` 缺省开） | 折成一条「粘贴的文本」附件，由宿主连同附件发出；`onSubmit` 不发这类条目的入口要传 `foldPaste={false}`，否则那段会静默丢掉 | 「粘贴超长纯文本：折成一条「粘贴的文本」附件；foldPaste=false 不拦」 |

### 焦点

| 动作 | 焦点 | 测试 |
|---|---|---|
| 候选列表打开 | 留在输入区，↑ ↓ 移动、Enter 选中（不发送）、Esc 关掉列表 | 「候选列表打开：焦点留在输入区，↑ ↓ 移动、Enter 选中且不发送、Esc 关掉列表」 |
| 不能发（`disabledReason`） | 不画输入区，没有可聚焦的输入 | 「不能发（disabledReason）：不画输入区，只写原因，没有可聚焦的输入」 |

### 读屏

| 位置 | 角色与播报 | 测试 |
|---|---|---|
| 输入区、发送键 | 输入区的名字是 `label`；发送键的名字取 `submitLabel`（缺省「发送」） | 「读屏：输入区的名字是 label，发送键的名字是 submitLabel（缺省「发送」）」 |

## 何时用 / 何时不用

- 用：把一句话交出去：首页给 Agent 提需求、对话里发消息、意见里回复，一律用 `Composer` / `PromptInput`。
- 不用：表单里的一个输入项（用 [输入框](./field.md)）；一次性的搜索或查找框（用 [输入框](./field.md) 的 `.field-host` 组合）；要选候选值而不是写一段话（用 [可搜索选择](./combobox.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 用 `Composer`（或 `PromptInput`），按场景选 `variant` | 自己用 `<textarea>` 加一个按钮拼一个 |
| 占位文字告诉人能写什么：「说说要做什么，@ 成员，# 引用产物」 | 占位写「请输入」 |
| 草稿按项目存在本机（`useDraft`），刷新不丢 | 发送失败就清空输入区 |
| 一个页面只有一个浮起的发送框 | 页面上同时有两个大发送框 |

## 代码

```tsx
import {
  Composer,
  ExternalImportPanel,
  PromptInput,
  emptyDraft,
  type Draft,
} from "band-design";

const [draft, setDraft] = useState<Draft>(emptyDraft());

// 基础发送框（不含 Markdown 预览包）
<Composer
  variant="prompt"
  label="需求"
  placeholder="说说要做什么，@ 成员，# 引用产物"
  draft={draft}
  onDraft={setDraft}
  onSubmit={send}
  mentions={{ members }}
/>

// 内置 Markdown 预览的发送框
<PromptInput
  variant="prompt"
  label="修改要求"
  placeholder="输入修改要求，按 ⌘⇧P 预览 Markdown"
  draft={draft}
  onDraft={setDraft}
  onSubmit={send}
/>

// 外部文档导入面板（通过 source 回调由宿主读取连接与快照）
<ExternalImportPanel
  source={docSource}
  onAdd={addAttachment}
  onClose={closePanel}
  onBusy={setImporting}
/>
```
