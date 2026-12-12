/**
 * 思考（执行过程里的「思考」行）：一段思考收成一行，点开才看原文。
 *
 * 只定义界面认的形状与文字（纯函数）：段与状态由调用方从回合读口给，正文按段、按页读回来之后再交给组件；
 * 组件不读 ctx、不发请求、不存正文，读、续页、重试、复制都经 `ThinkingActions` 交回调用方。
 * 文案与判断由展示状态决定；组件不推断缺失内容的原因。
 */

/** 一段已授权展示的思考状态；未产出或未收集时不提供段。 */
export type ThinkingState = "live" | "done" | "truncated" | "expired" | "withheld";

/** 一段思考（元数据；正文点开才由调用方读，组件不取数、不存正文）。 */
export interface ThinkingSegment {
  /** 段号：读正文、订阅、复制都按它回给回调。 */
  seq: number;
  state: ThinkingState;
  /** 已知的已结束时长（毫秒）；未知时不给，正在想的段改给 `startedAt`。 */
  ms?: number;
  /** 正在想的段从什么时候开始：秒数由界面按页面共用的表走。 */
  startedAt?: string;
  /** 在哪一步想的（步骤名，如「改代码」）：已结束的回合逐段写「改代码时 · 思考了 41 秒」；对不到就不给。 */
  step?: string;
  /** 已读到的正文（纯文本；被隐去的行原样是「（已隐去）」）。 */
  body?: string;
  /** 正文总字数（「显示全部（共 N 万字）」用）；不给就只写「显示全部」。 */
  chars?: number;
  /** 正文还有下一页没读。 */
  more?: boolean;
  /** 进行中的回合：这一段排在第几条流水之后（0 是第一行之后）；不给排在最末。 */
  after?: number;
  /** 正文的读取态：不给 = 没点开过；loading 正在读；failed 读不到（给重试）。 */
  read?: "loading" | "failed";
}

/**
 * 这一回合的思考：`segments` 按发生顺序，正在想的那一段 `state: "live"`。
 * 关闭了「思考过程」、发起人没收集、模型没给思考时不要给这个 prop——轨迹与今天逐像素相同。
 */
export interface ThinkingView {
  segments: readonly ThinkingSegment[];
}

/** 读与复制都归调用方：组件只回报动作，不自己取数、不存正文。 */
export interface ThinkingActions {
  /** 展开一段：调用方去读正文（没有 body、或还有下一页时）；正在想的段同时开订阅。 */
  open?: (segment: ThinkingSegment) => void;
  /** 收起一段或整块卸下：调用方退订、丢掉没读完的分页。 */
  close?: (segment: ThinkingSegment) => void;
  /** 「显示全部」：调用方接着读下一页。 */
  more?: (segment: ThinkingSegment) => void;
  /** 「重试」：调用方重新读这一段。 */
  retry?: (segment: ThinkingSegment) => void;
  /** 「复制」：调用方把这一段全文交给剪贴板（必要时先读完）。 */
  copy?: (segment: ThinkingSegment) => void;
}

/** 已授权文本中被隐去的行按字面显示，不尝试恢复。 */
export const THINKING_HIDDEN = "（已隐去）";
/** 收着时先给多少行。 */
export const THINKING_LINES = 9;
/** 想完、在看原文时底部那一句：被切的那一段末尾与之后的段点开都是它。 */
export const THINKING_TRUNCATED = "之后的思考超出本回合的保存上限，未保存。";
/** 过了保留期。 */
export const THINKING_EXPIRED = "此段思考已超过保留期，内容已删除。";
/** 平台只拿到加密内容、或判定不宜显示。 */
export const THINKING_WITHHELD = "此段思考无法显示：模型仅提供了加密内容，或内容不适合显示。";
/** 读到之前。 */
export const THINKING_READING = "正在读取思考…";
/** 读不到。 */
export const THINKING_FAILED = "无法读取此段思考。";
/** 正在想的那一段替掉今天笼统的动作词：有 live 段时，流水里这一行不画。 */
export const THINKING_PLACEHOLDER = "在动手处理";

/**
 * 一行思考的时长：分钟以上时秒补两位（照原件「3 分 05 秒」的写法，单位前各留一个空格）。
 */
export function thinkingTime(ms: number): string {
  const total = Number.isFinite(ms) && ms > 0 ? Math.max(1, Math.round(ms / 1000)) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return m > 0 ? `${h} 小时 ${m} 分` : `${h} 小时`;
  if (m > 0) return s > 0 ? `${m} 分 ${String(s).padStart(2, "0")} 秒` : `${m} 分`;
  return `${s} 秒`;
}

/** 正文字数：过万写「2.4 万字」，不到一万写「N 字」。 */
export function thinkingChars(chars: number): string {
  if (chars >= 10000) return `${Math.round(chars / 1000) / 10} 万字`;
  return `${chars} 字`;
}

/**
 * 收起时按钮上前半句（不含时长）：流水里「思考了」、正在想「正在思考 ·」、
 * 已结束的回合逐段「改代码时 · 思考了」（`withStep`），汇总那一行见 `thinkingSummaryLead`。
 */
export function thinkingLead(segment: ThinkingSegment, withStep = false): string {
  if (segment.state === "live") return "正在思考 · ";
  const lead = thinkingDuration(segment) === undefined ? "思考" : "思考了 ";
  return withStep && segment.step ? `${segment.step}时 · ${lead}` : lead;
}

/** 只认真实、有限且非负的已结束时长；未知不解释成零。 */
export function thinkingDuration(segment: ThinkingSegment): number | undefined {
  const ms = segment.ms;
  return segment.state !== "live" && ms !== undefined && Number.isFinite(ms) && ms >= 0
    ? ms
    : undefined;
}

/** 已结束回合汇总：任一段时长未知就不提供合计。 */
export function thinkingSummaryLead(count: number, hasDuration = true): string {
  return hasDuration ? `思考 ${count} 段，共 ` : `思考 ${count} 段`;
}

/**
 * 正文区域的读屏名字：进行中的回合只写时长「思考原文：3 分 05 秒」，已结束回合的汇总逐段带步骤名
 * 「思考原文：改代码时，41 秒」（`withStep`），正在想写「思考原文：进行中」。
 */
export function thinkingRegion(segment: ThinkingSegment, time: string, withStep = false): string {
  if (segment.state === "live") return "思考原文：进行中";
  const detail = [withStep && segment.step ? `${segment.step}时` : "", time]
    .filter(Boolean)
    .join("，");
  return detail ? `思考原文：${detail}` : "思考原文";
}

/** 展开后正文块的样子：一段正文、或一句说明，外加底部那一行按钮。 */
export interface ThoughtView {
  /** 要画的正文（纯文本，行间是 \n；被隐去的行原样在文本里）。 */
  text?: string;
  /** 一句话说明（--muted）：读取中 / 无法读取 / 已过保留期 / 无法显示 / 超出保存上限。 */
  message?: string;
  /** 读不到：底部给「重试」。 */
  retry?: boolean;
  /** 读着：正文块带 aria-busy。 */
  busy?: boolean;
  /** 正文后面那一句尾注（被切的那一段末尾「之后的思考超出本回合的保存上限，未保存。」）。 */
  note?: string;
  /** 超过 9 行、或还有下一页：收着时底部给「显示全部」。 */
  clamp?: boolean;
  /** 给「复制」：只有读到了的正文才复制（正在想的段不画，读不出、过期、无法显示也没有）。 */
  copy?: boolean;
  /** 正在接收实时正文：末尾一个 Agent 蓝的呼吸点。 */
  live?: boolean;
}

/** 一段展开后正文块怎么画（状态到界面的映射；十四态里 off / none 不画行，所以不在这里）。 */
export function thoughtOf(segment: ThinkingSegment): ThoughtView {
  if (segment.state === "expired") return { message: THINKING_EXPIRED };
  if (segment.state === "withheld") return { message: THINKING_WITHHELD };
  if (segment.read === "failed") return { message: THINKING_FAILED, retry: true };
  if (segment.read === "loading") return { message: THINKING_READING, busy: true };
  if (segment.body !== undefined) {
    return {
      text: segment.body,
      ...(segment.state === "truncated" ? { note: THINKING_TRUNCATED } : {}),
      ...(segment.state === "live" ? { live: true } : { copy: true }),
      ...(clampable(segment) ? { clamp: true } : {}),
    };
  }
  // 被切之后的那几段只留时长：点开是同一句。
  if (segment.state === "truncated") return { message: THINKING_TRUNCATED };
  // 点开了、正文还在来的路上。
  return { message: THINKING_READING, busy: true };
}

/**
 * 超过 9 行或还有下一页：先收着，点「显示全部」再展开。
 * 被切的那一段不再按行数收：保存下来的就是全部，原件里它也不收；只有还有下一页（保存的部分跨页）才给「显示全部」。
 */
function clampable(segment: ThinkingSegment): boolean {
  if (segment.more === true) return true;
  if (segment.state === "truncated") return false;
  return (segment.body ?? "").split("\n").length > THINKING_LINES;
}
