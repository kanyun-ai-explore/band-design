/**
 * 等待小游戏的纯逻辑：不碰 DOM、不读时间，随机数由调用方给，方便测。
 * 扫雷：第一下必不触雷、空白处连片翻开、数字上旗数够时翻开周围、全部排除算赢并自动补齐余旗。
 */

export type GameId = "bubble" | "fish" | "mines";
export const GAMES: readonly { id: GameId; label: string }[] = [
  { id: "bubble", label: "捏泡泡" },
  { id: "fish", label: "敲木鱼" },
  { id: "mines", label: "扫雷" },
];

export function isGameId(v: unknown): v is GameId {
  return v === "bubble" || v === "fish" || v === "mines";
}

export type Rng = () => number;

export interface Cell {
  mine: boolean;
  open: boolean;
  flag: boolean;
  /** 周围的雷数；布雷之前是 0。 */
  n: number;
}

export interface Board {
  w: number;
  h: number;
  mines: number;
  cells: Cell[];
  /** 已布雷（第一下之后）。 */
  placed: boolean;
  state: "playing" | "won" | "lost";
  /** 触雷的那一格下标。 */
  boom?: number;
}

/** 宽/窄两档都取精确 3:2，切游戏零高度抖动。 */
export function bubbleGridSize(wide: boolean): { cols: number; rows: number } {
  return wide ? { cols: 9, rows: 6 } : { cols: 6, rows: 4 };
}

/** 扫雷网格同样取 3:2（约 16.7% 雷密度），宽屏 12×8、卡片与手机 9×6。 */
export function mineGridSize(wide: boolean): { w: number; h: number; m: number } {
  return wide ? { w: 12, h: 8, m: 16 } : { w: 9, h: 6, m: 9 };
}

export function newBoard(w: number, h: number, mines: number): Board {
  return {
    w,
    h,
    mines: Math.min(mines, w * h - 9 > 0 ? w * h - 9 : 0),
    cells: Array.from({ length: w * h }, () => ({ mine: false, open: false, flag: false, n: 0 })),
    placed: false,
    state: "playing",
  };
}

export function neighbours(b: Pick<Board, "w" | "h">, i: number): number[] {
  const x = i % b.w;
  const y = Math.floor(i / b.w);
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx < b.w && ny >= 0 && ny < b.h) out.push(ny * b.w + nx);
    }
  return out;
}

/** 在 `safe` 及其周围一圈之外随机布雷（第一下必不触雷，且落在空白处，能翻开一片）。 */
function place(b: Board, safe: number, rng: Rng): void {
  const banned = new Set([safe, ...neighbours(b, safe)]);
  const pool: number[] = [];
  for (let i = 0; i < b.cells.length; i++) if (!banned.has(i)) pool.push(i);
  for (let k = pool.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    const a = pool[k] as number;
    pool[k] = pool[j] as number;
    pool[j] = a;
  }
  for (const i of pool.slice(0, b.mines)) (b.cells[i] as Cell).mine = true;
  for (let i = 0; i < b.cells.length; i++)
    (b.cells[i] as Cell).n = neighbours(b, i).filter((j) => (b.cells[j] as Cell).mine).length;
  b.placed = true;
}

function clone(b: Board): Board {
  return { ...b, cells: b.cells.map((c) => ({ ...c })) };
}

/** 翻开一格；返回新棋盘与这一下翻开的格子（按翻开的先后，动画与声音用）。 */
export function reveal(prev: Board, i: number, rng: Rng): { board: Board; opened: number[] } {
  const b = clone(prev);
  const first = b.cells[i];
  if (b.state !== "playing" || !first || first.open || first.flag)
    return { board: prev, opened: [] };
  if (!b.placed) place(b, i, rng);
  const opened: number[] = [];
  const queue = [i];
  while (queue.length > 0) {
    const k = queue.shift() as number;
    const c = b.cells[k] as Cell;
    if (c.open || c.flag) continue;
    c.open = true;
    opened.push(k);
    if (c.mine) {
      b.state = "lost";
      b.boom = k;
      break;
    }
    if (c.n === 0) queue.push(...neighbours(b, k));
  }
  if (b.state === "playing" && b.cells.every((c) => c.open || c.mine)) {
    b.state = "won";
    for (const c of b.cells) if (c.mine) c.flag = true;
  }
  return { board: b, opened };
}

export function toggleFlag(prev: Board, i: number): Board {
  const c = prev.cells[i];
  if (prev.state !== "playing" || !c || c.open) return prev;
  const b = clone(prev);
  (b.cells[i] as Cell).flag = !c.flag;
  return b;
}

/** 在数字上按、周围旗数等于数字时翻开周围没插旗的格子；插错了就触雷。 */
export function chord(prev: Board, i: number, rng: Rng): { board: Board; opened: number[] } {
  const c = prev.cells[i];
  if (prev.state !== "playing" || !c || !c.open || c.n === 0) return { board: prev, opened: [] };
  const around = neighbours(prev, i);
  const flags = around.filter((j) => (prev.cells[j] as Cell).flag).length;
  if (flags !== c.n) return { board: prev, opened: [] };
  let board = prev;
  const opened: number[] = [];
  for (const j of around) {
    const r = reveal(board, j, rng);
    board = r.board;
    opened.push(...r.opened);
  }
  return { board, opened };
}

export function flagsLeft(b: Board): number {
  return b.mines - b.cells.filter((c) => c.flag).length;
}

/** 触雷后其余雷从触雷处往外依次显出：返回按距离排好的雷的下标。 */
export function mineReveal(b: Board): number[] {
  if (b.boom === undefined) return [];
  const bx = b.boom % b.w;
  const by = Math.floor(b.boom / b.w);
  return b.cells
    .map((c, i) => ({ c, i }))
    .filter(({ c, i }) => c.mine && i !== b.boom)
    .map(({ i }) => ({ i, d: Math.hypot((i % b.w) - bx, Math.floor(i / b.w) - by) }))
    .sort((a, z) => a.d - z.d)
    .map(({ i }) => i);
}

/** 泡泡纸：按列数与行数排出泡泡，裁掉一半的边缘泡泡不算在内。 */
export function bubbleCount(cols: number, rows: number): number {
  return cols * rows;
}
