# 命令块

展示一次终端或脚本命令的执行记录：`$ command` 命令行、工作目录、退出码与可折叠输出，内置一键复制命令。

## 何时用 / 何时不用

- 用：展示 Agent 或开发者执行过的构建、测试、脚本命令及其 stdout/stderr 与退出码。
- 不用：要展示静态源码片段（用 [代码块](./code-block.md)）；要展示通用 API / 检索类工具调用（用 [工具调用](./tool-call.md)）。

## 看一看

<ReactStage demo="command-blocks" label="命令块：成功退出、非零报错 stderr 与运行中状态" />
<ReactStage demo="command-blocks" label="命令块（390）" narrow />

- 整块落在单层 `--sunk` 代码面上，无外框、无分隔线、不再内嵌白块；输出限高 `320px` 内部滚动，不把对话撑长。
- 退出码 `0` 显示「已完成」绿标，非零显示「退出码 N」红标，运行中配原生电平条 `<Glyph kind="working" />`；展开开关直接复用 `.btn sm ghost`。

## 零件

| 零件 | 说明 |
|---|---|
| 命令行区 | `$` 提示符与等宽命令文本，超长自动换行 |
| 状态与动作 | 可选工作目录、退出码/耗时胶囊、复制命令按钮与展开/收起输出开关 |
| 输出区 | 等宽 `<pre>` 区域，`stderr` 时切换错误字色 |

## 行为

| 状态 | 行为 |
|---|---|
| 折叠输出 | 有输出时默认展开（可用 `defaultOpen={false}` 改为默认收起），点击「收起/输出」切换 |
| 复制命令 | 复用 `CopyButton` 一键复制原始命令（不含 `$` 前缀） |

## 响应式

容器查询（`container: band-cmd / inline-size`）在 ≤ 420px 时将右侧目录、退出码与操作按钮整组折到命令行下方右对齐。

## 代码

```tsx
import { CommandBlock } from "band-design";

<CommandBlock
  command="pnpm --filter band-design test"
  cwd="web-app"
  exitCode={0}
  duration="1.4s"
  output="✓ 48 tests passed"
/>
```
