# 批量选择条

多选模式下的轻浮操作条：选中条目大于 0 时浮现，汇总已选数量并提供全选、取消选择与宿主注入的批量动作槽。

## 何时用 / 何时不用

- 用：集合页、文件列表或审校清单支持多选并需要就地批量归档、导出、移动或删除。
- 不用：只有单个条目的操作菜单（用 [菜单](./menu.md)）；需要全站固定页头与返回按钮（用 [页头](./app-header.md)）。

## 看一看

<ReactStage demo="selection-bars" label="批量选择条：勾选计数、全选 / 取消选择与批量动作槽" />
<ReactStage demo="selection-bars" label="批量选择条（390）" narrow />

- 作为独立浮条，仅外围保留一圈极淡描边与 `--shadow-float` 浮层影，内部计数胶囊与动作按钮均零边框。
- `count <= 0` 时自动不渲染；传入 `total` 且 `count < total` 时自动露出「全选」。

## 零件

| 零件 | 说明 |
|---|---|
| 计数区 | 等宽数字胶囊 +「已选 / 总数 单位」+ 可选「全选」「取消选择」按钮 |
| 批量动作槽 | `actions` 插槽，由宿主传入具体业务按钮（导出、归档、删除等） |

## 行为

| 状态 | 行为 |
|---|---|
| 归零隐藏 | `count <= 0` 返回 `null` |
| 全选判断 | 仅当传入 `onSelectAll` 且 `count < total` 时显示「全选」 |
| 无障碍区域 | 外层标 `role="region"` 与动态 `aria-label`（如「已选 3 项批量操作」） |

## 响应式

容器查询（`container: band-sbar / inline-size`）在 ≤ 420px 时将动作区整组折到下一行右对齐。

## 代码

```tsx
import { SelectionBar } from "band-design";

<SelectionBar
  count={3}
  total={12}
  unit="份稿件"
  onSelectAll={() => {}}
  onClear={() => {}}
  actions={
    <>
      <button type="button" className="btn sm">导出</button>
      <button type="button" className="btn sm danger">删除</button>
    </>
  }
/>
```
