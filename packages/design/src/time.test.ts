import { afterEach, describe, expect, it, vi } from "vitest";
import { fullTime, localDay, relativeWhen, shortTime, shortWhen } from "./time";

afterEach(() => vi.unstubAllEnvs());

describe("消息时间按浏览器本地时区", () => {
  it.each([
    ["Asia/Shanghai", "10-26 12:10", "12:10"],
    ["America/Los_Angeles", "10-25 21:10", "21:10"],
    ["UTC", "10-26 04:10", "04:10"],
  ])("%s：卡片和侧栏用同一个本地钟点，日期也随时区跨日", (tz, card, sidebar) => {
    vi.stubEnv("TZ", tz);
    const iso = "2026-10-26T04:10:00Z";
    expect(shortTime(iso)).toBe(card);
    expect(shortWhen(iso, new Date(iso))).toBe(sidebar);
    expect(shortTime("2026-10-26T12:10:00+08:00")).toBe(card);
  });
  it("跨年：UTC 12-31 23:30 在 +8 显示成次年 01-01 07:30", () => {
    vi.stubEnv("TZ", "Asia/Shanghai");
    const iso = "2026-12-31T23:30:00Z";
    expect(shortTime(iso)).toBe("01-01 07:30");
    // 同一时刻：now 在 2027 年时同年写月/日，不再带 2026 年份前缀
    expect(shortWhen(iso, new Date("2027-01-03T08:00:00+08:00"))).toBe("1/1");
    expect(shortWhen(iso, new Date("2027-01-01T08:00:00+08:00"))).toBe("07:30");
    expect(shortWhen(iso, new Date("2027-01-02T08:00:00+08:00"))).toBe("昨天");
  });
  it.each([
    // 期望值依赖宿主 tzdata 中的 2026 年切换规则；洛杉矶 2026-03-08 02:00 PST 跳到 03:00 PDT（UTC 10:00）
    ["春季跳变前一分钟", "2026-03-08T09:59:00Z", "03-08 01:59"],
    ["春季跳变那一刻", "2026-03-08T10:00:00Z", "03-08 03:00"],
    // 洛杉矶 2026-11-01 02:00 PDT 回拨到 01:00 PST（UTC 09:00）
    ["秋季回拨前一分钟", "2026-11-01T08:59:00Z", "11-01 01:59"],
    ["秋季回拨那一刻", "2026-11-01T09:00:00Z", "11-01 01:00"],
  ])("洛杉矶 DST：%s", (_name, iso, expected) => {
    vi.stubEnv("TZ", "America/Los_Angeles");
    expect(shortTime(iso)).toBe(expected);
    expect(shortWhen(iso, new Date(iso))).toBe(expected.slice(6));
  });
  it.each([
    ["Asia/Shanghai", "10-27", "2026-10-27"],
    ["America/Los_Angeles", "10-26", "2026-10-26"],
    ["UTC", "10-26", "2026-10-26"],
  ])("%s：纯日期也按本地时区，UTC 16:30 在上海已是第二天", (tz, day, full) => {
    vi.stubEnv("TZ", tz);
    const iso = "2026-10-26T16:30:00Z";
    expect(localDay(iso)).toBe(day);
    expect(localDay(iso, { year: true })).toBe(full);
    expect(shortTime(iso).slice(0, 5)).toBe(day);
  });
  it("纯日期跨年：UTC 12-31 16:30 在上海写 2027-01-01", () => {
    vi.stubEnv("TZ", "Asia/Shanghai");
    expect(localDay("2026-12-31T16:30:00Z", { year: true })).toBe("2027-01-01");
  });
  it("无效时间不显示", () => {
    expect(shortTime("invalid")).toBe("");
    expect(localDay("invalid")).toBe("");
    expect(localDay("invalid", { year: true })).toBe("");
  });
});

describe("relativeWhen：按离现在多远写", () => {
  const now = new Date(2026, 11, 1, 16, 20);
  const at = (...a: [number, number, number, number, number, number?]) =>
    new Date(...a).toISOString();
  it.each([
    ["不到 1 分钟", at(2026, 11, 1, 16, 19, 40), "刚刚"],
    ["时钟偏差，晚于现在", at(2026, 11, 1, 16, 21), "刚刚"],
    ["1 分钟", at(2026, 11, 1, 16, 19), "1 分钟前"],
    ["59 分钟", at(2026, 11, 1, 15, 21), "59 分钟前"],
    ["今天更早", at(2026, 11, 1, 9, 40), "09:40"],
    ["今天零点", at(2026, 11, 1, 0, 0), "00:00"],
    ["昨天", at(2026, 10, 30, 18, 5), "昨天"],
    ["前天", at(2026, 10, 29, 18, 5), "11-29"],
    ["今年更早", at(2026, 10, 3, 15, 58), "11-03"],
    ["往年", at(2025, 10, 3, 15, 58), "2025-11-03"],
  ])("%s", (_n, iso, want) => {
    expect(relativeWhen(iso, now)).toBe(want);
  });
  it("昨天但不到 1 小时：按分钟写", () => {
    expect(relativeWhen(at(2026, 10, 30, 23, 50), new Date(2026, 11, 1, 0, 10))).toBe("20 分钟前");
  });
  it("解不出来给空串；完整时刻写年月日钟点", () => {
    expect(relativeWhen("nope", now)).toBe("");
    expect(fullTime(at(2026, 10, 3, 15, 58))).toBe("2026-11-03 15:58");
    expect(fullTime("nope")).toBe("");
  });
});
