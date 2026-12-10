import { Pencil } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { Icon } from "../icon";
import { withImeGuard } from "../ime";
import "./editable-text.css";

export interface EditableTextProps {
  /** 当前展示值。 */
  value: string;
  /** 空值时展示的占位文案。 */
  placeholder?: string;
  /** 是否允许提交空字符串，默认 false（空值提交回退原值）。 */
  allowEmpty?: boolean;
  /** 无障碍名称（如「项目名称」）。 */
  ariaLabel?: string;
  disabled?: boolean;
  /** 回车或失焦且内容变化时触发。 */
  onCommit: (nextValue: string) => void;
  className?: string;
}

/**
 * EditableText：行内可编辑文本。
 * 常态是纯文本，悬停或聚焦提示可编辑；点击或回车切换为 `.field` 输入框，经 `withImeGuard` 保护中文输入法，回车/失焦保存，Esc 取消并交回焦点。
 */
export function EditableText({
  value,
  placeholder = "点击编辑",
  allowEmpty = false,
  ariaLabel = "编辑文本",
  disabled = false,
  onCommit,
  className,
}: EditableTextProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const begin = () => {
    if (disabled) return;
    cancelledRef.current = false;
    setDraft(value);
    setEditing(true);
  };

  const commit = () => {
    if (cancelledRef.current) {
      cancelledRef.current = false;
      return;
    }
    const trimmed = draft.trim();
    setEditing(false);
    if (!allowEmpty && trimmed.length === 0) return;
    if (trimmed !== value) onCommit(trimmed);
  };

  const cancel = () => {
    cancelledRef.current = true;
    setDraft(value);
    setEditing(false);
    queueMicrotask(() => btnRef.current?.focus());
  };

  const onKeyDown = withImeGuard((e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
      queueMicrotask(() => btnRef.current?.focus());
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancel();
    }
  });

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="text"
        className={`field band-etext-input${className ? ` ${className}` : ""}`}
        aria-label={ariaLabel}
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={onKeyDown}
      />
    );
  }

  return (
    <button
      ref={btnRef}
      type="button"
      className={`band-etext-btn${className ? ` ${className}` : ""}`}
      aria-label={`${ariaLabel}：${value || placeholder}`}
      disabled={disabled}
      onClick={begin}
    >
      <span className={`band-etext-val${value ? "" : " band-etext-empty"}`}>
        {value || placeholder}
      </span>
      <Icon icon={Pencil} size={16} className="band-etext-icon" />
    </button>
  );
}
