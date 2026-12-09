import { fileExt, formatBytes } from "../message/file-format";
import type { Anchor, MessageExtras, MessageRef } from "../types";
import {
  type ATTACHMENT_LIMITS,
  IMAGE_COMPRESS_INPUT_MAX_BYTES,
  attachmentLimitFor,
  attachmentTotalProblem,
} from "./limits";
/**
 * 输入框的草稿模型与纯函数。不碰 DOM、不碰网络，node 环境可测。
 *
 * 草稿是输入框的全部状态：正文、附件与引用、选中的能力与连接器。发出去的每一样都在草稿里、
 * 都在界面上看得见删得掉（方案 §3.1）。
 */

export type DraftItem =
  | {
      kind: "file";
      /** 草稿内唯一，界面与上传任务用它对上号。 */
      key: string;
      name: string;
      size: number;
      /** 压缩前的字节数，用于说明上传结果。 */
      originalSize?: number;
      mime: string;
      state: "uploading" | "done" | "failed";
      /** 0–1，上传中才有。 */
      progress?: number;
      /** 上传成功后宿主给的附件 id。 */
      attachmentId?: string;
      /** 从资料库带来的固定版本，发送时由宿主按引用带入。 */
      versionRef?: string;
      /** 本机托盘比较用的原文件哈希，压缩和登记改名都不改变它。 */
      selectedSha256?: string;
      /** 暂存附件超过这个时刻（毫秒）后，可用同字节的新选择替换。 */
      reuseUntil?: number;
      error?: string;
      /**
       * 断了但能接着传（大文件分片上传断网，已传的留在存储里）：失败行写「已传 N%，可继续」，按钮叫「继续」，
       * 点了从已收的部分接着传，进度不归零。
       */
      resumable?: boolean;
      /** 谁加的：缺省是用户自己；插件经 `composer.attach` 加的写插件包名。 */
      source?: string;
    }
  | {
      kind: "ref";
      key: string;
      label: string;
      anchor?: Anchor;
      entityRef?: string;
      threadId?: string;
      versionId?: string;
      source?: string;
      /**
       * 只给人看的一行（引用的原文、元素的文字）。有它的引用在输入框里画成卡片，没有的画成 `#` 胶囊；
       * 不随消息发出（`MessageRef` 没有这个字段）。
       */
      detail?: string;
      /**
       * 只是背景、不是要求（比如整份产物的「发起新版 · 基于 vN」）：单独带它不算有内容，
       * 发送框要等写了字或放了别的东西才发得出去。
       */
      context?: true;
    }
  | {
      /** 一段文字作为附件：粘贴的长文本，或插件给的上下文。 */
      kind: "text";
      key: string;
      label: string;
      text: string;
      source?: string;
    };

export type FileItem = Extract<DraftItem, { kind: "file" }>;
export type RefItem = Extract<DraftItem, { kind: "ref" }>;

export interface Draft {
  /** 正文。`@` 提及照旧留在文字里，发出时用 `mentionsIn` 解析。 */
  text: string;
  items: DraftItem[];
  /** 选中的能力 id（`/` 菜单）。 */
  capabilities: string[];
  /** 选中的连接器 id。 */
  connectors: string[];
  /**
   * 草稿要去的地方，由宿主自己定（首页是手选的工坊 id）。与正文、附件同一次落盘，恢复时一起回来，
   * 不会出现正文是这一份、去向是另一份的情况。发出后随草稿一起清掉。
   */
  target?: string;
  /**
   * 落盘时刻（毫秒）。只有从本机存储读回来的草稿才有；老版本写下的草稿没有这个字段，
   * 当作「很久以前」的残留，由调用方按过期时间清理。
   */
  savedAt?: number;
}

/** 上传限额，形状同 `ATTACHMENT_LIMITS`（宿主一般直接传它）。 */
export type FileLimits = { readonly [K in keyof typeof ATTACHMENT_LIMITS]: number };

/** 粘贴的纯文本超过这么多字就折成「粘贴的文本」附件（方案 U4）。 */
export const PASTE_FOLD_CHARS = 2000;

export function emptyDraft(): Draft {
  return { text: "", items: [], capabilities: [], connectors: [] };
}

/** 有东西可发：正文不空，或至少一项附件 / 引用。能力、连接器与只当背景的引用（`context`）本身不算内容。 */
export function hasContent(d: Draft): boolean {
  return d.text.trim().length > 0 || d.items.some((i) => i.kind !== "ref" || i.context !== true);
}

export function uploading(d: Draft): FileItem[] {
  return d.items.filter((i): i is FileItem => i.kind === "file" && i.state === "uploading");
}

export function failed(d: Draft): FileItem[] {
  return d.items.filter((i): i is FileItem => i.kind === "file" && i.state === "failed");
}

export { fileExt, formatBytes };

/** 上传中的图片按压缩后的最大大小预留，已完成的按实际大小。 */
export function draftFileBytes(items: readonly DraftItem[]): number {
  return items.reduce(
    (sum, item) =>
      sum +
      (item.kind !== "file" ? 0 : item.state === "done" ? item.size : estimatedFileBytes(item)),
    0,
  );
}

function estimatedFileBytes(file: { mime: string; size: number }): number {
  const limit = attachmentLimitFor(file);
  return limit.compress ? Math.min(file.size, limit.maxBytes) : file.size;
}

export interface FileCheck<F> {
  accepted: F[];
  rejected: { name: string; reason: string }[];
}

/**
 * 加文件之前核限额：超过个数的、超大的、空文件拒掉并说原因。加入前就拒，不让用户等上传失败。
 * `existing` 是草稿里已有的条数。
 */
export function checkFiles<F extends { name: string; size: number; type: string }>(
  files: readonly F[],
  existing: number,
  limits: FileLimits,
  existingBytes = 0,
  prepared = false,
): FileCheck<F> {
  const out: FileCheck<F> = { accepted: [], rejected: [] };
  let total = existingBytes;
  for (const f of files) {
    const limit = attachmentLimitFor({ mime: f.type });
    const max = limits.maxFileBytes;
    const size = limit.compress && !prepared ? Math.min(f.size, limits.maxImageBytes) : f.size;
    if (existing + out.accepted.length >= limits.maxPerMessage) {
      out.rejected.push({ name: f.name, reason: `一条消息最多 ${limits.maxPerMessage} 个附件` });
    } else if (f.size === 0) {
      out.rejected.push({ name: f.name, reason: "是空文件" });
    } else if (f.size > max) {
      out.rejected.push({
        name: f.name,
        reason: `文件不能超过 ${formatBytes(max)}（这个 ${formatBytes(f.size)}）`,
      });
    } else if (limit.compress && !prepared && f.size > IMAGE_COMPRESS_INPUT_MAX_BYTES) {
      // 要先压缩的图片，原图太大浏览器不解码（与 kernel 的 prepareAttachment 同一条）
      out.rejected.push({
        name: f.name,
        reason: `图片不能超过 ${formatBytes(IMAGE_COMPRESS_INPUT_MAX_BYTES)}，太大压缩不了（这个 ${formatBytes(f.size)}）`,
      });
    } else if (total + size > limits.maxTotalBytes) {
      out.rejected.push({
        name: f.name,
        reason:
          attachmentTotalProblem(total + size) ??
          // 自定义限额小于全局时可能返回 null，兜底文案按传入的限额写。
          `一条消息的附件合计不能超过 ${formatBytes(limits.maxTotalBytes)}`,
      });
    } else {
      total += size;
      out.accepted.push(f);
    }
  }
  return out;
}

/**
 * 没传上去的那几个文件写成输入框上方的提示：写清是哪个文件、为什么（原因是宿主给的能照着做的话：上限、配额哪项满了怎么腾位置、
 * 网络断了点重试）。原因相同的合成一行，不同的各一行，最多 `max` 行，再多写「还有 N 个没传上去」（同队列的
 * 「没撤成」，#393）。托盘里图片卡片只有缩略图，原因只能在这里看到。
 */
export function uploadFailureLines(items: readonly DraftItem[], max = 2): string[] {
  const byReason = new Map<string, string[]>();
  for (const i of items) {
    if (i.kind !== "file" || i.state !== "failed") continue;
    const reason = i.error ?? "没传上去";
    byReason.set(reason, [...(byReason.get(reason) ?? []), `「${i.name}」`]);
  }
  const groups = [...byReason];
  const lines = groups
    .slice(0, max)
    .map(([reason, names]) => `${names.join("、")}没传上去：${reason}`);
  const rest = groups.slice(max).reduce((n, [, names]) => n + names.length, 0);
  return rest > 0 ? [...lines, `还有 ${rest} 个没传上去`] : lines;
}

/** 拒掉的文件合成一句提示。 */
export function rejectionText(
  rejected: readonly { name: string; reason: string }[],
): string | null {
  if (rejected.length === 0) return null;
  const [first] = rejected;
  if (rejected.length === 1 && first) return `没加上「${first.name}」：${first.reason}`;
  return `${rejected.length} 个文件没加上：${rejected.map((r) => `「${r.name}」${r.reason}`).join("；")}`;
}

/** 输入框里的三种唤起字符。 */
export type Trigger = "@" | "#" | "/";

/**
 * 光标前正在打的 `@xxx`、`#xxx`、`/xxx`。唤起字符要在行首、空白或非 ASCII 字符之后：中文里常连着写
 * 「请@李然」「，@Rondo」，紧跟 ASCII 字符的不算（`a@b` 是邮箱，`a/b` 是路径）；
 * `/` 只认整段开头或行首，避免「左/右」这种中文里的斜杠误触。
 */
export function triggerAt(
  text: string,
  caret: number,
  enabled: readonly Trigger[],
): { trigger: Trigger; query: string; start: number } | null {
  const before = text.slice(0, caret);
  const m = /(^|[^\x21-\x7e])([@#/])([^\s@#/]*)$/.exec(before);
  if (!m) return null;
  const trigger = m[2] as Trigger;
  if (!enabled.includes(trigger)) return null;
  const query = m[3] ?? "";
  const start = caret - query.length - 1;
  if (trigger === "/" && start !== 0 && before[start - 1] !== "\n") return null;
  return { trigger, query, start };
}

/** 把 `start..caret` 这段（唤起字符 + 查询词）换成 `insert`，返回新正文与光标位置。 */
export function replaceRange(
  text: string,
  start: number,
  caret: number,
  insert: string,
): { text: string; caret: number } {
  const next = `${text.slice(0, start)}${insert}${text.slice(caret)}`;
  return { text: next, caret: start + insert.length };
}

/** 按 `q` 过滤候选：名字或 id 前缀优先，其次包含。 */
export function filterByQuery<T>(items: readonly T[], q: string, keys: (t: T) => string[]): T[] {
  const query = q.toLowerCase();
  if (!query) return [...items];
  const prefix: T[] = [];
  const contains: T[] = [];
  for (const it of items) {
    const ks = keys(it).map((k) => k.toLowerCase());
    if (ks.some((k) => k.startsWith(query))) prefix.push(it);
    else if (ks.some((k) => k.includes(query))) contains.push(it);
  }
  return [...prefix, ...contains];
}

/**
 * 存本机前的草稿：传到一半与失败的文件存不下（`File` 不能序列化），丢掉；
 * 已传完的只留附件 id 与元数据。
 */
export function persistable(d: Draft): Draft {
  return { ...d, items: d.items.filter((i) => i.kind !== "file" || i.state === "done") };
}

/** 从本机读回来的东西不一定是本版本写的：形状不对就当没有草稿。 */
export function parseDraft(raw: unknown): Draft | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<Draft>;
  if (typeof r.text !== "string" || !Array.isArray(r.items)) return null;
  const strings = (x: unknown) =>
    Array.isArray(x) ? x.filter((s): s is string => typeof s === "string") : [];
  const items = r.items.filter(
    (i): i is DraftItem =>
      !!i &&
      typeof i === "object" &&
      typeof (i as DraftItem).key === "string" &&
      ["file", "ref", "text"].includes((i as DraftItem).kind) &&
      // 引用必须恰好指向一样东西，坏的恢复时就丢，免得界面上有、发出去没有
      ((i as DraftItem).kind !== "ref" || refTargets(i as RefItem) === 1),
  );
  return {
    text: r.text,
    items,
    capabilities: strings(r.capabilities),
    connectors: strings(r.connectors),
    ...(typeof r.target === "string" && r.target !== "" ? { target: r.target } : {}),
    ...(typeof r.savedAt === "number" && Number.isFinite(r.savedAt) ? { savedAt: r.savedAt } : {}),
  };
}

let seq = 0;
/** 草稿条目的 key：同一页里唯一即可。 */
export function itemKey(prefix: string): string {
  seq += 1;
  return `${prefix}-${Date.now().toString(36)}-${seq}`;
}

/**
 * 草稿 → 发给 `collab.createThread` / `comment` / `reject` 的附带部分（`MessageExtras`）。
 * 只认传完的文件（发送前组件已等过上传）；粘贴的文本与插件给的文字作为带 `text` 的引用。
 * 空的字段不写，免得评论里出现一串空数组。
 */
export function toMessageExtras(d: Draft): MessageExtras {
  const attachments: string[] = [];
  const refs: MessageRef[] = [];
  for (const i of d.items) {
    if (i.kind === "file") {
      if (i.state === "done" && i.attachmentId) attachments.push(i.attachmentId);
    } else if (i.kind === "text") {
      refs.push({ label: i.label, text: i.text, ...(i.source ? { source: i.source } : {}) });
    } else {
      // 输入框加引用、恢复草稿时都已核过恰好一个目标；宿主自己拼的草稿在这里兜底
      const { kind: _k, key: _key, detail: _detail, context: _context, ...ref } = i;
      if (refTargets(ref) === 1) refs.push(ref);
    }
  }
  return {
    ...(attachments.length > 0 ? { attachments } : {}),
    ...(refs.length > 0 ? { refs } : {}),
    ...(d.capabilities.length > 0 ? { capabilities: [...d.capabilities] } : {}),
    ...(d.connectors.length > 0 ? { connectors: [...d.connectors] } : {}),
  };
}

/** 一条引用指向几样东西；协议要求恰好一个（`MessageRef`），不是 1 的不能进草稿。 */
export function refTargets(r: {
  anchor?: unknown;
  entityRef?: string;
  threadId?: string;
  versionId?: string;
}): number {
  return [r.anchor, r.entityRef, r.threadId, r.versionId].filter((x) => x !== undefined).length;
}

/**
 * 先清空再发（`clearOnSend`）没发成时把发出的那份放回框里：发出的正文在前、发送途中新敲的字接在后面，
 * 附件、能力、连接器按 key 去重并回。{@link afterSend} 的反操作：`beforeSend(sent, afterSend(sent, sent))` 等于 `sent`。
 */
export function beforeSend(sent: Draft, cur: Draft): Draft {
  const keys = new Set(sent.items.map((i) => i.key));
  const text = cur.text.trim() === "" ? sent.text : `${sent.text}\n${cur.text}`;
  return {
    text,
    items: [...sent.items, ...cur.items.filter((i) => !keys.has(i.key))],
    capabilities: [...new Set([...sent.capabilities, ...cur.capabilities])],
    connectors: [...new Set([...sent.connectors, ...cur.connectors])],
    ...(cur.target !== undefined
      ? { target: cur.target }
      : sent.target !== undefined
        ? { target: sent.target }
        : {}),
  };
}

/**
 * 发送成功后草稿里还该留什么：发出去的那一份去掉，发送途中新敲的字、新加的附件留着。
 * 正文以发出的正文开头时去掉这段前缀，否则（用户改了已发的部分）整段保留。
 */
export function afterSend(sent: Draft, cur: Draft): Draft {
  if (cur === sent) return emptyDraft();
  const sentKeys = new Set(sent.items.map((i) => i.key));
  return {
    text: cur.text.startsWith(sent.text) ? cur.text.slice(sent.text.length).trimStart() : cur.text,
    items: cur.items.filter((i) => !sentKeys.has(i.key)),
    capabilities: cur.capabilities.filter((c) => !sent.capabilities.includes(c)),
    connectors: cur.connectors.filter((c) => !sent.connectors.includes(c)),
    // 去向不是发出的内容：发送途中接着写的那一份还去同一个地方
    ...(cur.target !== undefined ? { target: cur.target } : {}),
  };
}
