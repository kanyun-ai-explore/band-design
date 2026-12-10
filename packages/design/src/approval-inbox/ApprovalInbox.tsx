import { ChevronDown, ChevronRight } from "lucide-react";
import { type ReactNode, useId, useMemo, useState } from "react";
import { Icon } from "../icon";
import { Glyph, type GlyphKind } from "../ui";
import "./approval-inbox.css";

/** 任务在收件箱中的状态。 */
export type ApprovalInboxStatus = "waiting" | "failed" | "running" | "done";

/** 风险等级标签。 */
export type ApprovalInboxRisk = "high" | "medium";

/** 展开区里的一条最近步骤。 */
export interface ApprovalInboxStep {
  label: string;
  time?: string;
}

/** 审批与任务收件箱的单条项。 */
export interface ApprovalInboxItem {
  id: string;
  title: string;
  description?: string;
  status: ApprovalInboxStatus;
  /** 发起方（如 Agent / PM / 工坊名）。 */
  source?: string;
  /** 可选运行载体标（如 `Cloud · 4C8G`、`SSH · gpu-02`、`Local`）。 */
  runtime?: string;
  /** 风险等级；仅在需要人重点关注时标注。 */
  risk?: ApprovalInboxRisk;
  /** 已用时间或最近时刻（如 `4 分钟`、`09:22`）。 */
  time?: string;
  /** 轻量附注列表（如 `["3 个文件", "12 项测试通过"]`）。 */
  metrics?: readonly string[];
  /** 展开后展示的上下文摘要或影响说明。 */
  preview?: string;
  /** 展开后展示的最近执行步骤。 */
  steps?: readonly ApprovalInboxStep[];
  /** 宿主 / 锁定插件注入的操作区（批准、驳回、重试、打开等）。 */
  actions?: ReactNode;
}

export type ApprovalInboxView = "list" | "board";
export type ApprovalInboxFilter = "all" | "needs" | "running" | "done";

export interface ApprovalInboxBuckets {
  needs: ApprovalInboxItem[];
  running: ApprovalInboxItem[];
  done: ApprovalInboxItem[];
}

/** 纯函数分组：`waiting` 与 `failed` 归入「待处理」，供列表筛选与三列看板共用。 */
export function groupInboxItems(items: readonly ApprovalInboxItem[]): ApprovalInboxBuckets {
  const buckets: ApprovalInboxBuckets = { needs: [], running: [], done: [] };
  for (const item of items) {
    if (item.status === "waiting" || item.status === "failed") buckets.needs.push(item);
    else if (item.status === "running") buckets.running.push(item);
    else buckets.done.push(item);
  }
  return buckets;
}

export interface ApprovalInboxProps {
  items: readonly ApprovalInboxItem[];
  /** 标题，默认「审批与任务」。 */
  title?: string;
  /** 初始视图：默认 `list`，宽屏可切 `board`（≤ 620px 自动收成单列）。 */
  defaultView?: ApprovalInboxView;
  /** 是否允许在列表与看板间切换，默认 `true`。 */
  allowViewSwitch?: boolean;
  /** 初始展开的条目 id。 */
  defaultExpandedId?: string;
  /** 按条注入宿主/锁定插件操作插槽。 */
  renderActions?: (item: ApprovalInboxItem) => ReactNode;
  /** 空态内容。 */
  empty?: ReactNode;
  label?: string;
  className?: string;
}

const STATUS_SR: Record<ApprovalInboxStatus, string> = {
  waiting: "待处理",
  failed: "失败",
  running: "运行中",
  done: "已完成",
};

const STATUS_GLYPH: Record<ApprovalInboxStatus, GlyphKind> = {
  waiting: "needs",
  failed: "failed",
  running: "working",
  done: "seen",
};

const RISK_LABEL: Record<ApprovalInboxRisk, string> = {
  high: "高风险",
  medium: "待复核",
};

/**
 * ApprovalInbox：异步审批与后台任务收件箱。
 * 按「待处理 / 运行中 / 已完成」收束，行尾复用 Band Design 原生 `<Glyph>`（延长记号、电平条、红标、浅勾），
 * 点击任意行原地展开步骤与影响说明，写操作全部通过 `actions` / `renderActions` 插槽交由宿主或锁定插件承接。
 */
export function ApprovalInbox({
  items,
  title = "审批与任务",
  defaultView = "list",
  allowViewSwitch = true,
  defaultExpandedId,
  renderActions,
  empty = "当前没有待处理项",
  label,
  className,
}: ApprovalInboxProps) {
  const uid = useId();
  const [view, setView] = useState<ApprovalInboxView>(defaultView);
  const [filter, setFilter] = useState<ApprovalInboxFilter>("all");
  const [expandedId, setExpandedId] = useState<string | null>(defaultExpandedId ?? null);

  const buckets = useMemo(() => groupInboxItems(items), [items]);

  const filtered = useMemo(() => {
    if (filter === "all") return items;
    return buckets[filter];
  }, [items, buckets, filter]);

  const toggle = (id: string) => setExpandedId((cur) => (cur === id ? null : id));

  const renderCard = (item: ApprovalInboxItem) => {
    const open = expandedId === item.id;
    const detailId = `${uid}-d-${item.id}`;
    const slotActions = item.actions ?? renderActions?.(item);
    const hasDetail = Boolean(
      item.preview || (item.steps && item.steps.length > 0) || slotActions,
    );

    return (
      <li key={item.id} className="band-inbox-item" data-open={open ? "" : undefined}>
        <button
          type="button"
          className="band-inbox-row"
          aria-expanded={hasDetail ? open : undefined}
          aria-controls={hasDetail && open ? detailId : undefined}
          onClick={() => hasDetail && toggle(item.id)}
        >
          <span className="band-inbox-chev" aria-hidden="true">
            {hasDetail ? <Icon icon={open ? ChevronDown : ChevronRight} size={16} /> : null}
          </span>
          <span className="band-inbox-main">
            <span className="band-inbox-item-top">
              <span className="sr-only">{STATUS_SR[item.status]}：</span>
              <span className="band-inbox-item-title">{item.title}</span>
              {item.risk && (
                <span className="band-inbox-pill" data-tone={item.risk}>
                  {RISK_LABEL[item.risk]}
                </span>
              )}
              {item.runtime && (
                <span className="band-inbox-pill" data-mono="">
                  {item.runtime}
                </span>
              )}
            </span>
            {item.description && <span className="band-inbox-desc">{item.description}</span>}
            {(item.source || (item.metrics && item.metrics.length > 0)) && (
              <span className="band-inbox-meta">
                {item.source && <span>{item.source}</span>}
                {item.metrics?.map((m) => (
                  <span key={m}>{m}</span>
                ))}
              </span>
            )}
          </span>
          <span className="band-inbox-side">
            {item.time && <span>{item.time}</span>}
            <Glyph kind={STATUS_GLYPH[item.status]} />
          </span>
        </button>

        {hasDetail && open && (
          <div id={detailId} className="band-inbox-detail">
            {item.preview && <p className="band-inbox-quote">{item.preview}</p>}
            {item.steps && item.steps.length > 0 && (
              <ol className="band-inbox-steps">
                {item.steps.map((s, idx) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: 展开步骤按序展示
                  <li key={idx} className="band-inbox-step">
                    <span>{s.label}</span>
                    {s.time && <span className="band-inbox-step-time">{s.time}</span>}
                  </li>
                ))}
              </ol>
            )}
            {slotActions && <div className="band-inbox-actions">{slotActions}</div>}
          </div>
        )}
      </li>
    );
  };

  return (
    <section
      className={`band-inbox${className ? ` ${className}` : ""}`}
      aria-label={label ?? title}
    >
      <header className="band-inbox-head">
        <span className="band-inbox-title">{title}</span>
        <span className="band-inbox-counts">
          {buckets.needs.length > 0 ? `${buckets.needs.length} 项待处理` : `${items.length} 项`}
        </span>

        <div className="band-inbox-controls">
          {view === "list" && (
            <div className="band-inbox-tabs" role="tablist" aria-label="按状态筛选">
              {(
                [
                  ["all", "全部", items.length, false],
                  ["needs", "待处理", buckets.needs.length, buckets.needs.length > 0],
                  ["running", "运行中", buckets.running.length, false],
                  ["done", "已完成", buckets.done.length, false],
                ] as const
              ).map(([key, text, count, warn]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={filter === key}
                  data-warn={warn ? "" : undefined}
                  className="band-inbox-tab"
                  onClick={() => setFilter(key)}
                >
                  <span>{text}</span>
                  <span className="band-inbox-tab-n">{count}</span>
                </button>
              ))}
            </div>
          )}

          {allowViewSwitch && (
            <div
              className="band-inbox-tabs band-inbox-view-switch"
              role="tablist"
              aria-label="视图切换"
            >
              <button
                type="button"
                role="tab"
                aria-selected={view === "list"}
                className="band-inbox-tab"
                onClick={() => setView("list")}
              >
                列表
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === "board"}
                className="band-inbox-tab"
                onClick={() => setView("board")}
              >
                看板
              </button>
            </div>
          )}
        </div>
      </header>

      {items.length === 0 ? (
        <div className="band-inbox-empty">{empty}</div>
      ) : view === "board" ? (
        <div className="band-inbox-board">
          {(
            [
              ["needs", "待处理", buckets.needs],
              ["running", "运行中", buckets.running],
              ["done", "已完成", buckets.done],
            ] as const
          ).map(([colKey, colTitle, colItems]) => (
            <div key={colKey} className="band-inbox-col">
              <div className="band-inbox-col-head" data-col={colKey}>
                <span>{colTitle}</span>
                <span className="band-inbox-col-count">{colItems.length}</span>
              </div>
              {colItems.length === 0 ? (
                <div className="band-inbox-col-empty">暂无</div>
              ) : (
                <ul className="band-inbox-list">{colItems.map(renderCard)}</ul>
              )}
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="band-inbox-empty">{empty}</div>
      ) : (
        <ul className="band-inbox-list">{filtered.map(renderCard)}</ul>
      )}
    </section>
  );
}
