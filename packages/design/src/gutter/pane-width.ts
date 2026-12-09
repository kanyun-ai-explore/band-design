/**
 * 栏宽：每人每浏览器一份（不按项目、不按设备同步），记在 localStorage，同时写成根上的 CSS 变量
 * `--band-w-side` / `--band-w-flow` / `--band-w-chat`。外壳启动时写一次（`bootPaneWidths`），骨架与真页读同一组变量，
 * 进页不跳；拖动时只改变量（页面自己重排，不重渲染 React）。
 *
 * 放不下时是 CSS 去压（先压对话、再压流程、再临时收对话），这里记的值不动。
 * 三个右栏（项目页右栏、产物页右栏、产物弹窗右栏）共用 `chat`：这是「对话宽度」，不是各页各一份。
 */
import { useSyncExternalStore } from "react";

export type PaneId = "side" | "flow" | "chat";

export interface PaneSpec {
  /** 默认宽（双击回到它、拖到附近吸住）。 */
  def: number;
  min: number;
  /** 静态上限；放得下多少再由使用处按容器收（`Gutter` 的 `maxOf`）。 */
  max: number;
  /** 拖到比它还窄就算「收起」，松手收起（没有收起的栏不写）。 */
  fold?: number;
}

export const PANES: Readonly<Record<PaneId, PaneSpec>> = {
  side: { def: 248, min: 200, max: 360, fold: 160 },
  flow: { def: 260, min: 220, max: 400 },
  chat: { def: 352, min: 300, max: 720, fold: 240 },
};

const KEY = "band.pane-widths";
const IDS = Object.keys(PANES) as PaneId[];

type Widths = Partial<Record<PaneId, number>>;

function clamp(id: PaneId, w: number): number {
  const s = PANES[id];
  return Math.round(Math.min(s.max, Math.max(s.min, w)));
}

/** 存储里原样的值（只滤掉不是有限数字的）：写回时以它为底，不把读入时的钳制写回存储。 */
function loadRaw(): Widths {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as unknown;
    if (typeof raw !== "object" || raw === null) return {};
    const out: Widths = {};
    for (const id of IDS) {
      const v = (raw as Record<string, unknown>)[id];
      if (typeof v === "number" && Number.isFinite(v)) out[id] = v;
    }
    return out;
  } catch {
    // 无痕窗口、存储被禁、内容坏了：照默认宽
    return {};
  }
}

/** 显示用的栏宽：存储里的值夹进 [min, max]，只在读出来时夹，存储不动。 */
function load(): Widths {
  const out: Widths = {};
  for (const [id, v] of Object.entries(loadRaw()) as [PaneId, number][]) out[id] = clamp(id, v);
  return out;
}

let widths: Widths | undefined;
const listeners = new Set<() => void>();
/** 拖动途中（persist: false）预览着的栏：别的标签页的 storage 事件不能把它退回去。 */
const previewing = new Set<PaneId>();

function state(): Widths {
  widths ??= typeof window === "undefined" ? {} : load();
  return widths;
}

function writeVar(id: PaneId, w: number): void {
  if (typeof document === "undefined") return;
  document.documentElement.style.setProperty(`--band-w-${id}`, `${w}px`);
}

/** 当前栏宽（没记过就是默认宽）。 */
export function paneWidth(id: PaneId): number {
  return state()[id] ?? PANES[id].def;
}

/** 外壳启动调一次：把记下的宽写成根上的变量（幂等）。 */
export function bootPaneWidths(): void {
  for (const id of IDS) writeVar(id, paneWidth(id));
}

/**
 * 设宽度。`persist: false` 是拖动途中（只改变量与订阅者），松手、按键、双击才记。
 * 传进来的值在 [min, max] 里截断。
 */
export function setPaneWidth(id: PaneId, w: number, persist = true): void {
  const v = clamp(id, w);
  const cur = state();
  if (cur[id] === v && !persist) return;
  if (persist) previewing.delete(id);
  else previewing.add(id);
  cur[id] = v;
  writeVar(id, v);
  if (persist) {
    // 别的标签页可能已经记了别的栏：以存储里的为底只改这一项，不用本页的整份缓存盖掉它们
    const disk = loadRaw();
    disk[id] = v;
    save(disk);
  }
  for (const l of listeners) l();
}

/**
 * 撤回拖动途中的预览：结束这一栏的预览态，宽度回到存储里的值（没记过就是默认）。
 * 不写存储：别的标签页途中提交的新值不被旧值覆盖，也不留下过期的预览标记。
 */
export function cancelPanePreview(id: PaneId): void {
  previewing.delete(id);
  const disk = load();
  const cur = state();
  if (disk[id] === undefined) delete cur[id];
  else cur[id] = disk[id];
  writeVar(id, paneWidth(id));
  for (const l of listeners) l();
}

/** 回到默认宽（双击）：同时清掉这一项，不留「恰好等于默认」的记录；其他栏保持存储里最新的值。 */
export function resetPaneWidth(id: PaneId): void {
  const cur = state();
  previewing.delete(id);
  delete cur[id];
  writeVar(id, PANES[id].def);
  const disk = loadRaw();
  delete disk[id];
  save(disk);
  for (const l of listeners) l();
}

function save(w: Widths): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(w));
  } catch {
    // 存不了就这次有效
  }
}

/** 别的标签页改了栏宽：读进来，写变量，通知订阅者（拖动途中自己的那一栏不被打断）。 */
function onStorage(e: StorageEvent): void {
  if (e.key !== KEY && e.key !== null) return;
  // 本页正在拖的那一栏保留预览值（松手时再以存储为底提交）；整页不在拖动时全部重读
  const dragging =
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("band-gutter-dragging");
  const keep = dragging ? [...previewing].map((id) => [id, paneWidth(id)] as const) : [];
  if (!dragging) previewing.clear();
  widths = load();
  for (const [id, w] of keep) widths[id] = w;
  bootPaneWidths();
  for (const l of listeners) l();
}

if (typeof window !== "undefined") window.addEventListener("storage", onStorage);

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function usePaneWidth(id: PaneId): number {
  return useSyncExternalStore(
    subscribe,
    () => paneWidth(id),
    () => PANES[id].def,
  );
}

/** 仅测试：丢掉内存里的缓存，下次重新读 localStorage。 */
export function resetPaneWidthsForTest(): void {
  widths = undefined;
  if (typeof document !== "undefined") {
    for (const id of IDS) document.documentElement.style.removeProperty(`--band-w-${id}`);
  }
}
