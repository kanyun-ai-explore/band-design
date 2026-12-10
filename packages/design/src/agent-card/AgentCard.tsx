import type { ReactNode } from "react";
import { Avatar, Glyph, type GlyphKind } from "../ui";
import "./agent-card.css";

export type AgentCardStatus = "idle" | "working" | "needs" | "queued" | "done" | "failed";

export interface AgentCardProps {
  /** Agent 唯一标识（用于生成稳定的默认头像）。 */
  id: string;
  /** 显示名称（如 `Rondo`、`文案审校`）。 */
  name: string;
  /** 角色或分工说明（如 `负责定稿与排版`）。 */
  role?: string;
  /** 当前状态：`idle` 空闲、`working` 运行中、`needs` 待处理（仅宿主级）、`queued` 排队中、`done` 已完成、`failed` 失败。 */
  status?: AgentCardStatus;
  /** 当前正在执行或刚完成的任务摘要。 */
  task?: string;
  /** 底部补充元信息（如模型名、已用时间、运行环境）。 */
  meta?: string;
  /** 自定义头像节点；不传时使用 Band Design 原生 `<Avatar agent />`。 */
  avatar?: ReactNode;
  /** 宿主注入的操作区（如「查看轨迹」「停止」「重试」）。 */
  actions?: ReactNode;
  /** 表面样式：`sunk` 落在纸面内无边框，`card` 独立单圈细边卡片。 */
  surface?: "sunk" | "card";
  className?: string;
}

const STATUS_WORD: Record<AgentCardStatus, string> = {
  idle: "空闲",
  working: "运行中",
  needs: "待处理",
  queued: "排队中",
  done: "已完成",
  failed: "失败",
};

const STATUS_GLYPH: Record<AgentCardStatus, GlyphKind> = {
  idle: "",
  working: "working",
  needs: "needs",
  queued: "queued",
  done: "done",
  failed: "failed",
};

/**
 * AgentCard：Agent 成员与任务状态卡。
 * 展示团队中每个 Agent 的身份、职责、当前任务与状态，行尾复用 Band Design 原生 `<Glyph>`，操作交由宿主 `actions` 插槽。
 */
export function AgentCard({
  id,
  name,
  role,
  status = "idle",
  task,
  meta,
  avatar,
  actions,
  surface = "sunk",
  className,
}: AgentCardProps) {
  const glyphKind = STATUS_GLYPH[status];

  return (
    <article
      className={`band-acard${className ? ` ${className}` : ""}`}
      data-status={status}
      data-surface={surface}
      aria-label={`${name}：${STATUS_WORD[status]}`}
    >
      <div className="band-acard-head">
        {avatar ?? <Avatar id={id} name={name} agent size="sm" decorative />}
        <div className="band-acard-ident">
          <div className="band-acard-name-row">
            <span className="band-acard-name">{name}</span>
            {role && <span className="band-acard-role">{role}</span>}
          </div>
        </div>
        <span className="band-acard-status">
          <span>{STATUS_WORD[status]}</span>
          {glyphKind && <Glyph kind={glyphKind} />}
        </span>
      </div>

      {task && <p className="band-acard-task">{task}</p>}

      {(meta || actions) && (
        <div className="band-acard-foot">
          {meta && <span className="band-acard-meta">{meta}</span>}
          {actions && <div className="band-acard-actions">{actions}</div>}
        </div>
      )}
    </article>
  );
}
