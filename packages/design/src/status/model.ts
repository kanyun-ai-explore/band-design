/**
 * Rondo 状态消息与回执页脚的写法：用时怎么念、回执页脚那一句怎么拼。纯函数，`band-chat`、`band-comment`、`band-turn-bar` 共用。
 */
import type { ReceiptComment } from "../types";

/** 毫秒 → 「40 秒」「3 分 12 秒」「1 小时 5 分」。不到 1 秒算 1 秒，负数与非数当 0 秒。 */
export function durationText(ms: number): string {
  const total = Number.isFinite(ms) && ms > 0 ? Math.max(1, Math.round(ms / 1000)) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return m > 0 ? `${h} 小时 ${m} 分` : `${h} 小时`;
  if (m > 0) return s > 0 ? `${m} 分 ${s} 秒` : `${m} 分`;
  return `${s} 秒`;
}

/**
 * 「比平时久（通常约 X）」里的 X：中位数不到 1 分钟写「不到 1 分钟」，
 * 其余四舍五入到分钟再按 {@link durationText} 念（「约 3 分」「约 1 小时 5 分」），不写秒。
 */
export function usualDurationText(ms: number): string {
  if (!Number.isFinite(ms) || ms < 60_000) return "不到 1 分钟";
  return durationText(Math.round(ms / 60_000) * 60_000);
}

/** 长回合的判断依据（`TurnState.current.stall`）：最后一条会话事件的时刻与部署的两个阈值。 */
export interface StallView {
  lastProgressAt: string;
  stallMs: number;
  noProgressMs: number;
}

/**
 * 「已 N 分钟没有新进展，可以继续等，也可以停下」（长回合提示 note 决定 3）：
 * **已用超过 `stallMs` 且离最后一条会话事件超过 `noProgressMs`** 时才给，否则 undefined（界面退回「比平时久」）。
 * 阈值与时刻都是宿主给的，判断和念法在这里做一次，回合栏与状态消息共用；`now` 由页面上的表给，不在这里取钟。
 *
 * 为什么看「会话事件」而不是「在做什么那一句」：agent 连续调同一个工具时那句话不动，活动却在走。
 */
export function stallNoteOf(
  turn: { startedAt?: string | undefined; stall?: StallView | undefined },
  now: number,
): string | undefined {
  const stall = turn.stall;
  if (!stall || turn.startedAt === undefined) return undefined;
  const started = Date.parse(turn.startedAt);
  const lastProgress = Date.parse(stall.lastProgressAt);
  if (!Number.isFinite(started) || !Number.isFinite(lastProgress)) return undefined;
  const elapsed = now - started;
  const noProgress = now - lastProgress;
  if (!(elapsed > stall.stallMs && noProgress > stall.noProgressMs)) return undefined;
  return `已 ${Math.max(1, Math.floor(noProgress / 60_000))} 分钟没有新进展，可以继续等，也可以停下`;
}

/**
 * 等待说明里的预计时长：工坊声明了 `estimate.minutes` 就用它（「一般 3–8 分钟」），没声明时用同阶段
 * 历史成功回合的中位数（`usualMs`，就是「通常要多久」那一个读数），写成「一般约 3 分钟」。两个都没有时返回 null，
 * 界面就不写数字——没有依据的时长比不写更糟。
 *
 * 中位数不造区间：中位数只有一个读数，上下加多少都是编的。破折号用 en dash，和文档里的说法一致。
 *
 * 区间反了（`[8, 3]`）或不是正整数时当没声明：工坊 schema 编译期就拦着，这里再挡一次是因为协议只要求两个正整数、
 * 不要求顺序，插件手上的宿主数据不一定是编译器产出的。
 */
export function estimateMinutesText(
  declared: readonly [number, number] | undefined,
  usualMs: number | undefined,
): string | null {
  const [min, max] = declared ?? [];
  const sane =
    min !== undefined &&
    max !== undefined &&
    Number.isInteger(min) &&
    Number.isInteger(max) &&
    min > 0 &&
    min <= max;
  if (sane) {
    return min === max ? `一般 ${min} 分钟` : `一般 ${min}–${max} 分钟`;
  }
  if (usualMs === undefined || !Number.isFinite(usualMs) || usualMs <= 0) return null;
  if (usualMs < 60_000) return "一般不到 1 分钟";
  return `一般约 ${Math.max(1, Math.round(usualMs / 60_000))} 分钟`;
}

/**
 * 「比平时久（通常约 X）」：已用超过同阶段历史中位数（`usualMs`）的 2 倍才给，否则 undefined。
 * 对话里 Rondo 的卡片、主区与「执行过程」浮层都用这一句（同一口径、同一句话）。
 */
export function slowNoteOf(
  usualMs: number | undefined,
  elapsed: number | null,
): string | undefined {
  if (usualMs === undefined || !Number.isFinite(usualMs) || usualMs <= 0) return undefined;
  if (elapsed === null || elapsed <= 2 * usualMs) return undefined;
  const usual = usualMs < 60_000 ? "不到 1 分钟" : `约 ${usualDurationText(usualMs)}`;
  return `比平时久（通常${usual}）`;
}

/** 回合在跑时「要等多久、能不能先走」那一行要读的字段：宿主给的 `TurnState.current` 直接符合，阶段的预计时长另给。 */
export interface TurnWaitView {
  kind?: "project" | "workshop-edit" | undefined;
  startedAt?: string | undefined;
  usualMs?: number | undefined;
  stall?: StallView | undefined;
  stopping?: { by: string } | undefined;
  deliveryNotifiesNobody?: true | undefined;
}

/** 参考时长（或已用）到这么久才算长回合、说「可以先离开」：短回合不劝人走。 */
export const LONG_TURN_REFERENCE_MS = 2 * 60_000;
export const LONG_TURN_ELAPSED_MS = 60_000;

/**
 * 回合在跑时「要等多久、能不能先走」（首回合中途停下的人说不清要等多久、能不能走开）：
 *
 * - `reference`：不写倒计时，只给参考。已用超过 `usualMs` 2 倍时是 {@link slowNoteOf} 那一句；否则是
 *   {@link estimateMinutesText}（工坊声明的区间，或历史中位数）；两样都没有就不给。
 * - `away`：「可以先离开」，只在长回合给（参考 ≥ {@link LONG_TURN_REFERENCE_MS} 或已用 ≥ {@link LONG_TURN_ELAPSED_MS}）。
 *   交付后有人要处理才说「做好了会在「待我处理」提醒你」；没人要处理（`deliveryNotifiesNobody`，如自由创作）只说结果
 *   在哪能看到，不许诺收不到的提醒。改工坊回合不给：它交付后去哪看另有说法。
 *
 * 有人点了停止、或很久没有新进展（{@link stallNoteOf} 有话）时两样都不给：后者是「比平时久」的升级，
 * 那一句已经说了能继续等或停下，同一个意思不写两遍。`now` 由页面上的表给。
 */
export function turnWaitOf(
  turn: TurnWaitView,
  declared: readonly [number, number] | undefined,
  now: number,
  /** `long: true`：调用处已知这是一次长等待（等第一版），从一开始就说「可以先离开」。 */
  opts?: { long?: boolean },
): { reference?: string; away?: string } {
  if (turn.stopping || stallNoteOf(turn, now) !== undefined) return {};
  const started = turn.startedAt === undefined ? Number.NaN : Date.parse(turn.startedAt);
  const elapsed = Number.isFinite(started) ? Math.max(0, now - started) : null;
  const reference =
    slowNoteOf(turn.usualMs, elapsed) ?? estimateMinutesText(declared, turn.usualMs) ?? undefined;
  const [, max] = declared ?? [];
  // 参考有多长：区间取上限（「一般 3–8 分钟」是长回合），没声明用中位数
  const referenceMs =
    reference === undefined
      ? 0
      : estimateMinutesText(declared, undefined) !== null && max !== undefined
        ? max * 60_000
        : (turn.usualMs ?? 0);
  const long =
    opts?.long === true ||
    referenceMs >= LONG_TURN_REFERENCE_MS ||
    (elapsed !== null && elapsed >= LONG_TURN_ELAPSED_MS);
  const away =
    long && turn.kind !== "workshop-edit"
      ? turn.deliveryNotifiesNobody
        ? "可以先离开，做好了会出现在这里，首页也能看到"
        : "可以先离开，做好了会在「待我处理」提醒你"
      : undefined;
  return { ...(reference ? { reference } : {}), ...(away ? { away } : {}) };
}

/**
 * 人交版本带的回执（引擎 `#applyHumanReceipt` 写的那一条）：没有 Agent 回合（`turnId`）、没有用时，结论只有 `changed`，
 * 锚在人交的那个版本上。同 contracts `CommentSchema` 对回执形状的约束；Agent 回执一律有 `turnId`。
 */
export function isHumanReceipt(comment: ReceiptComment): boolean {
  const r = comment.receipt;
  return (
    comment.kind === "receipt" &&
    r !== undefined &&
    r.turnId === undefined &&
    r.durationMs === undefined &&
    r.outcome === "changed" &&
    r.versionId !== undefined
  );
}

/**
 * 回执评论的页脚（§7）：按回合结果写——第一版只写用时（正文已经说了做好）、改了「改了 2 个文件」/「改好了」、没改「没有改文件」、
 * 要成员补充「等待回答」。`stageName` 把 `upstream` 建议的阶段 key 换成名字。
 * 人交版本的回执（没有回合、没有用时，见 {@link isHumanReceipt}）写「交了 <版本名>」：`versionName` 把回执锚的版本 id 换成
 * 界面上的名字（第 2 轮 / v2），没给或解不出来写「交了新版本」。
 * 不是回执、或旧 Agent 回执没有 `durationMs`，返回 null（不显示页脚，不猜用时）。
 */
export function receiptFooter(
  comment: ReceiptComment,
  stageName: (stage: string) => string = (s) => s,
  versionName?: (versionId: string) => string | undefined,
): string | null {
  const r = comment.receipt;
  if (isHumanReceipt(comment)) {
    const name = r?.versionId ? versionName?.(r.versionId) : undefined;
    if (!name) return "交了新版本";
    // 版本名以字母数字开头（v2）时与「交了」隔一个空格，同「改在 v2」
    return /^[A-Za-z0-9]/.test(name) ? `交了 ${name}` : `交了${name}`;
  }
  if (comment.kind !== "receipt" || !r || r.durationMs === undefined) return null;
  const took = `用了 ${durationText(r.durationMs)}`;
  // 改工坊回执（带工坊改动字段，且这一轮真的改了）：页脚写改了工坊几个文件、装到哪，不写「改了 N 个文件」
  const wc = r.workshopChange;
  if (wc && wc.commit !== wc.parentCommit && r.outcome === "changed") {
    const where =
      wc.withdrawn !== undefined
        ? ""
        : wc.install === "installed"
          ? "已装到这个试用项目"
          : wc.install === "new-run"
            ? "已在试用项目里新起一轮"
            : "等当前回合结束后装到试用项目";
    const head = `${took}，改了工坊 ${r.files.length} 个文件`;
    return where ? `${head} · ${where}` : head;
  }
  switch (r.outcome) {
    case "changed": {
      // 第一版：回执正文已经说了做好，页脚只写用时
      if (r.firstVersion) return took;
      const n = r.files.length;
      return n > 0 ? `${took}，改了 ${n} 个文件` : `${took}，改好了`;
    }
    case "no-change":
      return `${took}，没有改文件`;
    case "needs-input":
      return `${took}，等待回答`;
    case "upstream":
      return r.suggestUpstream ? `${took}，建议回到「${stageName(r.suggestUpstream)}」改` : took;
    default:
      return took;
  }
}
