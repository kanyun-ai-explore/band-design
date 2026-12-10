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
 * SelectionBubble：划词或选中片段后的轻浮动作栏。
 * 放在选中内容上方供用户就地提意见、引用或复制；单层浮影、零内框，按钮直接复用 `.btn sm ghost` / `.btn sm primary`。
 */
export function SelectionBubble({
  open = true,
  actions,
  ariaLabel = "选中操作",
  className,
}: SelectionBubbleProps) {
  if (!open || actions.length === 0) return null;

  return (
    <div
      className={`band-sbub${className ? ` ${className}` : ""}`}
      role="toolbar"
      aria-label={ariaLabel}
    >
      {actions.map((act) => (
        <button
          key={act.id}
          type="button"
          className={act.primary ? "btn sm primary" : "btn sm ghost"}
          disabled={act.disabled}
          onClick={act.onSelect}
        >
          {act.icon}
          <span>{act.label}</span>
        </button>
      ))}
    </div>
  );
}
