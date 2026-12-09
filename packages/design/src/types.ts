/**
 * Band Design 组件与展示纯函数所需的最小结构化类型定义。
 * 只描述展示层实际读取的字段，不绑定特定业务契约或插件 SDK 包，保持与宿主数据的结构兼容。
 */

/** 协作成员标识：人或 Agent。 */
export interface Actor {
  kind: "human" | "agent";
  id: string;
}

/** 成员展示项（含 Agent）：用于头像、显示名与 `@` 候选。 */
export interface MemberView {
  actor: Actor;
  displayName: string;
  roles?: readonly string[];
  roleLabels?: Record<string, string>;
}

/** 流程状态中的单个阶段格。 */
export type FlowCellState = "done" | "gate" | "wait" | "run" | "bad" | "todo";

export interface FlowCell {
  label: string;
  state: FlowCellState;
}

/** 流程当前状态词键。 */
export type FlowNow =
  | "approve"
  | "review"
  | "confirm"
  | "upload"
  | "input"
  | "running"
  | "queued"
  | "failed"
  | "stale"
  | "ready"
  | "done";

/** 项目流程进度投影。 */
export interface ProjectFlow {
  stages: readonly FlowCell[];
  step: number;
  steps: number;
  offset: number;
  now: FlowNow;
  by?: readonly string[] | undefined;
}

/** 回合状态（运行中与上一回合的最小结构化视图）。 */
export interface TurnState {
  current: {
    kind?: "project" | "workshop-edit";
    changeRequestId: string;
    number: number;
    agent: string;
    threadIds?: readonly string[];
    summary: string;
    steps: readonly string[];
    step: number;
    log: readonly string[];
    startedAt?: string;
    activity?: { note?: string; action?: string; at?: string };
    stopping?: { by: string };
    say?: readonly { id: string; text: string; ended?: boolean }[];
    usualMs?: number;
    stall?: { lastProgressAt: string; stallMs: number; noProgressMs: number };
    deliveryNotifiesNobody?: true;
  } | null;
  last: {
    kind?: "project" | "workshop-edit";
    number: number;
    log?: readonly string[];
    summary: string;
    at: string;
    outcome?: "delivered" | "failed";
    retryStage?: string;
    totalMs?: number;
    stoppedBy?: string;
    reason?: string;
    handBack?: readonly string[];
    autoStalled?: true;
  } | null;
  queue?: readonly unknown[];
}

/** 回执页脚判定所需的评论最小结构。 */
export interface ReceiptComment {
  kind: "comment" | "receipt" | "system";
  receipt?: {
    turnId?: string;
    durationMs?: number;
    outcome: "changed" | "no-change" | "needs-input" | "upstream";
    versionId?: string;
    files: readonly string[];
    firstVersion?: true;
    suggestUpstream?: string;
    workshopChange?: {
      commit: string;
      parentCommit: string;
      install: "installed" | "new-run" | "pending";
      withdrawn?: unknown;
    };
  };
}

/** 锚点定位信息。 */
export interface Anchor {
  id: string;
  versionId?: string;
  kind: string;
  payload: Record<string, unknown>;
  snapshot?: string;
}

/** 消息里的结构化引用。 */
export interface MessageRef {
  label: string;
  anchor?: Anchor;
  entityRef?: string;
  threadId?: string;
  versionId?: string;
  text?: string;
  source?: string;
}

/** 消息随正文附带的附件、引用、能力与连接器。 */
export interface MessageExtras {
  attachments?: string[];
  refs?: MessageRef[];
  capabilities?: string[];
  connectors?: string[];
}

/** Agent 能力（skill 或命令），供 `/` 菜单选用。 */
export interface Capability {
  id: string;
  name: string;
  kind: "skill" | "command";
  description?: string;
}

/** 外部连接器选项，供「+」菜单展示与切换。 */
export interface Connector {
  id: string;
  name: string;
  description?: string;
  builtIn: boolean;
  authorized: boolean;
  authorizeUrl?: string;
}

/** 已上传或导入完成的附件最小结构。 */
export interface UploadedAttachment {
  id: string;
  name: string;
  mime: string;
  size: number;
  existing?: true;
}
