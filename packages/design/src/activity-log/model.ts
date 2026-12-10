import type { ReactNode } from "react";

/** 事件语义类型：决定读屏前缀、圆点语义与视觉层次。 */
export type ActivityKind =
  | "read"
  | "edit"
  | "tool"
  | "message"
  | "test"
  | "ask"
  | "done"
  | "error";

/** 单条记录的运行状态。 */
export type ActivityStatus = "running" | "done" | "failed";

/** 行内结果徽标语义色；不传按中性灰绘制。 */
export type ActivityBadgeTone = "neutral" | "ok" | "bad" | "warn" | "accent";

/** 行内实体 chip（文件、文档、外部工具、PR 等）。 */
export interface ActivityChip {
  label: string;
  icon?: ReactNode;
  href?: string;
  onClick?: () => void;
}

/** 行内结果徽标（如「12/12 通过」「4 项待改」）。 */
export interface ActivityBadge {
  label: string;
  tone?: ActivityBadgeTone;
}

/** 参与执行的 Agent 定义；id 决定稳定的 3×3 像素标记与非状态色序号。 */
export interface ActivityAgent {
  id: string;
  name: string;
  /** 可选自定义颜色（建议传 CSS token，不传按 Band 头像五色自动分配）。 */
  color?: string;
  /** 可选运行载体标签（如 Local worktree / SSH / Cloud 4C8G）。 */
  runtime?: string;
}

/** 单条叙事活动记录。 */
export interface ActivityEntry {
  id: string;
  kind: ActivityKind;
  /** 对应 `agents` 里的 id；省略表示主线或系统事件。 */
  agent?: string;
  /** 面向人读的自然语言动作描述（如「读取了需求文档」）。 */
  action: string;
  /** 关联实体 chip（文件、渠道、PR、页面等）。 */
  chip?: ActivityChip;
  /** 紧跟在 chip 或 action 后的补充短语（如 `+184`、`+62 -8`、「到测试环境」）。 */
  after?: string;
  /** 行内引用卡片（Agent 留言、摘录或需要确认的问题正文）。 */
  quote?: string;
  /** 结果徽标（测试通过/失败、合规命中等）。 */
  badge?: ActivityBadge;
  /** 状态：默认 `done`；`running` 会高亮为当前推进节点。 */
  status?: ActivityStatus;
  /** 展示用时刻（如 `09:12`）；调用方格式化后传入。 */
  at?: string;
  /** 阶段分组标题（如「计划」「构建」「验证」「交付」）；变化时在轨道旁显示阶段名。 */
  group?: string;
  /** 子 Agent 支线 id：首次出现时从主轨平滑弯出独立轨道。 */
  thread?: string;
  /** 合入主轨的子支线 id 列表：对应支线在此节点平滑弯回主轨。 */
  merges?: readonly string[];
  /** 可选运行环境短标签（单条覆写，如 `worktree: pricing-v2`）。 */
  runtime?: string;
  /** `ask` 类节点已落定后的回执文案（如「已批准」「暂不发布」）。 */
  answer?: string;
  /** 宿主 / 锁定插件注入的操作插槽；展示件本身不持有写操作。 */
  actions?: ReactNode;
}

/** 轨道节点视觉状态。 */
export type RailTone = "done" | "running" | "failed" | "warn" | "ok";

export interface ActivityRowLayout {
  entry: ActivityEntry;
  index: number;
  /** 轨道列号：0 为主轨，>=1 为并行子支线。 */
  lane: number;
  /** 是否需要在本行上方展示新的阶段标题。 */
  showGroup: boolean;
  /** 解析后的 Agent 展示信息。 */
  agent?: {
    id: string;
    name: string;
    color: string;
    runtime?: string;
    cells: readonly boolean[];
  };
  tone: RailTone;
  /** 读屏用的中文事件类型前缀。 */
  srKind: string;
}

export interface ActivityRailEdge {
  id: string;
  fromIndex: number;
  fromLane: number;
  toIndex: number;
  toLane: number;
  kind: "straight" | "fork" | "merge";
  tone: "normal" | "active" | "failed";
}

export interface ActivityLayout {
  rows: ActivityRowLayout[];
  edges: ActivityRailEdge[];
  laneCount: number;
  running: boolean;
}

const AVATAR_TONES = [
  "var(--av1)",
  "var(--av2)",
  "var(--av3)",
  "var(--av4)",
  "var(--av5)",
] as const;

const KIND_LABELS: Record<ActivityKind, string> = {
  read: "读取",
  edit: "修改",
  tool: "工具",
  message: "留言",
  test: "验证",
  ask: "需要确认",
  done: "完成",
  error: "失败",
};

/** 稳定哈希，用于根据 agent id 生成像素标记与非状态色。 */
function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * 为每个 Agent 生成对称的 3×3 像素标记（9 格布尔值）：
 * 左右对称且至少亮 4 格，视觉克制、可辨识，不用机器人或星星图标。
 */
export function agentMarkCells(id: string): readonly boolean[] {
  const h = hashId(id);
  const cells = [false, false, false, false, true, false, false, false, false];
  // 3 行里每行的左列与中列由哈希位决定，右列镜像左列
  const b0 = Boolean(h & 1);
  const b1 = Boolean(h & 2);
  const b2 = Boolean(h & 4);
  const b3 = Boolean(h & 8);
  const b4 = Boolean(h & 16);
  cells[0] = b0;
  cells[2] = b0;
  cells[1] = b1;
  cells[3] = b2;
  cells[5] = b2;
  cells[6] = b3;
  cells[8] = b3;
  cells[7] = b4;
  // 保证至少 4 格亮起，避免过于稀疏
  const lit = cells.filter(Boolean).length;
  if (lit < 4) {
    cells[0] = true;
    cells[2] = true;
    cells[7] = true;
  }
  return cells;
}

function resolveTone(entry: ActivityEntry): RailTone {
  if (entry.status === "running") return "running";
  if (entry.status === "failed" || entry.kind === "error") return "failed";
  if (entry.kind === "ask" && !entry.answer) return "warn";
  if (entry.kind === "done") return "ok";
  return "done";
}

/**
 * 纯函数视图模型：把线性追加的 `entries` 折算成轨道列号、分叉/合入连线与阶段标题。
 * 不碰 DOM，便于单测直接断言拓扑关系。
 */
export function layoutActivityLog(
  entries: readonly ActivityEntry[],
  agents: readonly ActivityAgent[] = [],
): ActivityLayout {
  const agentMap = new Map<string, ActivityAgent>();
  for (const a of agents) agentMap.set(a.id, a);

  const threadLane = new Map<string, number>();
  const lastInThread = new Map<string, number>();
  const freeLanes: number[] = [];
  let maxLane = 0;
  let lastMainIndex = -1;
  let prevGroup: string | undefined;

  const rows: ActivityRowLayout[] = [];
  const edges: ActivityRailEdge[] = [];

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]!;
    const tone = resolveTone(entry);
    const edgeTone =
      tone === "running" ? "active" : tone === "failed" ? "failed" : "normal";

    let lane = 0;
    if (entry.thread) {
      const existing = threadLane.get(entry.thread);
      if (existing !== undefined) {
        lane = existing;
        const prev = lastInThread.get(entry.thread);
        if (prev !== undefined) {
          edges.push({
            id: `s-${prev}-${i}`,
            fromIndex: prev,
            fromLane: lane,
            toIndex: i,
            toLane: lane,
            kind: "straight",
            tone: edgeTone,
          });
        }
      } else {
        // 分配一个空闲子轨道列
        lane = freeLanes.length > 0 ? freeLanes.shift()! : ++maxLane;
        threadLane.set(entry.thread, lane);
        if (lastMainIndex >= 0) {
          edges.push({
            id: `f-${lastMainIndex}-${i}`,
            fromIndex: lastMainIndex,
            fromLane: 0,
            toIndex: i,
            toLane: lane,
            kind: "fork",
            tone: edgeTone,
          });
        }
      }
      lastInThread.set(entry.thread, i);
    } else {
      lane = 0;
      if (lastMainIndex >= 0) {
        edges.push({
          id: `m-${lastMainIndex}-${i}`,
          fromIndex: lastMainIndex,
          fromLane: 0,
          toIndex: i,
          toLane: 0,
          kind: "straight",
          tone: edgeTone,
        });
      }
      if (entry.merges && entry.merges.length > 0) {
        for (const tid of entry.merges) {
          const fromLane = threadLane.get(tid);
          const fromIndex = lastInThread.get(tid);
          if (fromLane !== undefined && fromIndex !== undefined) {
            edges.push({
              id: `j-${fromIndex}-${i}`,
              fromIndex,
              fromLane,
              toIndex: i,
              toLane: 0,
              kind: "merge",
              tone: edgeTone,
            });
            threadLane.delete(tid);
            lastInThread.delete(tid);
            freeLanes.push(fromLane);
            freeLanes.sort((a, b) => a - b);
          }
        }
      }
      lastMainIndex = i;
    }

    const showGroup = Boolean(entry.group && entry.group !== prevGroup);
    if (entry.group) prevGroup = entry.group;

    let resolvedAgent: ActivityRowLayout["agent"];
    if (entry.agent) {
      const def = agentMap.get(entry.agent);
      const id = def?.id ?? entry.agent;
      const color = def?.color ?? AVATAR_TONES[hashId(id) % AVATAR_TONES.length]!;
      resolvedAgent = {
        id,
        name: def?.name ?? entry.agent,
        color,
        ...(def?.runtime ? { runtime: def.runtime } : {}),
        cells: agentMarkCells(id),
      };
    }

    rows.push({
      entry,
      index: i,
      lane,
      showGroup,
      ...(resolvedAgent ? { agent: resolvedAgent } : {}),
      tone,
      srKind: KIND_LABELS[entry.kind],
    });
  }

  return {
    rows,
    edges,
    laneCount: maxLane + 1,
    running: entries.some((e) => e.status === "running"),
  };
}
