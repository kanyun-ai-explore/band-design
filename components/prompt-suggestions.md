# 推荐指令

空会话引导或回合结束后的快捷追问列表，提供胶囊流（`chips`）与带说明卡片列（`list`）两种密度，点选即可填入发送框。

## 何时用 / 何时不用

- 用：新会话空白页给出 2–4 个典型任务起点，或在 Agent 回复完后提供下一步追问建议。
- 不用：需要用户从互斥方案中拍板并记录决策结果（用 [决策卡](./decision-card.md)）；需要展示静态分类标签（用 [状态标签与标签](./chip.md)）。

## 看一看

<ReactStage demo="prompt-suggestions" label="推荐指令：追问胶囊流与空会话起步说明列" />
<ReactStage demo="prompt-suggestions" label="推荐指令（390）" narrow />

- 按钮全部无边框、统一 `--r`（8px）圆角（遵循 [边界与圆角](../foundations/shape.md)，不把按钮做成胶囊），靠 `--sunk` 浅底与悬停 `--fill-2` 区分；每项可单独配置 `prompt` 字段，按钮写简短标题、点击实际传入更完整的指令文本。
- `items` 为空时组件不渲染。

## 零件

| 零件 | 说明 |
|---|---|
| 引导标题 | 可选浅灰提示语（如「接下来可以问」） |
| 建议按钮 | `chips` 模式紧凑行内按钮自动折行；`list` 模式自适应多列网格并展示 `description` |

## 行为

| 状态 | 行为 |
|---|---|
| 点选建议 | 触发 `onSelect(item, item.prompt ?? item.label)`，由宿主决定填入草稿或直接发送 |
| 禁用项 | 单项 `disabled` 时降透明度并禁止点击 |

## 响应式

容器查询（`container: band-psug / inline-size`）在 ≤ 400px 时将 `list` 模式收为单列铺满，`chips` 模式自然换行。

## 代码

```tsx
import { PromptSuggestions } from "band-design";

<PromptSuggestions
  title="接下来可以问"
  layout="chips"
  items={[
    { id: "1", label: "补齐边界单测" },
    { id: "2", label: "生成变更摘要", prompt: "请按模块汇总本轮所有文件改动与风险点" },
  ]}
  onSelect={(_item, prompt) => console.log(prompt)}
/>
```
