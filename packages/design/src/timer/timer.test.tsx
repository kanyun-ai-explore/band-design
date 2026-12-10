// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Timer, formatTimerMs } from "./Timer";

afterEach(cleanup);

describe("Timer", () => {
  it("formats clock and Chinese durations accurately", () => {
    expect(formatTimerMs(137_000, "clock")).toBe("02:17");
    expect(formatTimerMs(3_725_000, "clock")).toBe("1:02:05");
    expect(formatTimerMs(137_000, "zh")).toBe("2 分 17 秒");
    expect(formatTimerMs(45_000, "zh")).toBe("45 秒");
  });

  it("renders static elapsedMs and optional running glyph", () => {
    const { container } = render(
      <Timer elapsedMs={92_000} running showGlyph format="zh" ariaLabel="已耗时" />,
    );
    expect(screen.getByText("1 分 32 秒")).toBeTruthy();
    expect(container.querySelector(".glyph.working")).toBeTruthy();
  });
});
