import "./empty-value.css";

export interface EmptyValueProps {
  /** 视觉占位符，默认中文长破折号 `—`。 */
  symbol?: string;
  /** 读屏播报文本，默认「暂无」。 */
  label?: string;
  className?: string;
}

/**
 * 空值占位：用于表格单元格、`PropertyList` 或详情页缺失字段的统一占位，兼顾屏幕阅读器语义。
 */
export function EmptyValue({
  symbol = "—",
  label = "暂无",
  className,
}: EmptyValueProps) {
  return (
    <span className={className ? `band-eval ${className}` : "band-eval"}>
      <span aria-hidden="true">{symbol}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
