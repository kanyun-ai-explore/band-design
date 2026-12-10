import type { CSSProperties } from "react";
import "./bar-list.css";

export interface BarListItem {
  id: string;
  /** 类目名称。 */
  label: string;
  /** 用于计算条宽的非负数值。 */
  value: number;
  /** 自定义展示值（如 `1.4 万次`、`42%`）；不传直接显示 `value`。 */
  displayValue?: string;
  /** 可选附注（如占比或补充说明）。 */
  note?: string;
  /** `default` 中性浅底；`accent` 蓝色浅底（如高亮 Agent / 焦点类目）。 */
  tone?: "default" | "accent";
  href?: string;
}

export interface BarListProps {
  items: readonly BarListItem[];
  /** 可选最大值基准；省略时取 `items` 中最大 `value`。 */
  max?: number;
  /** 是否按 `value` 降序自动排列，默认 false（保持传入顺序）。 */
  sort?: boolean;
  onSelect?: (item: BarListItem) => void;
  ariaLabel?: string;
  className?: string;
}

/**
 * BarList：横向对比条图。
 * 用于用量分布、模型占比、工坊活跃度等排名对比；无外框、无分隔线，条宽按比例铺在行底。
 */
export function BarList({
  items,
  max,
  sort = false,
  onSelect,
  ariaLabel = "对比条图",
  className,
}: BarListProps) {
  if (items.length === 0) return null;

  const list = sort ? [...items].sort((a, b) => b.value - a.value) : items;
  const peak = max ?? Math.max(...list.map((i) => Math.max(0, i.value)), 0);

  return (
    <ol className={`band-blist${className ? ` ${className}` : ""}`} aria-label={ariaLabel}>
      {list.map((item) => {
        const clamped = Math.max(0, item.value);
        const pct = peak > 0 ? Math.min(100, (clamped / peak) * 100) : 0;
        const barStyle = { "--band-blist-pct": `${pct.toFixed(1)}%` } as CSSProperties;
        const inner = (
          <>
            <span className="band-blist-bar" style={barStyle} aria-hidden="true" />
            <span className="band-blist-label">
              <span className="band-blist-name">{item.label}</span>
              {item.note && <span className="band-blist-note">{item.note}</span>}
            </span>
            <span className="band-blist-val">{item.displayValue ?? String(item.value)}</span>
          </>
        );

        const tone = item.tone ?? "default";
        return (
          <li key={item.id} className="band-blist-item">
            {onSelect ? (
              <button
                type="button"
                className="band-blist-row band-blist-interactive"
                data-tone={tone}
                onClick={() => onSelect(item)}
              >
                {inner}
              </button>
            ) : item.href ? (
              <a
                className="band-blist-row band-blist-interactive"
                data-tone={tone}
                href={item.href}
              >
                {inner}
              </a>
            ) : (
              <div className="band-blist-row" data-tone={tone}>
                {inner}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
