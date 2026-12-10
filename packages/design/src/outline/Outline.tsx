import "./outline.css";

export interface OutlineItem {
  /** 章节唯一标识（通常对应文档标题锚点 id）。 */
  id: string;
  /** 章节标题文案。 */
  label: string;
  /** 标题层级（1 为一级、2 为二级、3 为三级），默认 1。 */
  level?: 1 | 2 | 3;
  /** 可选跳转链接（如 `#overview`）；省略时渲染为按钮并走 `onSelect`。 */
  href?: string;
}

export interface OutlineProps {
  /** 目录条目列表。 */
  items: readonly OutlineItem[];
  /** 当前阅读位置对应的条目 id。 */
  activeId?: string;
  /** 点击条目时回调。 */
  onSelect?: (item: OutlineItem) => void;
  /** 可选顶部标题（如「本页目录」）。 */
  title?: string;
  /** 读屏导航名称，默认「本页目录」。 */
  ariaLabel?: string;
  className?: string;
}

/**
 * 文档目录大纲：用于长文档、规范页或项目说明书右侧导航，标识当前阅读位置并支持快速跳转。
 */
export function Outline({
  items,
  activeId,
  onSelect,
  title,
  ariaLabel = "本页目录",
  className,
}: OutlineProps) {
  return (
    <nav aria-label={ariaLabel} className={className ? `band-outline ${className}` : "band-outline"}>
      {title && <div className="band-outline-title">{title}</div>}
      <ol className="band-outline-list">
        {items.map((item) => {
          const isCurrent = item.id === activeId;
          const level = item.level ?? 1;
          return (
            <li key={item.id} className="band-outline-item">
              {item.href ? (
                <a
                  href={item.href}
                  className="band-outline-link"
                  data-level={level}
                  aria-current={isCurrent ? "location" : undefined}
                  onClick={() => onSelect?.(item)}
                >
                  {item.label}
                </a>
              ) : (
                <button
                  type="button"
                  className="band-outline-link"
                  data-level={level}
                  aria-current={isCurrent ? "location" : undefined}
                  onClick={() => onSelect?.(item)}
                >
                  {item.label}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
