import "./citation.css";

/** 来源核验状态：`missing` 显式标出「原文未提及」防幻觉提示。 */
export type CitationStatus = "verified" | "missing";

/** 一条引用来源定义。 */
export interface CitationSource {
  id: string;
  /** 显示编号或短标签（不传按列表序号 1, 2, 3…）。 */
  label?: string;
  /** 来源文档或渠道标题（如「合同条款.md」「2026 Q3 营收表」）。 */
  title: string;
  /** 文档内位置（如「第 3.2 条」「Sheet 2 · B14」）。 */
  location?: string;
  /** 引用的原文摘录。 */
  excerpt?: string;
  /** 摘录里需要高亮的命中词句（纯文本节点切分，不拼 HTML）。 */
  match?: string;
  /** 核验态：默认 `verified`；`missing` 表示源文档中未找到对应依据。 */
  status?: CitationStatus;
  /** 可选跳转链接。 */
  href?: string;
}

export interface CitationProps {
  /** 角标文字（如 `1`、`3.2`）。 */
  label: string;
  /** 对应的来源名称（用于无障碍可读名与悬停提示）。 */
  sourceTitle?: string;
  /** 当前是否处于联动高亮态。 */
  active?: boolean;
  /** 是否为「原文未找到依据」的警示引用。 */
  missing?: boolean;
  onClick?: () => void;
  className?: string;
}

/**
 * Citation：正文行内溯源引用角标。
 * 放在 AI 结论、合规判据或指标句末，点击可联动高亮下方的 `SourceList` 或跳转原文锚点。
 */
export function Citation({
  label,
  sourceTitle,
  active = false,
  missing = false,
  onClick,
  className,
}: CitationProps) {
  const ariaLabel = missing
    ? `引用 ${label}（未在源文档找到依据${sourceTitle ? `：${sourceTitle}` : ""}）`
    : sourceTitle
      ? `引用 ${label}：${sourceTitle}`
      : `引用 ${label}`;

  return (
    <button
      type="button"
      className={`band-cite${className ? ` ${className}` : ""}`}
      data-active={active ? "" : undefined}
      data-missing={missing ? "" : undefined}
      aria-pressed={active}
      aria-label={ariaLabel}
      title={sourceTitle}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

/** 纯文本切分命中词句，严禁拼 HTML。 */
export function splitHighlight(
  text: string,
  match?: string,
): Array<{ text: string; hit: boolean }> {
  if (!match || !match.trim()) return [{ text, hit: false }];
  const idx = text.indexOf(match);
  if (idx === -1) return [{ text, hit: false }];
  const parts: Array<{ text: string; hit: boolean }> = [];
  if (idx > 0) parts.push({ text: text.slice(0, idx), hit: false });
  parts.push({ text: match, hit: true });
  if (idx + match.length < text.length) {
    parts.push({ text: text.slice(idx + match.length), hit: false });
  }
  return parts;
}

export interface SourceListProps {
  sources: readonly CitationSource[];
  /** 当前高亮的来源 id（与正文里的 `Citation` 联动）。 */
  activeId?: string | null;
  /** 标题，默认「引用来源」。 */
  title?: string;
  /** 点击某条来源时触发（例如选中或滚动到文档锚点）。 */
  onSelect?: (source: CitationSource) => void;
  label?: string;
  className?: string;
}

/**
 * SourceList：证据来源列表。
 * 展示结论对应的文档位置、原文摘录与命中词句高亮，并显式标出 `missing`（原文未提及）项，帮助审校人原地验真。
 */
export function SourceList({
  sources,
  activeId,
  title = "引用来源",
  onSelect,
  label,
  className,
}: SourceListProps) {
  if (sources.length === 0) return null;

  return (
    <section
      className={`band-slist${className ? ` ${className}` : ""}`}
      aria-label={label ?? title}
    >
      <header className="band-slist-head">
        <span className="band-slist-title">{title}</span>
        <span className="band-slist-count">{sources.length} 处</span>
      </header>

      <ol className="band-slist-items">
        {sources.map((src, i) => {
          const active = activeId === src.id;
          const badge = src.label ?? String(i + 1);
          const status = src.status ?? "verified";
          const body = (
            <>
              <span className="band-slist-idx" aria-hidden="true">
                {badge}
              </span>
              <span className="band-slist-body">
                <span className="band-slist-top">
                  <span className="band-slist-name">{src.title}</span>
                  {src.location && <span className="band-slist-loc">{src.location}</span>}
                  {status === "missing" && (
                    <span className="band-slist-missing">原文未提及</span>
                  )}
                </span>
                {src.excerpt && (
                  <p className="band-slist-excerpt">
                    {splitHighlight(src.excerpt, src.match).map((part, pi) =>
                      part.hit ? (
                        // biome-ignore lint/suspicious/noArrayIndexKey: 静态切分文本段
                        <mark key={pi} className="band-slist-mark">
                          {part.text}
                        </mark>
                      ) : (
                        // biome-ignore lint/suspicious/noArrayIndexKey: 静态切分文本段
                        <span key={pi}>{part.text}</span>
                      ),
                    )}
                  </p>
                )}
              </span>
              {src.href && <span className="band-slist-link">查看原文</span>}
            </>
          );

          return (
            <li
              key={src.id}
              className="band-slist-item"
              data-active={active ? "" : undefined}
              data-status={status}
            >
              {onSelect ? (
                <button
                  type="button"
                  className="band-slist-row band-slist-row-btn"
                  aria-current={active ? "true" : undefined}
                  onClick={() => onSelect(src)}
                >
                  {body}
                </button>
              ) : src.href ? (
                <a className="band-slist-row band-slist-row-btn" href={src.href}>
                  {body}
                </a>
              ) : (
                <div className="band-slist-row">{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
