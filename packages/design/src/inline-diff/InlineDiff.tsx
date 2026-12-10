import type { ReactNode } from "react";
import { diffText, type DiffToken } from "./diff";
import "./inline-diff.css";

export { diffText } from "./diff";
export type { DiffToken } from "./diff";

/** 单条改动的审阅结果状态。 */
export type DiffResolution = "pending" | "accepted" | "rejected";

/** 一处散文或字段改动。 */
export interface DiffChange {
  id: string;
  /** 位置标签（如「第 2 段 · 开场白」「条款 3.2」「README.md」）。 */
  location?: string;
  /** 修改说明（为什么改、对应哪条意见）。 */
  note?: string;
  /** 修改前原文。 */
  before: string;
  /** 修改后新文。 */
  after: string;
  /** 审阅状态：默认 `pending`；`accepted` 只显示新文，`rejected` 恢复原文。 */
  resolution?: DiffResolution;
  /** 宿主 / 锁定插件注入的逐条操作插槽（采纳、忽略、撤销、开意见等）。 */
  actions?: ReactNode;
}

export interface InlineDiffProps {
  /** 改动列表。 */
  changes: readonly DiffChange[];
  /** 展示模式：`inline` 在同一段落里标删改；`compare` 分栏对照原文与新文。默认 `inline`。 */
  mode?: "inline" | "compare";
  /** 卡片左上角标题，默认「变更对照」。 */
  title?: string;
  /** 右上角附加区（如视图切换分段、版本标）。 */
  headerEnd?: ReactNode;
  /** 按条注入宿主操作区（与 `change.actions` 互补）。 */
  renderActions?: (change: DiffChange) => ReactNode;
  /** 空态内容。 */
  empty?: ReactNode;
  /** 语义区域名，供读屏识别。 */
  label?: string;
  className?: string;
}

const RESOLUTION_LABELS: Record<Exclude<DiffResolution, "pending">, string> = {
  accepted: "已采纳",
  rejected: "已保留原文",
};

function renderTokens(tokens: readonly DiffToken[]) {
  return tokens.map((tok, i) => {
    if (tok.kind === "same") {
      // biome-ignore lint/suspicious/noArrayIndexKey: 静态 diff 片段序列
      return <span key={i}>{tok.text}</span>;
    }
    if (tok.kind === "del") {
      return (
        // biome-ignore lint/suspicious/noArrayIndexKey: 静态 diff 片段序列
        <del key={i} className="band-idiff-del">
          {tok.text}
        </del>
      );
    }
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: 静态 diff 片段序列
      <ins key={i} className="band-idiff-add">
        {tok.text}
      </ins>
    );
  });
}

/**
 * InlineDiff：面向非技术审校者与研发复核的散文/段落行内对比件。
 * 纯 props 展示件：不直接改写产物，采纳/忽略/撤销等状态变更通过 `actions` / `renderActions` 插槽由宿主或锁定插件承接。
 */
export function InlineDiff({
  changes,
  mode = "inline",
  title = "变更对照",
  headerEnd,
  renderActions,
  empty = "两个版本没有文字差异",
  label,
  className,
}: InlineDiffProps) {
  const pendingCount = changes.filter((c) => (c.resolution ?? "pending") === "pending").length;

  return (
    <section
      className={`band-idiff${className ? ` ${className}` : ""}`}
      aria-label={label ?? title}
    >
      <header className="band-idiff-head">
        <span className="band-idiff-title">{title}</span>
        {changes.length > 0 && (
          <span className="band-idiff-meta">
            共 {changes.length} 处{pendingCount < changes.length ? ` · 待确认 ${pendingCount}` : ""}
          </span>
        )}
        {headerEnd && <div className="band-idiff-head-end">{headerEnd}</div>}
      </header>

      {changes.length === 0 ? (
        <div className="band-idiff-empty">{empty}</div>
      ) : (
        <ol className="band-idiff-list">
          {changes.map((change) => {
            const state: DiffResolution = change.resolution ?? "pending";
            const slotActions = change.actions ?? renderActions?.(change);
            const tokens = state === "pending" ? diffText(change.before, change.after) : null;

            return (
              <li key={change.id} className="band-idiff-item" data-state={state}>
                {(change.location || change.note || state !== "pending") && (
                  <div className="band-idiff-item-head">
                    {change.location && <span className="band-idiff-loc">{change.location}</span>}
                    {change.note && <span className="band-idiff-note">{change.note}</span>}
                    {state !== "pending" && (
                      <span className="band-idiff-status" data-state={state}>
                        {RESOLUTION_LABELS[state]}
                      </span>
                    )}
                  </div>
                )}

                {state === "accepted" ? (
                  <p className="band-idiff-prose">{change.after}</p>
                ) : state === "rejected" ? (
                  <p className="band-idiff-prose">{change.before}</p>
                ) : mode === "compare" ? (
                  <div className="band-idiff-compare">
                    <div className="band-idiff-col">
                      <span className="band-idiff-col-label">改前</span>
                      <p className="band-idiff-prose">
                        {renderTokens(tokens!.filter((t) => t.kind !== "add"))}
                      </p>
                    </div>
                    <div className="band-idiff-col">
                      <span className="band-idiff-col-label">改后</span>
                      <p className="band-idiff-prose">
                        {renderTokens(tokens!.filter((t) => t.kind !== "del"))}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="band-idiff-prose">{renderTokens(tokens!)}</p>
                )}

                {slotActions && <div className="band-idiff-actions">{slotActions}</div>}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/** 变更摘要条目类型。 */
export type ChangeSummaryKind = "added" | "modified" | "removed";

/** 单条文件、章节或指标的变化摘要。 */
export interface ChangeSummaryItem {
  id: string;
  /** 变更对象名称（文件名、章节名或指标名）。 */
  name: string;
  kind: ChangeSummaryKind;
  /** 简短说明（如「补了年付说明」）。 */
  detail?: string;
  /** 新增行数或条数。 */
  added?: number;
  /** 删除行数或条数。 */
  removed?: number;
  /** 结构化值变化：改前 → 改后（适合数据分析、合规项、配置参数）。 */
  before?: string;
  after?: string;
}

export interface ChangeSummaryProps {
  items: readonly ChangeSummaryItem[];
  /** 标题，默认「变更摘要」。 */
  title?: string;
  /** 版本跨度说明（如 `v3 → v4`）。 */
  version?: string;
  /** 点击某条时触发（例如跳转到对应文件或锚点）。 */
  onSelect?: (item: ChangeSummaryItem) => void;
  label?: string;
  className?: string;
}

const KIND_BADGE: Record<ChangeSummaryKind, { short: string; sr: string }> = {
  added: { short: "增", sr: "新增" },
  modified: { short: "改", sr: "修改" },
  removed: { short: "删", sr: "删除" },
};

/**
 * ChangeSummary：版本间改动清单与数值变化摘要。
 * 既适合展示文件增删改计数（`+62 -8`），也适合展示业务指标或配置项的「改前 → 改后」。
 */
export function ChangeSummary({
  items,
  title = "变更摘要",
  version,
  onSelect,
  label,
  className,
}: ChangeSummaryProps) {
  const totalAdd = items.reduce((sum, x) => sum + (x.added ?? 0), 0);
  const totalDel = items.reduce((sum, x) => sum + (x.removed ?? 0), 0);
  const hasLineCounts = items.some((x) => x.added !== undefined || x.removed !== undefined);

  return (
    <section
      className={`band-csum${className ? ` ${className}` : ""}`}
      aria-label={label ?? title}
    >
      <header className="band-csum-head">
        <span className="band-csum-title">{title}</span>
        {version && <span className="band-csum-version">{version}</span>}
        <span className="band-csum-stats">
          <span>{items.length} 项</span>
          {hasLineCounts && (
            <>
              <span className="band-csum-add">+{totalAdd}</span>
              <span className="band-csum-del">-{totalDel}</span>
            </>
          )}
        </span>
      </header>

      <ul className="band-csum-list">
        {items.map((item) => {
          const kb = KIND_BADGE[item.kind];
          const content = (
            <>
              <span className="band-csum-kind" data-kind={item.kind} aria-hidden="true">
                {kb.short}
              </span>
              <span className="band-csum-main">
                <span className="sr-only">{kb.sr}：</span>
                <span className="band-csum-name">{item.name}</span>
                {item.detail && <span className="band-csum-detail">{item.detail}</span>}
              </span>
              {(item.before !== undefined ||
                item.after !== undefined ||
                item.added !== undefined ||
                item.removed !== undefined) && (
                <span className="band-csum-right">
                  {item.before !== undefined && item.after !== undefined ? (
                    <>
                      <span>{item.before}</span>
                      <span className="band-csum-arrow" aria-hidden="true">
                        →
                      </span>
                      <span className="band-csum-after">{item.after}</span>
                    </>
                  ) : (
                    <>
                      {item.added !== undefined && (
                        <span className="band-csum-add">+{item.added}</span>
                      )}
                      {item.removed !== undefined && (
                        <span className="band-csum-del">-{item.removed}</span>
                      )}
                    </>
                  )}
                </span>
              )}
            </>
          );

          return (
            <li key={item.id}>
              {onSelect ? (
                <button
                  type="button"
                  className="band-csum-row band-csum-row-btn"
                  onClick={() => onSelect(item)}
                >
                  {content}
                </button>
              ) : (
                <div className="band-csum-row">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
