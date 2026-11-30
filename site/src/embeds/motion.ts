/**
 * 内容页演示的动效状态（React 版，原件是旧 VitePress 站的 motion.ts）。
 * 动效按 ♩ = 120 走（token `--beat` 500ms、`--bar` 2s）。系统开了「减少动态效果」或点了「暂停动效」，
 * 循环动画停在完整的一帧上，内容不缺。
 */
import { type RefObject, useEffect, useState, useSyncExternalStore } from "react";

/** 一拍的毫秒数，与 token `--beat` 一致。 */
export const BEAT = 500;

let paused = false;
const listeners = new Set<() => void>();
export function setPaused(v: boolean) {
  paused = v;
  for (const l of listeners) l();
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** 访客点了「暂停动效」。 */
export const usePaused = () =>
  useSyncExternalStore(
    subscribe,
    () => paused,
    () => false,
  );

/** 访客的系统开了「减少动态效果」。 */
export function useReduced(): boolean {
  const [r, setR] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setR(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return r;
}

/**
 * 元素进入视口：`seen` 第一次进来后一直为 true（入场动画只演一遍），`visible` 跟着进出（循环动画离开视口就停）。
 * 没有 IntersectionObserver 的环境直接当作已看见。
 */
export function useInView(el: RefObject<HTMLElement | null>, threshold = 0.3) {
  const [state, setState] = useState({ seen: false, visible: false });
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setState({ seen: true, visible: true });
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        const visible = entry?.isIntersecting ?? false;
        setState((s) => ({ seen: s.seen || visible, visible }));
      },
      { threshold },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [el, threshold]);
  return state;
}

/** 按拍子走的计数器：`running` 为真时每拍加一，到 `length` 回到 0；停下时保持当前拍。 */
export function useBeats(length: number, running: boolean): number {
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setBeat((b) => (b + 1) % length), BEAT);
    return () => clearInterval(t);
  }, [length, running]);
  return beat;
}
