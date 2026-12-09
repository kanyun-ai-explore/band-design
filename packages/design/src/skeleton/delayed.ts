import { useEffect, useRef, useState } from "react";

export interface DelayedVisibleOptions {
  /** 等待超过这么久才显示（毫秒）；更快的读取不闪一下骨架。 */
  delay?: number;
  /** 一旦显示，至少停这么久（毫秒）再撤，避免出现又立刻消失的抖动。 */
  minVisible?: number;
}

/** 默认值：200ms 内不画，画了至少留 400ms（最短停留只在组件一直挂着、`pending` 来回变时生效）。 */
export const SKELETON_DELAY_MS = 200;
export const SKELETON_MIN_VISIBLE_MS = 400;

/**
 * 「延迟显示」：`pending` 为真并持续超过 `delay`，才返回 true；返回 true 之后至少保持 `minVisible`。
 * `pending` 先真后假的间隔短于 `delay` 时一直返回 false（骨架从没出现过）。
 */
export function useDelayedVisible(
  pending: boolean,
  { delay = SKELETON_DELAY_MS, minVisible = SKELETON_MIN_VISIBLE_MS }: DelayedVisibleOptions = {},
): boolean {
  const [shown, setShown] = useState(false);
  const shownAt = useRef(0);
  useEffect(() => {
    if (pending) {
      if (shown) return;
      const t = setTimeout(() => {
        shownAt.current = Date.now();
        setShown(true);
      }, delay);
      return () => clearTimeout(t);
    }
    if (!shown) return;
    const left = Math.max(0, minVisible - (Date.now() - shownAt.current));
    const t = setTimeout(() => setShown(false), left);
    return () => clearTimeout(t);
  }, [pending, shown, delay, minVisible]);
  return shown;
}
