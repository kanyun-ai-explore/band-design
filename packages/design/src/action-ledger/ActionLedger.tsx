import { type ReactNode, useMemo, useState } from "react";
import "./action-ledger.css";
import { computeUndoImpact, type LedgerEntry } from "./model";

export { computeUndoImpact } from "./model";
export type { LedgerEntry, UndoImpact } from "./model";

export interface ActionLedgerProps {
  entries: readonly LedgerEntry[];
  /** 标题，默认「变更账本」。 */
  title?: string;
  /** 执行者名称（如「支付执行者」「Rondo」）。 */
  agent?: string;
  /** 当前已被撤销的条目 id 列表（受控）。 */
  undoneIds?: readonly string[];
  /** 宿主确认撤销时触发，回传目标与所有可逆下游依赖 id。 */
  onUndo?: (ids: string[]) => void;
  /** 宿主重新应用单条已撤销项时触发。 */
  onRedo?: (id: string) => void;
  /** 自定义右侧操作区（若需要完全由锁定插件控制按钮）。 */
  renderAction?: (entry: LedgerEntry, undone: boolean) => ReactNode;
  empty?: ReactNode;
  label?: string;
  className?: string;
}

/**
 * ActionLedger：写操作与级联回滚账本。
 * 列出 Agent 在仓库、Worktree、云沙箱或外部系统留下的写操作；点击「撤销」时原地高亮受影响的下游项
 * 与无法自动撤回的外部副作用，并给出触屏友好的原地确认条，不依赖悬停预演。
 */
export function ActionLedger({
  entries,
  title = "变更账本",
  agent,
  undoneIds = [],
  onUndo,
  onRedo,
  renderAction,
  empty = "暂无写操作记录",
  label,
  className,
}: ActionLedgerProps) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const undoneSet = useMemo(() => new Set(undoneIds), [undoneIds]);

  const impact = useMemo(() => {
    if (!confirmId) return null;
    return computeUndoImpact(entries, confirmId, undoneSet);
  }, [entries, confirmId, undoneSet]);

  const undoHighlight = useMemo(() => new Set(impact?.undoIds ?? []), [impact]);
  const blockedHighlight = useMemo(() => new Set(impact?.blockedIds ?? []), [impact]);

  const requestUndo = (id: string) => {
    const calc = computeUndoImpact(entries, id, undoneSet);
    // 有级联影响或不可逆下游项时先原地预演并确认；单条无依赖也可直接确认防误触
    if (calc.undoIds.length > 0) {
      setConfirmId((cur) => (cur === id ? null : id));
    }
  };

  const commitUndo = () => {
    if (!confirmId || !impact || impact.undoIds.length === 0) return;
    onUndo?.(impact.undoIds);
    setConfirmId(null);
  };

  return (
    <section
      className={`band-ledger${className ? ` ${className}` : ""}`}
      aria-label={label ?? (agent ? `${title}：${agent}` : title)}
    >
      <header className="band-ledger-head">
        <span className="band-ledger-title">{title}</span>
        {agent && <span className="band-ledger-agent">{agent}</span>}
        <span className="band-ledger-stats">
          {entries.length} 项改动{undoneSet.size > 0 ? ` · 已撤销 ${undoneSet.size}` : ""}
        </span>
      </header>

      {entries.length === 0 ? (
        <div className="band-ledger-empty">{empty}</div>
      ) : (
        <ol className="band-ledger-list">
          {entries.map((entry) => {
            const undone = undoneSet.has(entry.id);
            const isUndoImpact = undoHighlight.has(entry.id);
            const isBlocked = blockedHighlight.has(entry.id);
            const impactAttr = isUndoImpact ? "undo" : isBlocked ? "blocked" : undefined;
            const isConfirming = confirmId === entry.id && impact !== null;

            return (
              <li
                key={entry.id}
                className="band-ledger-item"
                data-undone={undone ? "" : undefined}
                data-impact={impactAttr}
              >
                <div className="band-ledger-row">
                  <span className="band-ledger-sys" title={entry.system}>
                    {entry.icon ?? entry.system}
                  </span>

                  <div className="band-ledger-main">
                    <div className="band-ledger-line">
                      <span className="band-ledger-action">{entry.action}</span>
                      {entry.target && <span className="band-ledger-target">{entry.target}</span>}
                      {isUndoImpact && entry.id !== confirmId && (
                        <span className="band-ledger-impact-tag" data-kind="undo">
                          将连带撤销
                        </span>
                      )}
                      {isBlocked && (
                        <span className="band-ledger-impact-tag" data-kind="blocked">
                          外部不可逆
                        </span>
                      )}
                    </div>

                    {entry.change && (
                      <div className="band-ledger-change">
                        <span>{entry.change[0]}</span>
                        <span aria-hidden="true">→</span>
                        <span className="band-ledger-after">{entry.change[1]}</span>
                      </div>
                    )}

                    {entry.detail && <div className="band-ledger-detail">{entry.detail}</div>}
                  </div>

                  <div className="band-ledger-right">
                    {entry.at && <time className="band-ledger-time">{entry.at}</time>}
                    {renderAction ? (
                      renderAction(entry, undone)
                    ) : undone ? (
                      onRedo && (
                        <button
                          type="button"
                          className="band-ledger-btn"
                          onClick={() => onRedo(entry.id)}
                        >
                          重做
                        </button>
                      )
                    ) : entry.reversible === false ? (
                      <span className="band-ledger-fixed">不可撤销</span>
                    ) : (
                      onUndo && (
                        <button
                          type="button"
                          className="band-ledger-btn"
                          aria-expanded={isConfirming}
                          onClick={() => requestUndo(entry.id)}
                        >
                          撤销
                        </button>
                      )
                    )}
                  </div>
                </div>

                {isConfirming && impact && (
                  <div className="band-ledger-confirm" role="region" aria-label="确认撤销范围">
                    <span>
                      将撤销 <b>{impact.undoIds.length}</b> 项
                      {impact.blockedIds.length > 0
                        ? `，另有 ${impact.blockedIds.length} 项外部操作无法自动撤回`
                        : ""}
                      。
                    </span>
                    <div className="band-ledger-confirm-actions">
                      <button
                        type="button"
                        className="band-ledger-btn"
                        onClick={() => setConfirmId(null)}
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        className="band-ledger-btn"
                        data-primary=""
                        onClick={commitUndo}
                      >
                        确认撤销
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
