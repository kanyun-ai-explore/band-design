/**
 * 展示层纯常量与辅助函数：Agent 显示名、工坊曲风、人员 ID 校验与流程文案。
 * 无外部协议包依赖，行为与服务端展示口径保持一致。
 */

/** 平台默认 Agent Rondo 的 id。 */
export const DEFAULT_AGENT = "rondo";

/**
 * 已放行的 Rondo 发布档：档名 → 环境名。档名拼成 `rondo-<档名>` 即为变体 agent 的 slug。
 */
export const RONDO_ENVIRONMENTS: Readonly<Record<string, string>> = Object.freeze({
  dsh: "rondo-cjk-fonts",
  media: "band-video",
  tool: "band-tool",
});

/** Rondo 一类：平台默认的 Rondo 与 `RONDO_ENVIRONMENTS` 名单内的发布变体 `rondo-<档名>`；名单外的 `rondo-xxx` 不算。 */
export function isRondoAgent(agent: string): boolean {
  if (agent === DEFAULT_AGENT) return true;
  const prefix = `${DEFAULT_AGENT}-`;
  return agent.startsWith(prefix) && Object.hasOwn(RONDO_ENVIRONMENTS, agent.slice(prefix.length));
}

/**
 * Agent 的显示名：
 * 平台默认的 Rondo 叫「Rondo」，已放行的发布变体 `rondo-<档名>` 叫「Rondo · <档名>」；
 * 其余使用声明的 `label`，未声明时回落到 slug。
 */
export function agentDisplayName(agent: string, label?: string): string {
  if (agent === DEFAULT_AGENT) return "Rondo";
  if (isRondoAgent(agent)) return `Rondo · ${agent.slice(DEFAULT_AGENT.length + 1)}`;
  return label || agent;
}

/**
 * 工坊默认 icon 的曲风：工坊不上传 icon 时，从这里选一个。
 * 图形在 `@kanyun-ai-infra/band-tokens` 的 `assets/genres/<id>.svg` 与 `<id>-compact.svg`。
 */
export const WORKSHOP_GENRES = [
  "classical",
  "jazz",
  "pop",
  "rock",
  "electronic",
  "folk",
  "hiphop",
  "guoyue",
] as const;
export type WorkshopGenre = (typeof WORKSHOP_GENRES)[number];

/** 一个 ldap 的形状：小写字母、数字开头，后面可带 `.`、`_`、`-`，最长 64。 */
export const LDAP_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}$/;

/** 是不是 ldap 的形状。 */
export function isLdap(s: string): boolean {
  return LDAP_PATTERN.test(s);
}

/** 人员 id 最长多少个码点。 */
export const USABLE_ID_MAX = 128;

// biome-ignore lint/suspicious/noControlCharactersInRegex: 就是要挡控制字符
const CONTROL_CHAR = /[\u0000-\u001F\u007F]/;
/** 孤立的代理项（高位后面没跟低位、低位前面没有高位）。 */
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

/** 不含控制字符、没有孤立代理项（空串算干净）。 */
export function isCleanText(s: string): boolean {
  return !CONTROL_CHAR.test(s) && !LONE_SURROGATE.test(s);
}

/**
 * 能不能当一个人员 id 使用：非空、首尾没有空白、不超过 `USABLE_ID_MAX` 个码点、不含控制字符、
 * 没有孤立的代理项。比 `isLdap` 宽：历史上的大写 id 照样可用。
 */
export function isUsableId(id: string): boolean {
  if (id.length === 0 || id.length > USABLE_ID_MAX * 2) return false;
  return id === id.trim() && codePointsAtMost(id, USABLE_ID_MAX) && isCleanText(id);
}

/** `s` 的码点数是否不超过 `max`：逐个数，超了就停。 */
function codePointsAtMost(s: string, max: number): boolean {
  let n = 0;
  for (const _ of s) if (++n > max) return false;
  return true;
}

/** 一次 `say` 没过安全扫描时整段换成的占位文案：界面全等匹配后画成一行灰字。 */
export const SAY_REDACTED = "（这句含内部信息，没有显示）";

export const FLOW_NOW_WORD = {
  approve: "待评审",
  review: "待评审",
  confirm: "待确认",
  upload: "待上传",
  input: "待填写",
  running: "运行中",
  queued: "排队中",
  failed: "失败",
  stale: "待更新",
  ready: "未开始",
  done: "已完成",
} as const;

const FLOW_CELL_WORD = {
  done: "已通过",
  gate: "待处理",
  wait: "待处理",
  run: "运行中",
  bad: "失败",
  todo: "未开始",
} as const;

/** 用完整步数说明当前步骤，只逐项描述窗口内的其他步骤。 */
export function flowText(flow: {
  stages: readonly { label: string; state: keyof typeof FLOW_CELL_WORD }[];
  now: keyof typeof FLOW_NOW_WORD;
  step: number;
  steps: number;
  offset: number;
  by?: readonly string[] | undefined;
}): string {
  if (flow.now === "done") return `已完成，共 ${flow.steps} 步`;
  const currentIndex = flow.step - flow.offset - 1;
  const current = flow.stages[currentIndex];
  const action =
    flow.now === "approve"
      ? "你可批准"
      : flow.now === "upload" && current?.state === "gate"
        ? "你可上传"
        : flow.by?.length
          ? `处理人：${flow.by.join("、")}`
          : "";
  const others = flow.stages.flatMap((cell, i) =>
    i === currentIndex ? [] : [`${cell.label} ${FLOW_CELL_WORD[cell.state]}`],
  );
  const status = `${current ? `${current.label}，` : ""}${FLOW_NOW_WORD[flow.now]}`;
  return `第 ${flow.step} 步，共 ${flow.steps} 步：${status}${action ? `（${action}）` : ""}${others.length ? `。${others.join("；")}` : ""}`;
}
