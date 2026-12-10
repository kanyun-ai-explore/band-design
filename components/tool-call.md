# 工具调用

折叠式单次工具调用展示块：收起时一行交代状态点、工具名、参数摘要与耗时，点击展开查看结构化入参、返回结果或错误信息。

## 何时用 / 何时不用

- 用：在对话流或执行明细里逐条展示 Agent 调用的检索、读文件、外部接口等单步工具细节。
- 不用：要展示整回合的多步阶段与耗时（用 [Agent 轨迹](./agent-trace.md)）；要展示多成员并行分叉与合并的叙事流（用 [活动流](./activity-log.md)）；要展示终端命令行与 stdout（用 [命令块](./command-block.md)）。

## 看一看

<ReactStage demo="tool-calls" label="工具调用：进行中、已完成、失败展开态与结构化入参" />
<ReactStage demo="tool-calls" label="工具调用（390）" narrow />

- 收起时保持透明行 + 悬停 `--fill`，展开后在左侧细线缩进下展示入参、返回与错误，不铺灰块套白块；行尾直接复用 Band Design 原生 `<Glyph>`（运行中用电平条、已完成用浅勾、失败用红标）配正式状态词。
- 展开收起复用 `Reveal` 过渡容器，收起时内部节点自动 `inert`，不拦截 Tab 焦点。

## 零件

| 零件 | 说明 |
|---|---|
| 摘要行 | 展开箭头、等宽工具名、单行入参摘要、状态词与耗时、行尾 `<Glyph>` 状态符号 |
| 详情区 | 左侧缩进细线下分段展示「入参」（对象自动格式化 JSON）、「错误」与「返回」 |

## 行为

| 状态 | 行为 |
|---|---|
| 点击折叠 | 存在入参、输出或错误时整行可点击展开/收起，`aria-expanded` 与 `aria-controls` 同步 |
| 无详情 | `input` / `output` / `error` 都未传时渲染为静态一行，不显示箭头 |
| 减少动态 | 电平条符号随全站减少动态规则自动停在完整一帧 |

## 响应式

容器查询（`container: band-tcall / inline-size`）在 ≤ 400px 时把入参摘要与耗时折到工具名下方，零横向滚动。

## 代码

```tsx
import { ToolCall } from "band-design";

<ToolCall
  name="search_code"
  summary="src/components"
  status="done"
  duration="92ms"
  input={{ query: "Citation", limit: 10 }}
  output="找到 4 处匹配"
/>
```
