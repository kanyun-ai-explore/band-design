/**
 * SelectionBubble：划词或选中片段后的轻浮动作栏。
 * 单 Tab 停点与左右方向键漫游由 `@ui-sdk/react/toolbar` 提供；
 * 单层浮影、零内框，按钮直接复用 `.btn sm ghost` / `.btn sm primary`。
 */
import { Toolbar, ToolbarButton } from "@ui-sdk/react/toolbar";
import type { ReactNode } from "react";
import "./selection-bubble.css";

export interface SelectionBubbleAction {
  id: string;
  label: string;
  icon?: ReactNode;
  primary?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

export interface SelectionBubbleProps {
  /** 是否显示浮泡，默认 true。 */
  open?: boolean;
  /** 动作列表（如「提意见」「引用」「复制」）。 */
  actions: readonly SelectionBubbleAction[];
  /** 读屏工具栏名，默认「选中操作」。 */
  ariaLabel?: string;
  className?: string;
}

/**
 * SelectionBubble：划词或选中片段后的轻浮动作栏（基于 `@ui-sdk/react/toolbar`）。
 */
export function SelectionBubble({
  open = true,
  actions,
  ariaLabel = "选中操作",
  className,
}: SelectionBubbleProps) {
  if (!open || actions.length === 0) return null;

  return (
    <Toolbar
      className={`band-sbub${className ? ` ${className}` : ""}`}
      aria-label={ariaLabel}
    >
      {actions.map((act) => (
        <ToolbarButton
          key={act.id}
          className={act.primary ? "btn sm primary" : "btn sm ghost"}
          disabled={act.disabled}
          onClick={act.onSelect}
        >
          {act.icon}
          <span>{act.label}</span>
        </ToolbarButton>
      ))}
    </Toolbar>
  );
}
