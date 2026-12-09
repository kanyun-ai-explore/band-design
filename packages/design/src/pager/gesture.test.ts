import { describe, expect, it } from "vitest";
import {
  HOLD_TO_PAUSE_MS,
  SWIPE_AXIS_RATIO,
  SWIPE_MIN_PX,
  clampIndex,
  classifySwipe,
} from "./gesture";

describe("翻页手势判定", () => {
  it("常量与稿一致", () => {
    expect([HOLD_TO_PAUSE_MS, SWIPE_MIN_PX, SWIPE_AXIS_RATIO]).toEqual([280, 48, 1.5]);
  });
  it("向左滑下一屏，向右滑上一屏", () => {
    expect(classifySwipe(-60, 0)).toBe("next");
    expect(classifySwipe(60, 5)).toBe("prev");
  });
  it("位移不够或偏纵向不算滑动", () => {
    expect(classifySwipe(-47, 0)).toBeNull();
    expect(classifySwipe(-60, 50)).toBeNull();
    expect(classifySwipe(-60, 39)).toBe("next");
  });
  it("clampIndex 夹在范围内", () => {
    expect(clampIndex(-1, 5)).toBe(0);
    expect(clampIndex(9, 5)).toBe(4);
    expect(clampIndex(2, 5)).toBe(2);
  });
});
