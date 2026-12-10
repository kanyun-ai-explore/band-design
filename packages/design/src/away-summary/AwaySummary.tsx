import { useMemo, useState } from "react";
import { Glyph, type GlyphKind } from "../ui";
import "./away-summary.css";

/** 离席期间的条目优先级：固定按 needs → failed → done 排列。 */
export type AwayItemKind = "needs" | "failed" | "done";

/** 离席汇总的一条摘要项。 */
export interface AwaySummaryItem {
  id: string;
  kind: AwayItemKind;
  /** 一句话结论（如「定价页 v4 已交付，待确认」「合规核查发现 2 处缺来源」）。 */
  text: string;
  /** 补充来源或时间（如「Rondo · 09:20」）。 */
  sub?: string;
  /** 右侧引导词（如「去确认」「查看」「重试」）。 */
  actionLabel?: string;
}

const ORDER: Record<AwayItemKind, number> = { needs: 0, failed: 1, done: 2 };
const KIND_SR: Record<AwayItemKind, string> = {
  needs: "待处理",
  failed: "失败",
  done: "已完成",
};
const KIND_GLYPH: Record<AwayItemKind, GlyphKind> = {
  needs: "needs",
  failed: "failed",
  done: "done",
};

/** 纯函数排序：始终把「待处理」排最前，其次「失败」，最后「已完成」，同级保持原序。 */
export function sortAwayItems(items: readonly AwaySummaryItem[]): AwaySummaryItem[] {
  return [...items].sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
}

export interface AwaySummaryProps {
  items: readonly AwaySummaryItem[];
  /** 标题，默认「离开期间摘要」。 */
  title?: string;
  /** 离席时间跨度说明（如「过去 3 小时」「昨晚 21:00 以来」）。 */
  since?: string;
  /** 收起按钮文案，默认「收起」。 */
  dismissLabel?: string;
  /** 是否默认处于收起为分隔线的状态。 */
  defaultDismissed?: boolean;
  /** 点击某一条时触发（用于跳转到对应锚点、审批项或版本）。 */
  onSelect?: (item: AwaySummaryItem) => void;
  /** 点击收起或重新展开时通知宿主。 */
  onDismissChange?: (dismissed: boolean) => void;
  label?: string;
  className?: string;
}

/**
 * AwaySummary：插入对话上次停留处的紧凑离席汇总卡。
 * 自动按「待处理 → 失败 → 已完成」排序，行尾复用 Band Design 原生 `<Glyph>`，操作按钮复用 `.btn sm ghost`。
 */
export function AwaySummary({
  items,
  title = "离开期间摘要",
  since,
  dismissLabel = "收起",
  defaultDismissed = false,
  onSelect,
  onDismissChange,
  label,
  className,
}: AwaySummaryProps) {
  const [dismissed, setDismissed] = useState(defaultDismissed);
  const sorted = useMemo(() => sortAwayItems(items), [items]);

  if (sorted.length === 0) return null;

  const setFold = (next: boolean) => {
    setDismissed(next);
    onDismissChange?.(next);
  };

  if (dismissed) {
    return (
      <div className={`band-away-folded${className ? ` ${className}` : ""}`}>
        <button
          type="button"
          className="btn sm ghost"
          aria-expanded="false"
          onClick={() => setFold(false)}
        >
          {title}（{sorted.length} 项）· 展开
        </button>
      </div>
    );
  }

  return (
    <section
      className={`band-away${className ? ` ${className}` : ""}`}
      aria-label={label ?? (since ? `${title} · ${since}` : title)}
    >
      <header className="band-away-head">
        <span className="band-away-title">{title}</span>
        {since && <span className="band-away-since">{since}</span>}
        <button
          type="button"
          className="btn sm ghost band-away-dismiss"
          aria-expanded="true"
          onClick={() => setFold(true)}
        >
          {dismissLabel}
        </button>
      </header>

      <ul className="band-away-list">
        {sorted.map((item) => {
          const inner = (
            <>
              <span className="band-away-main">
                <span className="sr-only">{KIND_SR[item.kind]}：</span>
                <span className="band-away-text">{item.text}</span>
                {item.sub && <span className="band-away-sub">{item.sub}</span>}
              </span>
              <span className="band-away-side">
                {item.actionLabel && <span className="band-away-action">{item.actionLabel}</span>}
                <Glyph kind={KIND_GLYPH[item.kind]} />
              </span>
            </>
          );

          return (
            <li key={item.id}>
              {onSelect ? (
                <button
                  type="button"
                  className="band-away-row band-away-row-btn"
                  data-kind={item.kind}
                  onClick={() => onSelect(item)}
                >
                  {inner}
                </button>
              ) : (
                <div className="band-away-row" data-kind={item.kind}>
                  {inner}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
