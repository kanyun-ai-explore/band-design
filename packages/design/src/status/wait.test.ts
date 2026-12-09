import { describe, expect, it } from "vitest";
import { slowNoteOf, turnWaitOf } from "./model";

const START = "2026-12-04T00:00:00.000Z";
const at = (ms: number) => Date.parse(START) + ms;
const MIN = 60_000;

describe("回合在跑时「要等多久、能不能先走」", () => {
  it("不写倒计时：参考取工坊声明的区间，没声明取历史中位数，都没有不给", () => {
    expect(turnWaitOf({ startedAt: START }, [3, 8], at(10_000)).reference).toBe("一般 3–8 分钟");
    expect(
      turnWaitOf({ startedAt: START, usualMs: 3 * MIN }, undefined, at(10_000)).reference,
    ).toBe("一般约 3 分钟");
    expect(turnWaitOf({ startedAt: START }, undefined, at(10_000)).reference).toBeUndefined();
  });

  it("已用超过中位数 2 倍换「比平时久」；正好 2 倍还不算", () => {
    const t = { startedAt: START, usualMs: 3 * MIN };
    expect(turnWaitOf(t, undefined, at(6 * MIN)).reference).toBe("一般约 3 分钟");
    expect(turnWaitOf(t, undefined, at(6 * MIN + 1)).reference).toBe("比平时久（通常约 3 分）");
    // 声明了区间也按中位数判慢：区间是工坊写的期望，中位数才是实测
    expect(turnWaitOf(t, [3, 8], at(7 * MIN)).reference).toBe("比平时久（通常约 3 分）");
  });

  it("「可以先离开」只给长回合：参考 ≥ 2 分钟、或已用 ≥ 1 分钟、或调用处说是长等待", () => {
    expect(turnWaitOf({ startedAt: START, usualMs: 2 * MIN }, undefined, at(1000)).away).toBe(
      "可以先离开，做好了会在「待我处理」提醒你",
    );
    expect(
      turnWaitOf({ startedAt: START, usualMs: 90_000 }, undefined, at(1000)).away,
    ).toBeUndefined();
    expect(turnWaitOf({ startedAt: START }, [1, 2], at(1000)).away).toBeDefined();
    expect(turnWaitOf({ startedAt: START }, [1, 1], at(1000)).away).toBeUndefined();
    expect(turnWaitOf({ startedAt: START }, undefined, at(MIN)).away).toBeDefined();
    expect(turnWaitOf({ startedAt: START }, undefined, at(MIN - 1)).away).toBeUndefined();
    expect(turnWaitOf({}, undefined, at(0), { long: true }).away).toBeDefined();
  });

  it("交付后没人要处理：不许诺提醒，只说结果在哪能看到", () => {
    expect(
      turnWaitOf({ startedAt: START, deliveryNotifiesNobody: true }, undefined, at(2 * MIN)).away,
    ).toBe("可以先离开，做好了会出现在这里，首页也能看到");
  });

  it("很久没进展、正在停下、改工坊回合：不劝离开", () => {
    const stall = { lastProgressAt: START, stallMs: 10 * MIN, noProgressMs: 5 * MIN };
    // 很久没进展：整行让给「已 N 分钟没有新进展」，连「比平时久」也不写（它是这一句的升级）
    expect(
      turnWaitOf({ startedAt: START, usualMs: 3 * MIN, stall }, undefined, at(12 * MIN)),
    ).toEqual({});
    // 阈值没到：照常给
    expect(turnWaitOf({ startedAt: START, stall }, undefined, at(4 * MIN)).away).toBeDefined();
    expect(
      turnWaitOf(
        { startedAt: START, usualMs: 5 * MIN, stopping: { by: "u1" } },
        undefined,
        at(12 * MIN),
      ),
    ).toEqual({});
    expect(
      turnWaitOf({ startedAt: START, kind: "workshop-edit" }, undefined, at(5 * MIN)).away,
    ).toBeUndefined();
  });

  it("slowNoteOf：中位数不到 1 分钟写「不到 1 分钟」；没有中位数或没开始时刻不给", () => {
    expect(slowNoteOf(30_000, 61_000)).toBe("比平时久（通常不到 1 分钟）");
    expect(slowNoteOf(undefined, 10 * MIN)).toBeUndefined();
    expect(slowNoteOf(MIN, null)).toBeUndefined();
  });
});
