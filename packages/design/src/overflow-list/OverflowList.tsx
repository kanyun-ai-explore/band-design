/**
 * OverflowList：超出可视上限时把剩余条目收进 `+N` 浮层。
 * 浮层定位、翻面、贴边留白、Esc 与点外关、焦点归还由 `@ui-sdk/react/popover` 提供；
 * 样式与对外 props 遵循 Band Design。
 */
import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/react/popover";
import type { ReactNode } from "react";
import "./overflow-list.css";

export interface OverflowListProps<T> {
  /** 要展示的条目数组。 */
  items: readonly T[];
  /** 行内最多直接显示的条目数，超出的收入 `+N` 浮层。 */
  maxVisible: number;
  /** 渲染单个条目的回调。 */
  renderItem: (item: T, index: number) => ReactNode;
  /** 提取每个条目的稳定 key（省略时按索引）。 */
  getKey?: (item: T, index: number) => string;
  /** 自定义溢出按钮文案，默认 `+{count}`。 */
  overflowLabel?: (hiddenCount: number) => string;
  /** 整行容器的读屏说明。 */
  ariaLabel?: string;
  className?: string;
}

/**
 * 溢出折叠列表：基于 `@ui-sdk/react/popover`，在有限空间里展示前 N 项，其余收进 `+N` 顶层浮泡。
 */
export function OverflowList<T>({
  items,
  maxVisible,
  renderItem,
  getKey,
  overflowLabel = (n) => `+${n}`,
  ariaLabel,
  className,
}: OverflowListProps<T>) {
  const safeLimit = Math.max(0, maxVisible);
  const visible = items.slice(0, safeLimit);
  const hidden = items.slice(safeLimit);

  return (
    <div
      aria-label={ariaLabel}
      className={className ? `band-olist ${className}` : "band-olist"}
    >
      {visible.map((item, i) => (
        <span key={getKey ? getKey(item, i) : i} className="band-olist-item">
          {renderItem(item, i)}
        </span>
      ))}
      {hidden.length > 0 && (
        <Popover modal={false}>
          <PopoverTrigger
            className="band-olist-more"
            aria-label={`展开其余 ${hidden.length} 项`}
          >
            {overflowLabel(hidden.length)}
          </PopoverTrigger>
          <PopoverContent
            className="band-olist-pop"
            side="bottom"
            align="start"
            sideOffset={6}
            collisionPadding={12}
            aria-label={`其余 ${hidden.length} 项`}
          >
            {hidden.map((item, idx) => {
              const fullIndex = safeLimit + idx;
              return (
                <span key={getKey ? getKey(item, fullIndex) : fullIndex} className="band-olist-item">
                  {renderItem(item, fullIndex)}
                </span>
              );
            })}
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
