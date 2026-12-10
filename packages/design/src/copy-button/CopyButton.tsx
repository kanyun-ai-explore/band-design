import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Icon } from "../icon";
import "./copy-button.css";

export interface CopyButtonProps {
  /** 要写入剪贴板的纯文本（或按需生成的函数）。 */
  value: string | (() => string);
  /** 按钮文案；省略时仅显示图标（仍提供完整 `aria-label`）。 */
  label?: string;
  /** 复制成功后短暂显示的文案，默认「已复制」。 */
  copiedLabel?: string;
  /** 仅图标模式时的无障碍名称，默认「复制」。 */
  ariaLabel?: string;
  /** 视觉样式：`ghost` 透明底，`subtle` 浅灰底。 */
  variant?: "ghost" | "subtle";
  /** 「已复制」状态保持毫秒数，默认 1500。 */
  resetMs?: number;
  disabled?: boolean;
  /** 复制成功后触发。 */
  onCopied?: (text: string) => void;
  /** 剪贴板写入失败时触发。 */
  onError?: (err: unknown) => void;
  className?: string;
}

async function writeClipboard(text: string): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(ta);
  if (!ok) throw new Error("Clipboard copy unavailable");
}

/**
 * CopyButton：一键复制按钮。
 * 封装剪贴板写入、短暂「已复制」状态反馈与读屏 `aria-live` 播报；无边框轻按钮，可直接放入代码头、命令块或消息操作栏。
 */
export function CopyButton({
  value,
  label,
  copiedLabel = "已复制",
  ariaLabel = "复制",
  variant = "ghost",
  resetMs = 1500,
  disabled = false,
  onCopied,
  onError,
  className,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    },
    [],
  );

  const handleClick = async () => {
    if (disabled) return;
    const text = typeof value === "function" ? value() : value;
    try {
      await writeClipboard(text);
      setCopied(true);
      onCopied?.(text);
      if (timerRef.current !== null) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, resetMs);
    } catch (err) {
      onError?.(err);
    }
  };

  const iconOnly = !label;
  const shownLabel = copied ? copiedLabel : label;
  const accessibleName = copied ? copiedLabel : (label ?? ariaLabel);

  return (
    <>
      <button
        type="button"
        className={`band-copy${className ? ` ${className}` : ""}`}
        data-variant={variant}
        data-icon-only={iconOnly ? "" : undefined}
        data-copied={copied ? "" : undefined}
        aria-label={accessibleName}
        title={accessibleName}
        disabled={disabled}
        onClick={() => {
          void handleClick();
        }}
      >
        <Icon icon={copied ? Check : Copy} size={16} />
        {!iconOnly && <span>{shownLabel}</span>}
      </button>
      <span className="band-copy-sr" role="status" aria-live="polite">
        {copied ? copiedLabel : ""}
      </span>
    </>
  );
}
