import { Bookmark, X } from "lucide-react";
import { Icon } from "../icon";
import "./memory-chip.css";

export interface MemoryChipProps {
  /** 记忆条目或规则名称（如「禁用感叹号」「品牌主色规范」）。 */
  label: string;
  /** 可选作用域短标（如「项目」「工坊」「全局」）。 */
  scope?: string;
  /** 完整说明，放在原生 `title` 悬停可见。 */
  detail?: string;
  /** 点击查看或跳转记忆详情。 */
  onClick?: () => void;
  /** 提供时显示移除按钮（从本次上下文排除该记忆）。 */
  onRemove?: () => void;
  disabled?: boolean;
  className?: string;
}

/**
 * MemoryChip：项目记忆与上下文引用块。
 * 展示本轮回复命中或挂载的项目记忆条目，支持点击查看与移除；无边框 `--r-sm` 浅底块。
 */
export function MemoryChip({
  label,
  scope,
  detail,
  onClick,
  onRemove,
  disabled = false,
  className,
}: MemoryChipProps) {
  const tip = detail ?? (scope ? `${scope} · ${label}` : label);
  const inner = (
    <>
      <Icon icon={Bookmark} size={16} className="band-mchip-icon" />
      {scope && <span className="band-mchip-scope">{scope}</span>}
      <span className="band-mchip-label">{label}</span>
    </>
  );

  return (
    <span
      className={`band-mchip${className ? ` ${className}` : ""}`}
      data-interactive={onClick && !disabled ? "" : undefined}
      title={tip}
    >
      {onClick ? (
        <button
          type="button"
          className="band-mchip-main band-mchip-clickable"
          disabled={disabled}
          onClick={onClick}
        >
          {inner}
        </button>
      ) : (
        <span className="band-mchip-main">{inner}</span>
      )}
      {onRemove && (
        <button
          type="button"
          className="band-mchip-rm"
          aria-label={`移除记忆：${label}`}
          disabled={disabled}
          onClick={onRemove}
        >
          <Icon icon={X} size={16} />
        </button>
      )}
    </span>
  );
}
