/**
 * 本地时刻的写法（不依赖 React）：`shortTime` / `localDay` 的实现在这里，`runtime.tsx` 与
 * `./components` 子路径的 `display.ts` 都从这里转出——两处公开面不变，只是实现归一。
 * 时区按本地：不能直接切 ISO 字符串，那是 UTC 日期。
 */
const pad = (n: number) => String(n).padStart(2, "0");
const monthDay = (t: Date) => `${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
const localClock = (t: Date) => `${pad(t.getHours())}:${pad(t.getMinutes())}`;

/** `10-21 09:40`：界面上的本地时间，与侧栏共用钟点格式；解不出来的时刻给空串。 */
export function shortTime(iso: string): string {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return "";
  return `${monthDay(t)} ${localClock(t)}`;
}

/** 本地时区的日期：`10-21`，`{ year: true }` 写 `2026-10-21`。 */
export function localDay(iso: string, opts: { year?: boolean } = {}): string {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return "";
  return opts.year ? `${t.getFullYear()}-${monthDay(t)}` : monthDay(t);
}

/** 列表行尾的时间：今天写 `09:40`，昨天写「昨天」，今年写 `10/21`，更早写 `2025/10/21`。按本地时区。 */
export function shortWhen(iso: string, now: Date): string {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return "";
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((day(now) - day(t)) / 86_400_000);
  if (diff <= 0) return localClock(t);
  if (diff === 1) return "昨天";
  if (t.getFullYear() === now.getFullYear()) return `${t.getMonth() + 1}/${t.getDate()}`;
  return `${t.getFullYear()}/${t.getMonth() + 1}/${t.getDate()}`;
}

/**
 * 「什么时候」按离现在多远写（全局一套，见「产物出处只写一处」稿）：出处标签、动态、列表行尾都用它。
 * 不到 1 分钟「刚刚」，不到 1 小时「N 分钟前」，今天更早写钟点 `09:40`，昨天写「昨天」，今年更早写 `11-03`，
 * 往年写 `2025-11-03`。按本地时区；将来的时刻（时钟偏差）当「刚刚」。完整时刻放悬停与读屏（`fullTime`）。
 */
export function relativeWhen(iso: string, now: Date): string {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return "";
  const mins = Math.floor((now.getTime() - t.getTime()) / 60_000);
  if (mins < 1) return "刚刚";
  if (mins < 60) return `${mins} 分钟前`;
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((day(now) - day(t)) / 86_400_000);
  if (diff <= 0) return localClock(t);
  if (diff === 1) return "昨天";
  if (t.getFullYear() === now.getFullYear()) return monthDay(t);
  return `${t.getFullYear()}-${monthDay(t)}`;
}

/** 完整的本地时刻 `2026-11-03 15:58`：`relativeWhen` 的悬停提示与读屏名字。 */
export function fullTime(iso: string): string {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return "";
  return `${t.getFullYear()}-${monthDay(t)} ${localClock(t)}`;
}
