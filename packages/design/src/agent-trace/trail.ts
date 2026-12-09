import { durationText, failureReason, shortTime, slowNoteOf, stoppedTurnText } from "../display";
/**
 * 回合轨迹的视图模型（纯函数，不碰 React）：把 `TurnState` 已有的 `steps` / `step` / `log` / `activity` / `usualMs`
 * 折成一条竖向轨迹。协议里没有每步的用时与子步归属，所以：
 *
 * - 有 `steps`：每一步一条，正在做的那一步带上「在做什么」和流水（流水是整回合的，挂在当前步下面，
 *   超过几行时给「看全部 N 行」）；每一步都做完、回合还在收尾时补一条「现在」。
 * - 没有 `steps`（本仓库的宿主一直给空数组）：流水本身就是轨迹，最后一行是「现在」。
 * - `activity` 与流水都没有：退回一行摘要，不放会动的圆点。
 * - 回合结束了：流水（`last.log`）逐行画在「没做完 / 停下 / 已交付」那一条前面，用户能看到停在哪一步。
 *
 * 停止与重试不在这里：那是锁定插件 turn-bar 的按钮，轨迹只写状态与「去哪里点」。
 */
import type { TurnState } from "../types";

/** 流水默认显示最后几行：面板里看的是「现在」，更早的收起来。 */
export const LOG_TAIL = 6;

/** 条目左侧那个圆点的样子。 */
export type Mark = "done" | "now" | "wait" | "next" | "failed" | "stopped";

export interface SubItem {
  text: string;
  /** 最后一行（正在做）用 Agent 蓝的实心点，其余灰点。 */
  now?: boolean;
}

export interface TraceItem {
  key: string;
  mark: Mark;
  /** 读屏念的状态词（视觉上只是一个圆点）。 */
  state: string;
  title: string;
  detail?: string;
  /** 细节那一行是不是失败的原因（红）。 */
  detailTone?: "bad";
  /** 细节下面再一行灰字（结束时写「用时 X」）。 */
  meta?: string;
  subs?: SubItem[];
  /** 有流水可以收起 / 展开（只有正在做的那一步有，展开着时同时给 `subs`）。 */
  canExpand?: boolean;
  /** 右侧的小字（用时、时刻）。 */
  side?: string;
  /** 门禁这类徽标。 */
  badge?: string;
  /** 「现在」这一条：灰掉的圆点，不做动画（activity 与流水都没有时）。 */
  quiet?: boolean;
}

export interface Trail {
  /** 头部左边：谁在跑。 */
  title: string;
  /** 头部右边：步骤进度或已用时间。 */
  side?: string;
  items: TraceItem[];
  /** 轨迹下面那一行：失败了去哪里重试、门禁在等谁。 */
  banner?: { lead: string; text: string };
  /** 没有 steps 也没有流水时，子步（流水）要不要展开、能不能展开。 */
  log?: { count: number; open: boolean };
}

export interface TrailOpts {
  /** 已用毫秒；宿主没给 `startedAt` 时是 null。 */
  elapsed: number | null;
  /** 有 steps 时，当前步骤下面的流水展开着没有。 */
  subsOpen: boolean;
  /** 没有 steps 时，流水显示全部还是只显示最后几行。 */
  allLog: boolean;
  /** agent / 成员 id → 显示名。 */
  name: (id: string) => string;
  /** 阶段 id → 显示名。 */
  stageName: (id: string) => string;
  /** 此刻在等批准的门禁阶段（已经交出来、还没批）；没有是 undefined。 */
  gate?: string;
  /** `gate` 是流程的最后一个阶段：批准即定稿，不再有下一阶段。 */
  gateFinal?: boolean;
}

/** 一回合的轨迹；项目还没跑过回合时返回 undefined（空态由界面画）。 */
export function trailOf(turn: TurnState, opts: TrailOpts): Trail | undefined {
  if (turn.current) return runningTrail(turn.current, opts);
  if (!turn.last) return undefined;
  return endedTrail(turn.last, opts);
}

function runningTrail(t: NonNullable<TurnState["current"]>, opts: TrailOpts): Trail {
  // 有人点了停止、在等执行器收尾：说这句，不接着说「在做什么」（回合栏、状态消息同一个说法）
  const stopping = t.stopping ? `${opts.name(t.stopping.by)} 点了停止，正在停下…` : undefined;
  const what = activityText(t);
  const elapsed = opts.elapsed === null ? undefined : `已用 ${durationText(opts.elapsed)}`;
  const slow = slowText(t, opts.elapsed);
  const title = `回合 #${t.number} · ${opts.name(t.agent)}`;
  // 有没有「看得见的东西」：agent 的一句话、流水、或有人在点停止。都没有时「现在」那一行不呼吸。
  const alive = stopping !== undefined || what !== undefined || t.log.length > 0;

  if (t.steps.length > 0) {
    const items = t.steps.map((step, i): TraceItem => {
      const mark: Mark = i < t.step ? "done" : i === t.step ? "now" : "next";
      if (mark !== "now") {
        return {
          key: `step-${i}`,
          mark,
          state: mark === "done" ? "已完成" : "还没开始",
          title: step,
        };
      }
      const subs = opts.subsOpen
        ? logTail(t.log, opts.allLog ? t.log.length : LOG_TAIL)
        : undefined;
      // 流水就在这一步下面，细节只说 agent 那句话；没有流水时连动作一起写（不然细节和流水最后一行重复）
      const live = t.log.length > 0 ? t.activity?.note : what;
      return nowRow({
        key: `step-${i}`,
        alive,
        title: step,
        detail: [stopping ?? live ?? t.summary, slow].filter(Boolean).join(" · ") || undefined,
        ...(t.log.length > 0 ? { canExpand: true } : {}),
        ...(subs && subs.length > 0 ? { subs } : {}),
        ...(elapsed ? { side: elapsed } : {}),
      });
    });
    // 每一步都做完了、回合还没收尾（step 越过最后一步）：补一条「现在」，别把在做什么和用时丢掉
    if (t.step >= t.steps.length) {
      items.push(
        nowRow({
          key: "wrap-up",
          alive,
          title: stopping ?? what ?? t.summary,
          ...(slow ? { detail: slow } : {}),
          ...(elapsed ? { side: elapsed } : {}),
        }),
      );
    }
    const done = Math.min(t.step, t.steps.length);
    return {
      title,
      side: `${done}/${t.steps.length}`,
      items,
      // 「看全部」只在真能看出变化时给：当前步在、流水也展开着；收尾那条没有子步
      ...(opts.subsOpen && t.step < t.steps.length && t.log.length > LOG_TAIL
        ? { log: { count: t.log.length, open: opts.allLog } }
        : {}),
    };
  }

  if (t.log.length > 0) {
    const shown = opts.allLog ? t.log : t.log.slice(-LOG_TAIL);
    const items = shown.map((line, i): TraceItem => {
      const last = i === shown.length - 1;
      // 最后一行就是「现在」：它下面是 agent 的那句话（动作本身已经在流水里了）
      const detail = [stopping ?? t.activity?.note, slow].filter(Boolean).join(" · ");
      return {
        key: `log-${opts.allLog ? i : t.log.length - shown.length + i}`,
        mark: last ? "now" : "done",
        state: last ? "正在做" : "已完成",
        title: line,
        ...(last && detail ? { detail } : {}),
      };
    });
    return {
      title,
      ...(elapsed ? { side: elapsed } : {}),
      items,
      ...(t.log.length > LOG_TAIL ? { log: { count: t.log.length, open: opts.allLog } } : {}),
    };
  }

  // 只有摘要：一行，不做动画（「不空转」）。
  return {
    title,
    ...(elapsed ? { side: elapsed } : {}),
    items: [
      nowRow({
        key: "now",
        alive,
        state: what ? "正在做" : "在跑",
        title: stopping ?? what ?? t.summary,
        ...(slow ? { detail: slow } : {}),
      }),
    ],
  };
}

function endedTrail(last: NonNullable<TurnState["last"]>, opts: TrailOpts): Trail {
  // 头部不再重复条目里的回合号：条目自己写「回合 #N 已交付 / 没做完」
  const title = "上一回合";
  if (last.outcome === "failed") {
    const who = last.stoppedBy ? opts.name(last.stoppedBy) : undefined;
    const stopped = who !== undefined;
    // 只认 `reason`：没记下原因时 `summary` 是占位（「原因不明」），不把占位当原因写进红字（同回合栏）
    const reason = failureReason(last);
    const item: TraceItem = {
      key: "failed",
      mark: stopped ? "stopped" : "failed",
      state: stopped ? "已停下" : "没做完",
      title: stopped ? stoppedTurnText(last.number, who) : `回合 #${last.number} 没做完`,
      ...(reason ? { detail: reason, detailTone: "bad" as const } : {}),
      ...(last.totalMs !== undefined ? { meta: `用时 ${durationText(last.totalMs)}` } : {}),
      side: shortTime(last.at),
    };
    return { title, ...withLog(last.log, [item], opts), ...bannerOf(last, opts) };
  }
  const items: TraceItem[] = [
    {
      key: "delivered",
      mark: "done",
      state: "已交付",
      title: `回合 #${last.number} 已交付`,
      ...(last.summary ? { detail: last.summary } : {}),
      ...(last.totalMs !== undefined ? { meta: `用时 ${durationText(last.totalMs)}` } : {}),
      side: shortTime(last.at),
    },
  ];
  if (opts.gate) {
    items.push({
      key: "gate",
      mark: "wait",
      state: "等批准",
      title: `等「${opts.stageName(opts.gate)}」批准`,
      detail: opts.gateFinal ? "批准即定稿" : "批准前不进下一阶段",
      badge: "门禁",
    });
  }
  return { title, ...withLog(last.log, items, opts) };
}

/**
 * 结束了的回合：记下的流水逐行画在结果前面（缺省只画最后几行），结果与门禁照旧排在后面。
 * 没有流水（旧宿主、过了保留期、没跑起来）就只有结果那几条。
 */
function withLog(
  log: readonly string[] | undefined,
  tail: TraceItem[],
  opts: TrailOpts,
): Pick<Trail, "items" | "log"> {
  const all = log ?? [];
  const shown = opts.allLog ? all : all.slice(-LOG_TAIL);
  const lines = shown.map((line, i): TraceItem => {
    return {
      key: `log-${all.length - shown.length + i}`,
      mark: "done",
      state: "已完成",
      title: line,
    };
  });
  return {
    items: [...lines, ...tail],
    ...(all.length > LOG_TAIL ? { log: { count: all.length, open: opts.allLog } } : {}),
  };
}

/** 失败之后去哪里重试：按钮在回合栏，这里只把路指清。 */
function bannerOf(last: NonNullable<TurnState["last"]>, opts: TrailOpts): Pick<Trail, "banner"> {
  if (last.retryStage) {
    const stage = opts.stageName(last.retryStage);
    return {
      banner: {
        lead: last.autoStalled ? "自动重试停下了" : "可以重试",
        text: `在回合栏点「重试」，重跑「${stage}」这一步。`,
      },
    };
  }
  if (last.handBack) {
    return {
      banner: { lead: "等你处理", text: "意见回到了待处理，可以在这条意见上再交给 Agent。" },
    };
  }
  return {};
}

/**
 * 画「现在」那一行的唯一入口：steps 的当前步、收尾那一条、只有摘要的那一条都走这里。
 * `alive` 说这一行有没有看得见的东西（agent 的一句话、流水、或有人在停）；没有就静音（卡面的「不空转」）。
 * 三处共用一份，免得同一个状态换个画法就换个行为。
 */
function nowRow(o: {
  key: string;
  alive: boolean;
  title: string;
  detail?: string | undefined;
  state?: string | undefined;
  subs?: SubItem[] | undefined;
  canExpand?: boolean | undefined;
  side?: string | undefined;
}): TraceItem {
  return {
    key: o.key,
    mark: "now",
    state: o.state ?? "正在做",
    title: o.title,
    ...(o.detail ? { detail: o.detail } : {}),
    ...(o.subs && o.subs.length > 0 ? { subs: o.subs } : {}),
    ...(o.canExpand ? { canExpand: true } : {}),
    ...(o.side ? { side: o.side } : {}),
    ...(o.alive ? {} : { quiet: true }),
  };
}

/** 现在在做什么：agent 的一句话在前，动作在后（和状态消息、回合栏同一个顺序）。 */
function activityText(t: NonNullable<TurnState["current"]>): string | undefined {
  const parts = [t.activity?.note, t.activity?.action].filter(
    (x): x is string => typeof x === "string" && x.length > 0,
  );
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

/** 「比平时久（通常约 X）」：已用超过同阶段历史中位数的 2 倍才说（和对话卡片同一口径、同一句话，见 `slowNoteOf`）。 */
function slowText(
  t: NonNullable<TurnState["current"]>,
  elapsed: number | null,
): string | undefined {
  return slowNoteOf(t.usualMs, elapsed);
}

/** 流水的最后几行（或全部），最后一行标成「现在」。 */
function logTail(log: readonly string[], count: number = LOG_TAIL): SubItem[] {
  return log.slice(-count).map((text, i, all) => ({
    text,
    ...(i === all.length - 1 ? { now: true } : {}),
  }));
}
