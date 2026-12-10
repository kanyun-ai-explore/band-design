import {
  type CSSProperties,
  Fragment,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import "./activity-log.css";
import {
  type ActivityAgent,
  type ActivityEntry,
  type ActivityRailEdge,
  layoutActivityLog,
} from "./model";

export { agentMarkCells, layoutActivityLog } from "./model";
export type {
  ActivityAgent,
  ActivityBadge,
  ActivityBadgeTone,
  ActivityChip,
  ActivityEntry,
  ActivityKind,
  ActivityLayout,
  ActivityRailEdge,
  ActivityRowLayout,
  ActivityStatus,
  RailTone,
} from "./model";

export interface ActivityLogProps {
  /** 按时间顺序追加的活动条目。 */
  entries: readonly ActivityEntry[];
  /** 参与执行的 Agent 定义（提供显示名、非状态色与可选运行载体）。 */
  agents?: readonly ActivityAgent[];
  /** 卡片左上角标题，默认「执行记录」。 */
  title?: string;
  /** 标题右侧的任务副标题（如需求名或回合目标）。 */
  task?: string;
  /** 右上角状态/计数自定义区；不传时运行中显示「处理中」，否则显示「N 条记录」。 */
  summary?: ReactNode;
  /** 按条目注入宿主或锁定插件的操作区（如批准、停止、查看详情）。 */
  renderActions?: (entry: ActivityEntry) => ReactNode;
  /** 没有任何条目时显示的空态内容。 */
  empty?: ReactNode;
  /** 语义区域名，供读屏识别；不传默认取 title。 */
  label?: string;
  className?: string;
}

interface Point {
  x: number;
  y: number;
}

const LANE_GAP = 14;
const LANE_BASE_X = 6;

function edgePath(from: Point, to: Point, kind: ActivityRailEdge["kind"]): string {
  if (kind === "straight" || Math.abs(from.x - to.x) < 0.5) {
    return `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
  }
  const dy = to.y - from.y;
  const bend = Math.min(18, Math.max(8, Math.abs(dy) * 0.42));
  if (kind === "fork") {
    const midY = from.y + bend;
    return `M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${from.y + bend * 0.35}, ${to.x} ${midY + 6} L ${to.x} ${to.y}`;
  }
  // merge: 先沿子轨向下走，接近主轨节点时平滑弯回
  const joinStartY = Math.max(from.y, to.y - bend - 6);
  return `M ${from.x} ${from.y} L ${from.x} ${joinStartY} C ${from.x} ${to.y - bend * 0.2}, ${to.x} ${joinStartY + bend * 0.4}, ${to.x} ${to.y}`;
}

/**
 * ActivityLog：叙事化活动流。
 * 用自然语言句子、实体 chip、行内引用与轻量分叉轨道呈现单 Agent 或多 Worker 的执行过程。
 * 纯 props 展示件：不读 ctx、不直接执行写操作；需要人拍板的交互通过 `entry.actions` 或 `renderActions` 插槽由宿主/锁定插件注入。
 */
export function ActivityLog({
  entries,
  agents,
  title = "执行记录",
  task,
  summary,
  renderActions,
  empty = "暂无执行记录",
  label,
  className,
}: ActivityLogProps) {
  const layout = useMemo(() => layoutActivityLog(entries, agents), [entries, agents]);
  const bodyRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef(new Map<number, HTMLSpanElement>());
  const [points, setPoints] = useState<Map<number, Point>>(() => new Map());

  const railWidth = Math.max(20, LANE_BASE_X * 2 + (layout.laneCount - 1) * LANE_GAP + 8);

  const measure = useCallback(() => {
    const body = bodyRef.current;
    if (!body) return;
    const base = body.getBoundingClientRect();
    const next = new Map<number, Point>();
    for (const [idx, el] of nodeRefs.current) {
      const r = el.getBoundingClientRect();
      next.set(idx, {
        x: r.left - base.left + r.width / 2,
        y: r.top - base.top + r.height / 2,
      });
    }
    setPoints(next);
  }, []);

  const useIsoEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

  useIsoEffect(() => {
    measure();
    const body = bodyRef.current;
    if (!body || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(body);
    return () => ro.disconnect();
  }, [measure, layout.rows.length, layout.laneCount]);

  const setNodeRef = useCallback(
    (index: number) => (el: HTMLSpanElement | null) => {
      if (el) nodeRefs.current.set(index, el);
      else nodeRefs.current.delete(index);
    },
    [],
  );

  const summaryNode =
    summary !== undefined ? (
      summary
    ) : layout.running ? (
      <>
        <span className="band-alog-live-dot" aria-hidden="true" />
        <span>处理中</span>
      </>
    ) : (
      <span>{entries.length} 条记录</span>
    );

  return (
    <section
      className={`band-alog${className ? ` ${className}` : ""}`}
      aria-label={label ?? (task ? `${title}：${task}` : title)}
      style={{ "--band-alog-rail-w": `${railWidth}px` } as CSSProperties}
    >
      <header className="band-alog-head">
        <span className="band-alog-title">{title}</span>
        {task && <span className="band-alog-task">{task}</span>}
        <span
          className="band-alog-summary"
          data-running={layout.running ? "" : undefined}
          aria-live="polite"
        >
          {summaryNode}
        </span>
      </header>

      {layout.rows.length === 0 ? (
        <div className="band-alog-empty">{empty}</div>
      ) : (
        <div className="band-alog-body" ref={bodyRef}>
          <svg className="band-alog-rail" aria-hidden="true">
            {layout.edges.map((edge) => {
              const from = points.get(edge.fromIndex);
              const to = points.get(edge.toIndex);
              if (!from || !to) return null;
              return (
                <path
                  key={edge.id}
                  className="band-alog-edge"
                  data-kind={edge.kind}
                  data-tone={edge.tone}
                  d={edgePath(from, to, edge.kind)}
                />
              );
            })}
          </svg>

          <ol className="band-alog-list">
            {layout.rows.map((row) => {
              const { entry, agent, lane, showGroup, tone, srKind, index } = row;
              const slotActions = entry.actions ?? renderActions?.(entry);
              const runtimeLabel = entry.runtime ?? agent?.runtime;
              return (
                <Fragment key={entry.id}>
                  {showGroup && (
                    <li className="band-alog-group" role="presentation">
                      {entry.group}
                    </li>
                  )}
                  <li
                    className="band-alog-row"
                    data-kind={entry.kind}
                    data-tone={tone}
                    data-lane={lane}
                  >
                    <span className="band-alog-node-col" aria-hidden="true">
                      <span
                        ref={setNodeRef(index)}
                        className="band-alog-node"
                        style={{ "--lane": lane } as CSSProperties}
                      />
                    </span>

                    <div className="band-alog-main">
                      <div className="band-alog-sentence">
                        <span className="sr-only">{srKind}：</span>
                        {agent && (
                          <span className="band-alog-agent">
                            <span
                              className="band-alog-mark"
                              style={{ "--mark-color": agent.color } as CSSProperties}
                              aria-hidden="true"
                            >
                              {agent.cells.map((on, ci) => (
                                // biome-ignore lint/suspicious/noArrayIndexKey: 固定 9 格像素矩阵
                                <i key={ci} data-on={on ? "" : undefined} />
                              ))}
                            </span>
                            <span>{agent.name}</span>
                          </span>
                        )}
                        <span className="band-alog-action">{entry.action}</span>
                        {entry.chip &&
                          (entry.chip.href ? (
                            <a className="band-alog-chip" href={entry.chip.href}>
                              {entry.chip.icon && (
                                <span className="band-alog-chip-icon" aria-hidden="true">
                                  {entry.chip.icon}
                                </span>
                              )}
                              <span className="band-alog-chip-label">{entry.chip.label}</span>
                            </a>
                          ) : entry.chip.onClick ? (
                            <button
                              type="button"
                              className="band-alog-chip band-alog-chip-btn"
                              onClick={entry.chip.onClick}
                            >
                              {entry.chip.icon && (
                                <span className="band-alog-chip-icon" aria-hidden="true">
                                  {entry.chip.icon}
                                </span>
                              )}
                              <span className="band-alog-chip-label">{entry.chip.label}</span>
                            </button>
                          ) : (
                            <span className="band-alog-chip">
                              {entry.chip.icon && (
                                <span className="band-alog-chip-icon" aria-hidden="true">
                                  {entry.chip.icon}
                                </span>
                              )}
                              <span className="band-alog-chip-label">{entry.chip.label}</span>
                            </span>
                          ))}
                        {entry.after && <span className="band-alog-after">{entry.after}</span>}
                        {entry.badge && (
                          <span
                            className="band-alog-badge"
                            data-tone={entry.badge.tone ?? "neutral"}
                          >
                            {entry.badge.label}
                          </span>
                        )}
                        {runtimeLabel && <span className="band-alog-runtime">{runtimeLabel}</span>}
                      </div>

                      {entry.quote && (
                        <blockquote className="band-alog-quote">{entry.quote}</blockquote>
                      )}

                      {entry.answer ? (
                        <div className="band-alog-answer">{entry.answer}</div>
                      ) : (
                        slotActions && <div className="band-alog-actions">{slotActions}</div>
                      )}
                    </div>

                    {entry.at && <time className="band-alog-time">{entry.at}</time>}
                  </li>
                </Fragment>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}
