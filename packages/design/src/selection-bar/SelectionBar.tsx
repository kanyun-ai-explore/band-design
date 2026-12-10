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
 * SelectionBar：多选批量操作浮条。
 * 选中条目 > 0 时浮现，汇总已选数量并提供全选、清空与宿主注入的批量动作槽；单层轻浮条、零内嵌边框。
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
    <div
      className={`band-sbar${className ? ` ${className}` : ""}`}
      role="region"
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
          <button type="button" className="btn sm ghost" onClick={onSelectAll}>
            全选
          </button>
        )}
        {onClear && (
          <button type="button" className="btn sm ghost" onClick={onClear}>
            取消选择
          </button>
        )}
      </div>
      {actions && <div className="band-sbar-actions">{actions}</div>}
    </div>
  );
}
