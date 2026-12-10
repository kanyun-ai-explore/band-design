/**
 * SelectionBar：多选批量操作浮条。
 * 单 Tab 停点与左右方向键漫游由 `@ui-sdk/react/toolbar` 提供；
 * 单层轻浮条、零内嵌边框，内置全选与取消选择按钮复用 `.btn sm ghost`。
 */
import { Toolbar, ToolbarButton } from "@ui-sdk/react/toolbar";
import type { ReactNode } from "react";
import "./selection-bar.css";

export interface SelectionBarProps {
  /** 当前已选中条数；为 0 时不渲染。 */
  count: number;
  /** 总条数（可选，提供时显示「已选 N / M」并在未全选时提供全选入口）。 */
  total?: number;
  /** 单位名词，默认「项」。 */
  unit?: string;
  /** 宿主注入的批量操作按钮（导出、移动、归档、删除等）。 */
  actions?: ReactNode;
  /** 点击全选时触发（仅当 `total > count` 时显示全选按钮）。 */
  onSelectAll?: () => void;
  /** 点击清空选择时触发。 */
  onClear?: () => void;
  className?: string;
}

/**
 * SelectionBar：多选批量操作浮条（基于 `@ui-sdk/react/toolbar`）。
 */
export function SelectionBar({
  count,
  total,
  unit = "项",
  actions,
  onSelectAll,
  onClear,
  className,
}: SelectionBarProps) {
  if (count <= 0) return null;
  const canSelectAll = Boolean(onSelectAll && typeof total === "number" && count < total);

  return (
    <Toolbar
      className={`band-sbar${className ? ` ${className}` : ""}`}
      aria-label={`已选 ${count} ${unit}批量操作`}
    >
      <div className="band-sbar-info">
        <span className="band-sbar-count">
          <span className="band-sbar-num">{count}</span>
          <span>
            已选{typeof total === "number" ? ` / ${total}` : ""} {unit}
          </span>
        </span>
        {canSelectAll && (
          <ToolbarButton className="btn sm ghost" onClick={onSelectAll}>
            全选
          </ToolbarButton>
        )}
        {onClear && (
          <ToolbarButton className="btn sm ghost" onClick={onClear}>
            取消选择
          </ToolbarButton>
        )}
      </div>
      {actions && <div className="band-sbar-actions">{actions}</div>}
    </Toolbar>
  );
}
