// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { DateTimeInput } from "./DateTimeInput";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("DateTimeInput", () => {
  it("renders segmented date and time inputs and steps via ArrowUp", async () => {
    const onDateChange = vi.fn();
    render(
      <DateTimeInput
        defaultDate="2026-10-16"
        defaultTime="09:30"
        ariaLabel="发布时间"
        onDateChange={onDateChange}
      />,
    );
    await d.settle();

    expect(screen.getByRole("group", { name: "发布时间" })).toBeTruthy();
    const spinbuttons = screen.getAllByRole("spinbutton");
    expect(spinbuttons.length).toBeGreaterThanOrEqual(5);
    spinbuttons[0]?.focus();
    await d.keys("ArrowUp");
    expect(onDateChange).toHaveBeenCalled();
  });
});
