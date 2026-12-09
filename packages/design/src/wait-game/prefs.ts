/** 小游戏的本地偏好：只存本浏览器（游戏、声音、累计数）；读写失败（隐私模式）当没存过。 */
import { type GameId, isGameId } from "./model";

const K = "band.waitgame";
const store = (): Storage | undefined => {
  try {
    return typeof localStorage === "undefined" ? undefined : localStorage;
  } catch {
    return undefined;
  }
};
const read = (k: string): string | null => {
  try {
    return store()?.getItem(`${K}.${k}`) ?? null;
  } catch {
    return null;
  }
};
const write = (k: string, v: string): void => {
  try {
    store()?.setItem(`${K}.${k}`, v);
  } catch {
    /* 存不了就只在本次有效 */
  }
};

export const readGame = (): GameId => {
  const v = read("game");
  return isGameId(v) ? v : "bubble";
};
export const writeGame = (g: GameId): void => write("game", g);
/** 声音缺省开。 */
export const readSound = (): boolean => read("sound") !== "off";
export const writeSound = (on: boolean): void => write("sound", on ? "on" : "off");
/**
 * 累计数：每个页面实例只写自己的那一个键（`band.waitgame.<项>.<标签页>`），总数是所有标签页的键加起来。
 * 单写者，没有「读—改—写」被别的标签页打断而丢数的问题（交错操作也不会丢）。
 * 存储不可用或写入失败（隐私模式、配额）时，本标签页自己的计数留在内存里，本次访问内照样累加。
 */
type CountKey = "bubbles" | "merit" | "mines";
const own = new Map<CountKey, number>();
let tab: string | undefined;
/** 每次载入页面换一个写入标识，只放内存：不复用 sessionStorage（「复制标签页」会把它一并复制，两个页面就写同一个键）。 */
const tabId = (): string => {
  tab ??= Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  return tab;
};
const num = (v: string | null): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};
/** 仅测试用：清掉内存里的计数与标签页标识（不从 index 导出）。 */
export const resetMemoryForTest = (): void => {
  own.clear();
  tab = undefined;
};
export const readCount = (k: CountKey): number => {
  let sum = 0;
  const mine = `${K}.${k}.${tabId()}`;
  let mineStored = 0;
  const s = store();
  try {
    if (s)
      for (let i = 0; i < s.length; i++) {
        const key = s.key(i);
        if (!key?.startsWith(`${K}.${k}.`)) continue;
        const v = num(s.getItem(key));
        if (key === mine) mineStored = v;
        else sum += v;
      }
  } catch {
    /* 读不了就只算内存里的 */
  }
  return sum + Math.max(mineStored, own.get(k) ?? 0);
};
export const addCount = (k: CountKey, d = 1): number => {
  const mineNow = Math.max(num(read(`${k}.${tabId()}`)), own.get(k) ?? 0) + d;
  own.set(k, mineNow);
  write(`${k}.${tabId()}`, String(mineNow));
  return readCount(k);
};
/** 设置·通用里的开关「回合进行时显示小游戏」，缺省开。 */
export const WAIT_GAME_ENABLED_KEY = `${K}.enabled`;
export const readEnabled = (): boolean => read("enabled") !== "off";
export const writeEnabled = (on: boolean): void => write("enabled", on ? "on" : "off");
