import type { CSSProperties, ReactNode } from "react";
import "./property-list.css";

export interface PropertyItem {
  id: string;
  /** 属性名（左列或上行）。 */
  label: string;
  /** 属性值；传入 `null` / `undefined` / 空字符串时展示空值占位符。 */
  value?: ReactNode;
  /** 以等宽数字/代码字体展示（如版本号、耗时、路径）。 */
  mono?: boolean;
}

export interface PropertyListProps {
  items: readonly PropertyItem[];
  /** `horizontal` 左右两列（窄容器自动折为上下）；`stacked` 始终上下排列。 */
  layout?: "horizontal" | "stacked";
  /** 行密度：`normal` 默认、`compact` 紧凑。 */
  density?: "normal" | "compact";
  /** 是否启用浅灰隔行衬底，默认 false。 */
  striped?: boolean;
  /** 左列标签宽度（默认 `112px`）。 */
  labelWidth?: string;
  /** 空值占位文本，默认 `—`。 */
  emptyText?: string;
  className?: string;
}

/**
 * PropertyList：键值对属性表。
 * 放在详情侧栏、任务卡详情或工作区信息中展示结构化元数据（负责人、阶段、模型、路径、耗时）；无外框、无格子线，窄屏自动折为上下两行。
 */
export function PropertyList({
  items,
  layout = "horizontal",
  density = "normal",
  striped = false,
  labelWidth,
  emptyText = "—",
  className,
}: PropertyListProps) {
  if (items.length === 0) return null;

  const style: CSSProperties | undefined = labelWidth
    ? ({ "--band-plist-label": labelWidth } as CSSProperties)
    : undefined;

  return (
    <dl
      className={`band-plist${className ? ` ${className}` : ""}`}
      data-layout={layout}
      data-density={density}
      data-striped={striped ? "" : undefined}
      style={style}
    >
      {items.map((item) => {
        const isEmpty =
          item.value === null || item.value === undefined || item.value === "";
        return (
          <div key={item.id} className="band-plist-row">
            <dt className="band-plist-key">{item.label}</dt>
            <dd className="band-plist-val" data-mono={item.mono ? "" : undefined}>
              {isEmpty ? <span className="band-plist-empty">{emptyText}</span> : item.value}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
