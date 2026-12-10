// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { Slider } from "./Slider";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("Slider", () => {
  it("renders formatted value and steps via keyboard using ui-sdk", async () => {
    const onChange = vi.fn();
    render(
      <Slider
        label="采样温度"
        value={0.7}
        min={0}
        max={2}
        step={0.1}
        formatValue={(v) => v.toFixed(1)}
        onChange={onChange}
      />,
    );
    await d.settle();

    expect(screen.getByText("0.7")).toBeTruthy();
    const input = screen.getByRole("slider", { name: "采样温度" });
    input.focus();
    await d.keys("ArrowRight");
    expect(onChange).toHaveBeenCalledWith(0.8);
  });
});
