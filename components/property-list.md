# 属性表

无边框键值对元数据表，用于详情侧栏、任务卡详情或工作区信息面板，清晰排列负责人、阶段、模型、路径与耗时等属性。

## 何时用 / 何时不用

- 用：展示单个对象的结构化键值对属性（6–12 项以内），支持右列混放文本、标签或等宽数值。
- 不用：要对比多行同构记录的二维数据（用 [表格](./tbl.md)）；需要可编辑的设置表单行（用 [设置表单](./form.md)）。

## 看一看

<ReactStage demo="property-lists" label="属性表：横向两列、隔行浅底与紧凑纵向布局" />
<ReactStage demo="property-lists" label="属性表（390）" narrow />

- 使用语义 `<dl>` / `<dt>` / `<dd>`，零外框、零网格线；空值（`null` / `undefined` / `""`）统一以浅灰 `emptyText`（默认 `—`）兜底。
- 单项可设 `mono` 切为等宽数字/代码字体，适合版本号、分支名、耗时与文件路径。

## 零件

| 零件 | 说明 |
|---|---|
| 属性名（`<dt>`） | 固定左列宽（默认 `112px`，可通过 `labelWidth` 调整），浅灰字色 |
| 属性值（`<dd>`） | 自适应占满余宽，支持任意 ReactNode 或纯文本 |

## 行为

| 状态 | 行为 |
|---|---|
| 隔行浅底 | 设 `striped` 时奇数行轻铺 `--sunk` 衬底，便于宽行扫读 |
| 密度与方向 | `density="compact"` 收紧行距；`layout="stacked"` 强制上下排布 |
| 空列表 | `items` 为空时不渲染 |

## 响应式

容器查询（`container: band-plist / inline-size`）在 ≤ 340px 的极窄侧栏中自动从左右两列切换为上下两行，防止长属性值被挤成竖条。

## 代码

```tsx
import { PropertyList } from "band-design";

<PropertyList
  striped
  items={[
    { id: "owner", label: "负责人", value: "阿禾" },
    { id: "branch", label: "分支", value: "feat/citation", mono: true },
    { id: "duration", label: "本轮耗时", value: "2m 17s", mono: true },
    { id: "note", label: "备注", value: "" },
  ]}
/>
```
