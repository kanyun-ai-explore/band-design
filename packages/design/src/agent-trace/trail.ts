import { durationText, failureReason, shortTime, slowNoteOf, stoppedTurnText } from "../display";
/**
 * 回合轨迹的视图模型（纯函数，不碰 React）：把 `TurnState` 已有的 `steps` / `step` / `log` / `activity` / `usualMs`
 * 与调用方给的思考（`TrailOpts.thinking`，纯数据）折成一条竖向轨迹。协议里没有每步的用时与子步归属，所以：
 *
 * - 有 `steps`：每一步一条，正在做的那一步带上「在做什么」和流水（流水是整回合的，挂在当前步下面，
 *   超过几行时给「看全部 N 行」）；每一步都做完、回合还在收尾时补一条「现在」。
 * - 没有 `steps`（本仓库的宿主一直给空数组）：流水本身就是轨迹，最后一行是「现在」。
 * - `activity` 与流水都没有：退回一行摘要，不放会动的圆点。
 * - 回合结束了：流水（`last.log`）逐行画在「没做完 / 停下 / 已交付」那一条前面，用户能看到停在哪一步。
 * - 思考（`kind: "thinking"`）：一段一行，按 `after` 的位置排进流水（思考和读文件、改文件一样是一行流水）；
 *   正在想的那一段排在最后，替掉今天笼统的「在动手处理」那一行。已结束的回合不再逐段排进流水，而是在
 *   交付那一行下面合成一行「思考 N 段，共 X」，点开按步骤列出。
 *
 * 停止与重试不在这里：那是锁定插件 turn-bar 的按钮，轨迹只写状态与「去哪里点」。
 */
import type { TurnState } from "../types";
import {
  THINKING_PLACEHOLDER,
  type ThinkingSegment,
  type ThinkingView,
  thinkingDuration,
  thinkingLead,
  thinkingRegion,
  thinkingSummaryLead,
  thinkingTime,
} from "./thinking";

/** 流水默认显示最后几行：面板里看的是「现在」，更早的收起来。 */
export const LOG_TAIL = 6;

/** 条目左侧那个圆点的样子。 */
export type Mark = "done" | "now" | "wait" | "next" | "failed" | "stopped";

export interface SubItem {
  text: string;
  /** 最后一行（正在做）用 Agent 蓝的实心点，其余灰点。 */
  now?: boolean;
}

/** 一行思考：按钮上一句「思考了 N 秒」，点开是正文块。 */
export interface ThinkRow {
  segment: ThinkingSegment;
  /** 按钮前半句（不含时长）：「思考了 」「正在思考 · 」「改代码时 · 思考了 」。 */
  lead: string;
  /** 想完了的时长；正在想的不给（秒数由界面按共用表走）。 */
  time?: string;
  /** 正文区域的读屏名字（`role="region"` 的 aria-label）。 */
  region: string;
}

/** 夹在流水里的一行思考：`after` 是它前面有几条流水（0 = 全部流水之前，等于流水行数时在最末）。 */
export interface ThinkEntry {
  after: number;
  row: ThinkRow;
}

/** 已结束回合结果那一行下面的汇总：「思考 3 段，共 1 分 12 秒」，点开按步骤列出各段。 */
export interface ThinkGroup {
  /** 汇总按钮前半句：「思考 3 段，共 」。 */
  lead: string;
  /** 所有段时长均已知时才提供总时长。 */
  time?: string;
  rows: ThinkRow[];
}

export interface TraceItem {
  key: string;
  mark: Mark;
  /** 读屏念的状态词（视觉上只是一个圆点）；这一条本身是思考行时写思考的状态。 */
  state: string;
  title: string;
  detail?: string;
  /** 细节那一行是不是失败的原因（红）。 */
  detailTone?: "bad";
  /** 细节下面再一行灰字（结束时写「用时 X」）。 */
  meta?: string;
  subs?: SubItem[];
  /** 夹在 `subs` 里的思考（`after` 是插在第几条 `subs` 之后：0 = 第一条之前）。 */
  thoughts?: ThinkEntry[];
  /** 这一条本身就是一行思考（没有 steps、流水即轨迹时）。 */
  think?: ThinkRow;
  /** 已结束的回合：结果这一条下面的思考汇总。 */
  thinkingGroup?: ThinkGroup;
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
  /** 这一回合的思考；不给时轨迹与没有它时逐像素相同（关闭、未收集、模型没思考都是不给）。 */
  thinking?: ThinkingView;
}

/** 一回合的轨迹；项目还没跑过回合时返回 undefined（空态由界面画）。 */
export function trailOf(turn: TurnState, opts: TrailOpts): Trail | undefined {
  if (turn.current) return runningTrail(turn.current, opts);
  if (!turn.last) return undefined;
  return endedTrail(turn.last, opts);
}

/** 一条流水或一行思考（内部用：把两者按位置并起来再折成画的东西）。 */
type FlowEntry =
  | { kind: "log"; text: string }
  | { kind: "think"; row: ThinkRow; segment: ThinkingSegment };

function runningTrail(t: NonNullable<TurnState["current"]>, opts: TrailOpts): Trail {
  // 有人点了停止、在等执行器收尾：说这句，不接着说「在做什么」（回合栏、状态消息同一个说法）
  const stopping = t.stopping ? `${opts.name(t.stopping.by)} 点了停止，正在停下…` : undefined;
  const what = activityText(t);
  const elapsed = opts.elapsed === null ? undefined : `已用 ${durationText(opts.elapsed)}`;
  const slow = slowText(t, opts.elapsed);
  const title = `回合 #${t.number} · ${opts.name(t.agent)}`;
  const hasLive = (opts.thinking?.segments ?? []).some((s) => s.state === "live");
  // 有没有「看得见的东西」：agent 的一句话、流水、有人在点停止、正在想。都没有时「现在」那一行不呼吸。
  const alive = stopping !== undefined || what !== undefined || t.log.length > 0 || hasLive;

  if (t.steps.length > 0) {
    // 流水与思考按位置并起来；思考在看时收起流水就一起看不见（它也是流水里的一行）
    const flow = flowOf(t.log, opts.thinking, opts.allLog ? t.log.length : LOG_TAIL);
    const logRows = flow.filter((e): e is Extract<FlowEntry, { kind: "log" }> => e.kind === "log");
    const subs = logRows.map(
      (e, i): SubItem => ({
        text: e.text,
        ...(!hasLive && i === logRows.length - 1 ? { now: true } : {}),
      }),
    );
    const thoughts = thoughtsOf(flow);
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
      // 流水就在这一步下面，细节只说 agent 那句话；没有流水时连动作一起写（不然细节和流水最后一行重复）
      const note = t.log.length > 0 ? t.activity?.note : what;
      return nowRow({
        key: `step-${i}`,
        alive,
        title: step,
        detail: [stopping ?? note ?? t.summary, slow].filter(Boolean).join(" · ") || undefined,
        ...(flow.length > 0 ? { canExpand: true } : {}),
        ...(opts.subsOpen && subs.length > 0 ? { subs } : {}),
        ...(opts.subsOpen && thoughts.length > 0 ? { thoughts } : {}),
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

  if (t.log.length > 0 || hasLive || (opts.thinking?.segments.length ?? 0) > 0) {
    const flow = flowOf(t.log, opts.thinking, opts.allLog ? t.log.length : LOG_TAIL);
    const items = flow.map((entry, i): TraceItem => {
      const last = i === flow.length - 1;
      // 最后一行就是「现在」：它下面是 agent 的那句话（动作本身已经在流水里了）
      const detail = [stopping ?? t.activity?.note, slow].filter(Boolean).join(" · ");
      if (entry.kind === "think") {
        const live = entry.segment.state === "live";
        return {
          key: `think-${entry.segment.seq}`,
          mark: live ? "now" : "done",
          // 按钮自己的名字就说明情况（「思考了 N 秒」），不再放一条读屏状态
          state: "",
          title: entry.row.lead,
          think: entry.row,
          ...(last && detail ? { detail } : {}),
        };
      }
      return {
        key: `log-${i}`,
        mark: last ? "now" : "done",
        state: last ? "正在做" : "已完成",
        title: entry.text,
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
      ...thinkGroupField(opts.thinking),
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
      ...thinkGroupField(opts.thinking),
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
  thoughts?: ThinkEntry[] | undefined;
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
    ...(o.thoughts && o.thoughts.length > 0 ? { thoughts: o.thoughts } : {}),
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

/**
 * 把流水与思考按位置并起来（两个分支共用）：思考的 `after` 数的是流水行数（0 = 全部流水之前，
 * 缺省或越界算最末）。有正在想的段时，末尾那行笼统的「在动手处理」由它替掉（设计稿「在想时只写状态」）。
 * `limit` 是要留下的最后几行流水：从末尾往前数够 `limit` 行，夹在其中的思考一起留下；更早的思考也收起来。
 */
function flowOf(
  log: readonly string[],
  thinking: ThinkingView | undefined,
  limit: number,
): FlowEntry[] {
  const segments = thinking?.segments ?? [];
  const hasLive = segments.some((s) => s.state === "live");
  const lines = hasLive && log.at(-1) === THINKING_PLACEHOLDER ? log.slice(0, -1) : log;
  const keyed: { key: number; entry: FlowEntry }[] = lines.map((text, index) => ({
    key: index * 2,
    entry: { kind: "log", text },
  }));
  for (const segment of segments) {
    const raw = segment.after;
    const after = raw === undefined || raw < 0 || raw > lines.length ? lines.length : raw;
    keyed.push({
      key: after * 2 - 1,
      entry: { kind: "think", row: thinkRowOf(segment), segment },
    });
  }
  keyed.sort((a, b) => a.key - b.key);
  const entries = keyed.map((x) => x.entry);
  if (limit >= lines.length) return entries;
  let seen = 0;
  for (let i = entries.length - 1; i >= 0; i--) {
    const entry = entries[i];
    if (entry === undefined || entry.kind !== "log") continue;
    seen += 1;
    if (seen > limit) return entries.slice(i + 1);
  }
  return entries;
}

/** 把并好的流水折成 `subs` 里的思考：`after` 是插在第几条流水之后。 */
function thoughtsOf(flow: readonly FlowEntry[]): ThinkEntry[] {
  const out: ThinkEntry[] = [];
  let logs = 0;
  for (const entry of flow) {
    if (entry.kind === "log") {
      logs += 1;
      continue;
    }
    out.push({ after: logs, row: entry.row });
  }
  return out;
}

/** 一段思考折成一行：正在想的不给时长（秒数由界面走表）；区域名字只有已结束回合的汇总逐段带步骤名。 */
function thinkRowOf(segment: ThinkingSegment, withStep = false): ThinkRow {
  const ms = thinkingDuration(segment);
  const time = ms === undefined ? undefined : thinkingTime(ms);
  return {
    segment,
    lead: thinkingLead(segment, withStep),
    ...(time !== undefined ? { time } : {}),
    region: thinkingRegion(segment, time ?? "", withStep),
  };
}

/**
 * 已结束回合的思考汇总：几段、共多久。未封存的 live 段本期不画，也不伪造成完成。
 * 过期、无法显示的段仍保留；任一段时长未知就不提供合计，没有段时不给汇总。
 */
function thinkGroupField(thinking: ThinkingView | undefined): Pick<TraceItem, "thinkingGroup"> {
  const segments = (thinking?.segments ?? []).filter((s) => s.state !== "live");
  if (segments.length === 0) return {};
  const durations = segments.map(thinkingDuration);
  const hasDuration = durations.every((ms) => ms !== undefined);
  return {
    thinkingGroup: {
      lead: thinkingSummaryLead(segments.length, hasDuration),
      ...(hasDuration
        ? { time: thinkingTime(durations.reduce((sum: number, ms) => sum + (ms ?? 0), 0)) }
        : {}),
      rows: segments.map((s) => thinkRowOf(s, true)),
    },
  };
}
