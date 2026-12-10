# 澄清问卷卡

Agent 在动手执行前向用户收集 1 至 3 个结构化确认项的轻量表单卡，支持单选、多选与补充说明。

## 何时用 / 何时不用

- 用：多步任务开始前存在少量关键分支，需要一次向用户收集单选、多选或简短文字约束。
- 不用：只需对单次高风险动作做「批准 / 拒绝」决策（用 [决策卡](./decision-card.md) 或 [审批收件箱](./approval-inbox.md)）；长篇持久化的系统设置项（用 [表单](./form.md)）。

## 看一看

<ReactStage demo="questionnaires" label="澄清问卷卡：单选、多选与文字补充" />
<ReactStage demo="questionnaires" label="澄清问卷卡（390）" narrow />

- 单选题基于 `@ui-sdk/react/radio`（单 Tab 停点 + 方向键选择），多选复用 `.checkbox`，简答复用 `.field`，提交与跳过复用 `.btn`。
- 遵循 [边界与圆角](../foundations/shape.md)：单层 `--sunk` 浅面、零外描边、零行间分隔线与零灰底套白块。

## 零件

| 零件 | 说明 |
|---|---|
| 标题与说明 | 说明为何需要澄清，以及回答后将影响哪一步 |
| 问题列表 | 支持 `single`（单选）、`multiple`（多选）、`text`（简答），带编号与可选必答校验 |
| 底部动作栏 | 右侧放置可选「跳过」与「提交回答」按钮 |

## 行为

| 状态 | 行为 |
|---|---|
| 必答校验 | 含 `required` 的题目未作答前，「提交回答」按钮自动禁用 |
| 禁用归档 | 设 `disabled` 后整卡只读不可改，适合保留历史问答记录 |

## 响应式

单列竖排并自适应窄栏，触屏下每个选项行最小高度升至 40px。

## 代码

```tsx
import { Questionnaire } from "band-design";

<Questionnaire
  title="开始前确认两件事"
  onSubmit={(answers) => proceed(answers)}
  questions={[
    {
      id: "scope",
      prompt: "本次改动范围",
      required: true,
      options: [
        { value: "site", label: "仅文档站" },
        { value: "all", label: "组件包与文档站", note: "同步更新 Props 表与行为测试" },
      ],
    },
  ]}
/>
```
