import { describe, expect, it } from "vitest";
import { estimateMinutesText } from "./model";

describe("等待说明的预计时长", () => {
  it("工坊声明了区间就用它，写「一般 X–Y 分钟」（en dash）", () => {
    expect(estimateMinutesText([3, 8], undefined)).toBe("一般 3–8 分钟");
    expect(estimateMinutesText([2, 5], 600_000)).toBe("一般 2–5 分钟");
  });

  it("声明的是同一个数：不写成「3–3」，写「一般 3 分钟」", () => {
    expect(estimateMinutesText([3, 3], undefined)).toBe("一般 3 分钟");
  });

  it("没声明就用历史中位数，念成「一般约 N 分钟」", () => {
    expect(estimateMinutesText(undefined, 192_000)).toBe("一般约 3 分钟");
    expect(estimateMinutesText(undefined, 60_000)).toBe("一般约 1 分钟");
    expect(estimateMinutesText(undefined, 45_000)).toBe("一般不到 1 分钟");
  });

  it("两档都没有：不写数字（没有依据的时长比不写更糟）", () => {
    expect(estimateMinutesText(undefined, undefined)).toBeNull();
    expect(estimateMinutesText(undefined, 0)).toBeNull();
    expect(estimateMinutesText(undefined, Number.NaN)).toBeNull();
  });

  it("区间反了或不是正整数：当没声明，不写出「8–3 分钟」", () => {
    // 工坊 schema 编译期就拦着；协议只要求两个正整数、不要求顺序，插件手上的宿主数据不一定是编译器的产出
    expect(estimateMinutesText([8, 3], undefined)).toBeNull();
    expect(estimateMinutesText([3.5, 8], undefined)).toBeNull();
    expect(estimateMinutesText([0, 8], undefined)).toBeNull();
    // 同时有历史中位数时，退回中位数而不是丢掉整句
    expect(estimateMinutesText([8, 3], 300_000)).toBe("一般约 5 分钟");
  });
});
