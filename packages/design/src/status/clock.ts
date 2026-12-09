/** 页面共用的计时表（hook）：「已用」「已 N 分钟没有新进展」都按它走。不读 ctx，`./components` 的 `AgentRun` 也用它。 */
import { useSyncExternalStore } from "react";

/**
 * 页面上所有「已用」共用的一只表：每秒走一格，有人看才走。状态消息和回合栏各自起表时，相位不同，
 * 同一时刻会差一秒。
 */
const clock = (() => {
  let now = Date.now();
  let timer: ReturnType<typeof setInterval> | null = null;
  const subs = new Set<() => void>();
  return {
    get: () => now,
    subscribe(fn: () => void) {
      subs.add(fn);
      if (timer === null) {
        // 有人开始看：先对一次表，不等第一格
        now = Date.now();
        timer = setInterval(() => {
          now = Date.now();
          for (const f of [...subs]) f();
        }, 1000);
      }
      return () => {
        subs.delete(fn);
        if (subs.size === 0 && timer !== null) {
          clearInterval(timer);
          timer = null;
        }
      };
    },
  };
})();

const idle = () => () => {};

/** 「已用」：从 `startedAt` 起，按页面共用的那只表走。没有开始时刻返回 null。 */
export function useElapsed(startedAt: string | undefined): number | null {
  const start = startedAt ? Date.parse(startedAt) : Number.NaN;
  const running = Number.isFinite(start);
  const now = useSyncExternalStore(running ? clock.subscribe : idle, clock.get, clock.get);
  return running ? Math.max(0, now - start) : null;
}

/**
 * 页面共用的那只表的当前时刻（毫秒）：长回合的「已 N 分钟没有新进展」跟着它走，和「已用」同一拍。
 * `active` 为假时不起表（没在跑的回合不用每秒钟重画）。
 */
export function useNow(active = true): number {
  return useSyncExternalStore(active ? clock.subscribe : idle, clock.get, clock.get);
}

/**
 * 按分钟走的表：「12 分钟前」这类相对时间（`relativeWhen`）跟着它重画，一分钟一格、对齐整分，
 * 不跟「已用」那只每秒走的表，免得页面上每个时间标签每秒重画一次。
 */
const minuteClock = (() => {
  let now = Date.now();
  let timer: ReturnType<typeof setTimeout> | null = null;
  const subs = new Set<() => void>();
  const tick = () => {
    now = Date.now();
    for (const f of [...subs]) f();
    timer = setTimeout(tick, 60_000 - (now % 60_000));
  };
  return {
    get: () => now,
    subscribe(fn: () => void) {
      subs.add(fn);
      if (timer === null) {
        now = Date.now();
        timer = setTimeout(tick, 60_000 - (now % 60_000));
      }
      return () => {
        subs.delete(fn);
        if (subs.size === 0 && timer !== null) {
          clearTimeout(timer);
          timer = null;
        }
      };
    },
  };
})();

/** 按分钟走的当前时刻（毫秒）：相对时间标签用它，一分钟重画一次。 */
export function useMinute(): number {
  return useSyncExternalStore(minuteClock.subscribe, minuteClock.get, minuteClock.get);
}
