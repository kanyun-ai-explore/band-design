// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { NumberField } from "./NumberField";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("NumberField", () => {
  it("increments, decrements, and respects min/max bounds via ui-sdk", async () => {
    const onChange = vi.fn();
    render(
      <NumberField
        value={2}
        min={1}
        max={3}
        step={1}
        unit="次"
        ariaLabel="重试次数"
        onChange={onChange}
      />,
    );
    await d.settle();

    await d.click(screen.getByRole("button", { name: "增加重试次数" }));
    expect(onChange).toHaveBeenLastCalledWith(3);

    await d.click(screen.getByRole("button", { name: "减少重试次数" }));
    expect(onChange).toHaveBeenLastCalledWith(1);
  });

  it("steps via ArrowUp and clamps typed input on blur", async () => {
    const onChange = vi.fn();
    render(<NumberField value={4} min={0} max={10} step={2} ariaLabel="并发数" onChange={onChange} />);
    await d.settle();
    const input = screen.getByRole("textbox", { name: "并发数" });
    input.focus();
    await d.keys("ArrowUp");
    expect(onChange).toHaveBeenLastCalledWith(6);

    fireEvent.change(input, { target: { value: "99" } });
    fireEvent.blur(input);
    await d.settle();
    expect(onChange).toHaveBeenLastCalledWith(10);
  });
});
