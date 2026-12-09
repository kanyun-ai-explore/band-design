/**
 * 页面里的 toast：刚做完一件事的即时回执。宿主（外壳）画唯一一层容器 `ToastHost`，
 * 各挂载面只 import 这里的 `toast()` 入队，不自己画容器——多个来源同时弹也落进同一摞，不会各画一层。
 *
 * 模块级 store 是有意为之：`band-design` 是宿主提供的共享模块，宿主与各挂载面拿到同一个
 * 实例；而每个挂载面各开一个 React root，React context 跨不过去。
 *
 * 规则照样张：
 * - 成功 4 秒自己收；鼠标停在上面时不收，移开后 2 秒再收；
 * - 错误不自己走，要么点「重试」要么关掉（没给动作时容器补一个「关闭」）；
 * - 进行中做完在同一条里变成勾（用同一个 id 再调一次 `toast`），不新弹一条；
 * - 同时最多三条，第四条挤掉最早的一条（进行中的先留着）。
 *
 * 模块级状态跟着页面活：测试要清干净用 `dismissAllToasts`。
 */

export type ToastKind = "ok" | "bad" | "busy";

/** toast 上的一个动作（错误一般是「重试」）。 */
export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  /** 缺省 `ok`。 */
  kind?: ToastKind;
  /** 一行说明。 */
  text: string;
  /** 第二行小字。 */
  detail?: string;
  /** 一个动作；错误的「重试」放这里。 */
  action?: ToastAction;
  /** 传已有的 id：改那一条（进行中做完变成勾），不新弹一条。 */
  id?: string;
}

export interface ToastItem {
  id: string;
  kind: ToastKind;
  text: string;
  detail?: string;
  action?: ToastAction;
}

/** 同时最多三条。 */
export const MAX_TOASTS = 3;
/** 成功收起的时长。 */
export const OK_MS = 4000;
/** 鼠标移开后再留的时长。 */
export const LEAVE_MS = 2000;
/** 没有动作的错误，容器补的那个动作。 */
export const TOAST_CLOSE_LABEL = "关闭";

/**
 * 暂停的原因：指针停在这条上、焦点在它里面（键盘用户停在动作按钮上），或整页被切走（`hidden`，标签页在后台）。
 * 来源分开记，走了一个另一个还在时仍然暂停。`hidden` 是整页的状态，由宿主经 `setToastPageHidden` 设，不逐条设。
 */
export type ToastPauseReason = "pointer" | "focus" | "hidden";

interface Entry extends ToastItem {
  timer?: ReturnType<typeof setTimeout>;
  /** 计时器按时的时刻（毫秒时间戳），只在计时器在跑时有意义。 */
  deadline?: number;
  /** 暂停时还剩多少毫秒：页面回来时接着走（指针、焦点离开按「再留 2 秒」，不用它）。 */
  left?: number;
  pausedBy: Set<ToastPauseReason>;
}

const EMPTY: readonly ToastItem[] = [];
let entries: Entry[] = [];
const listeners = new Set<() => void>();
let snapshot: readonly ToastItem[] = EMPTY;
let seq = 0;
/** 整页现在是不是隐藏着（标签页切到后台）。新弹的成功回执在后台不开始计时。 */
let pageHidden = false;

/** `useSyncExternalStore` 的订阅口；宿主与测试都经 `ToastHost` 用。 */
export function subscribeToasts(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 当前这一摞（只读快照，没变时引用不变）。 */
export function toastsSnapshot(): readonly ToastItem[] {
  return snapshot;
}

/** 服务端渲染与测试的缺省快照：没有 toast。 */
export function emptyToasts(): readonly ToastItem[] {
  return EMPTY;
}

function publish(): void {
  snapshot =
    entries.length === 0
      ? EMPTY
      : entries.map((e) => ({
          id: e.id,
          kind: e.kind,
          text: e.text,
          detail: e.detail,
          action: e.action,
        }));
  for (const listener of listeners) listener();
}

function clearTimer(entry: Entry): void {
  if (entry.timer !== undefined) {
    clearTimeout(entry.timer);
    entry.timer = undefined;
  }
}

function arm(id: string, ms: number): void {
  const entry = entries.find((e) => e.id === id);
  if (!entry) return;
  clearTimer(entry);
  entry.left = ms;
  // 暂停中（指针、焦点在里面，或页面隐藏）不排计时器；离开时 resumeToast 再排
  if (entry.pausedBy.size > 0) return;
  entry.deadline = Date.now() + ms;
  entry.timer = setTimeout(() => dismissToast(id), ms);
}

/** 弹一条；传 `id` 就是改那一条。返回它的 id。 */
export function toast(opts: ToastOptions): string {
  const kind = opts.kind ?? "ok";
  const id = opts.id ?? `toast-${++seq}`;
  const existing = entries.find((e) => e.id === id);
  if (existing) {
    clearTimer(existing);
    existing.kind = kind;
    existing.text = opts.text;
    existing.detail = opts.detail;
    existing.action = opts.action;
  } else {
    // 先挤后进：第四条「挤掉最早的一条」，刚进来的这条不能被自己挤掉（三条进行中时，
    // 第四条若是完成消息，找「最早的非进行中」会命中它自己）；被挤掉的那条连同计时器一起收
    if (entries.length >= MAX_TOASTS) {
      const i = entries.findIndex((e) => e.kind !== "busy");
      const [dropped] = entries.splice(i === -1 ? 0 : i, 1);
      if (dropped) clearTimer(dropped);
    }
    entries.push({
      id,
      kind,
      text: opts.text,
      detail: opts.detail,
      action: opts.action,
      pausedBy: new Set(pageHidden ? ["hidden"] : []),
    });
  }
  if (kind === "ok") arm(id, OK_MS);
  publish();
  return id;
}

/** 指针停在上面或焦点进了这条：先不收（`by` 区分两种来源，走了一个另一个还在时照样暂停）。 */
export function pauseToast(id: string, by: ToastPauseReason = "pointer"): void {
  const entry = entries.find((e) => e.id === id);
  if (!entry) return;
  entry.pausedBy.add(by);
  clearTimer(entry);
}

/** 指针 / 焦点离开：成功的那条再留两秒；另一个来源还在就继续暂停。 */
export function resumeToast(id: string, by: ToastPauseReason = "pointer"): void {
  const entry = entries.find((e) => e.id === id);
  if (!entry) return;
  entry.pausedBy.delete(by);
  if (entry.kind !== "ok") return;
  if (entry.pausedBy.size === 0) arm(id, LEAVE_MS);
  // 还被页面隐藏压着：指针 / 焦点这一份已经走了，页面回来时按「再留 2 秒」算，不按暂停前剩的
  else entry.left = LEAVE_MS;
}

/**
 * 整页隐藏 / 回来（`document.visibilityState`，宿主在 `visibilitychange` 里调）：隐藏时所有成功回执暂停，
 * 记下还剩多少；回来时接着走剩下的，不重新数 4 秒，也不先收掉——切走标签页期间回执不能悄悄收了没人看见。
 */
export function setToastPageHidden(hidden: boolean): void {
  if (pageHidden === hidden) return;
  pageHidden = hidden;
  for (const entry of entries) {
    if (hidden) {
      if (entry.timer !== undefined && entry.deadline !== undefined) {
        entry.left = Math.max(entry.deadline - Date.now(), 0);
      }
      entry.pausedBy.add("hidden");
      clearTimer(entry);
    } else {
      entry.pausedBy.delete("hidden");
      // 隐藏时恰好剩 0：回来那一下不立刻收，给「再留 2 秒」
      if (entry.kind === "ok" && entry.pausedBy.size === 0) {
        arm(entry.id, entry.left && entry.left > 0 ? entry.left : LEAVE_MS);
      }
    }
  }
}

/**
 * 行重挂（容器搬进 / 搬出模态）后按挂载这一刻的真实状态对齐暂停原因。
 * 不重置原有计时器：本来没暂停、现在也没暂停的成功 toast 继续按它自己的 4 秒走；
 * 原来暂停、现在指针与焦点都不在了，才按「离开」再留两秒。
 */
export function syncToastPause(id: string, paused: { pointer: boolean; focus: boolean }): void {
  const entry = entries.find((e) => e.id === id);
  if (!entry) return;
  const wasPaused = entry.pausedBy.size > 0;
  // 只对齐指针与焦点；页面隐藏是整页的状态，行重挂不改它
  entry.pausedBy.delete("pointer");
  entry.pausedBy.delete("focus");
  if (paused.pointer) entry.pausedBy.add("pointer");
  if (paused.focus) entry.pausedBy.add("focus");
  if (entry.pausedBy.size > 0) {
    // 已在跑的计时器停掉前先记下剩余，页面回来时（若还是因为隐藏而暂停）接着走
    if (entry.timer !== undefined && entry.deadline !== undefined && pageHidden) {
      entry.left = Math.max(entry.deadline - Date.now(), 0);
    }
    clearTimer(entry);
  } else if (wasPaused && entry.kind === "ok") arm(id, LEAVE_MS);
}

/** 收起一条（动作、Esc、关掉都走这里）。 */
export function dismissToast(id: string): void {
  const i = entries.findIndex((e) => e.id === id);
  if (i < 0) return;
  const [entry] = entries.splice(i, 1);
  if (entry) clearTimer(entry);
  publish();
}

/** 全部收掉（换身份、测试收尾）。 */
export function dismissAllToasts(): void {
  for (const entry of entries) clearTimer(entry);
  entries = [];
  publish();
}
