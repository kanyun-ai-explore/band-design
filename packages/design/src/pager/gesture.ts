/**
 * 手机全屏播放层的翻页手势（更新页、年度回顾共用）：只放判定与常量，纯函数，方便单测。
 * 手势与播放器翻页层保持一致。
 */

/** 按住这么久算「按住暂停」，之后松开不算点按（毫秒）。 */
export const HOLD_TO_PAUSE_MS = 280;
/** 横向位移至少这么多才算滑动（像素）。 */
export const SWIPE_MIN_PX = 48;
/** 横向位移要大于纵向位移的这么多倍才算滑动，免得误吞上下滚动。 */
export const SWIPE_AXIS_RATIO = 1.5;
/** 位移小于它的按下 / 抬起算点按里的抖动（像素）。 */
export const TAP_SLOP_PX = 10;

export type SwipeResult = "next" | "prev" | null;

/** 一次按下到抬起的位移是不是滑动：向左滑进入下一屏，向右滑返回上一屏。 */
export function classifySwipe(dx: number, dy: number): SwipeResult {
  if (Math.abs(dx) < SWIPE_MIN_PX) return null;
  if (Math.abs(dx) <= Math.abs(dy) * SWIPE_AXIS_RATIO) return null;
  return dx < 0 ? "next" : "prev";
}

/** 夹到有效范围；越界的翻页（第一屏再往前、末屏再往后）不动。 */
export function clampIndex(next: number, count: number): number {
  return Math.max(0, Math.min(count - 1, next));
}
