// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { Calendar, DatePicker } from "./DatePicker";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("Calendar & DatePicker", () => {
  it("selects a day in Calendar via ui-sdk", async () => {
    const onChange = vi.fn();
    render(<Calendar defaultValue="2026-10-16" onChange={onChange} />);
    await d.settle();

    expect(screen.getByRole("grid")).toBeTruthy();
    await d.click(screen.getByRole("gridcell", { name: /18日/ }));
    expect(onChange).toHaveBeenCalledWith("2026-10-18");
  });

  it("opens calendar popup from DatePicker trigger", async () => {
    render(<DatePicker defaultValue="2026-10-16" ariaLabel="截止日期" />);
    await d.settle();

    await d.click(screen.getByRole("button", { name: "打开截止日期日历" }));
    expect(screen.getByRole("grid")).toBeTruthy();
  });
});
