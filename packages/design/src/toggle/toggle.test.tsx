// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { Toggle, ToggleGroup } from "./Toggle";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("Toggle", () => {
  it("toggles aria-pressed state and fires callback via ui-sdk", async () => {
    const onPressedChange = vi.fn();
    render(<Toggle onPressedChange={onPressedChange}>自动换行</Toggle>);
    await d.settle();
    const btn = screen.getByRole("button", { name: "自动换行" });
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    await d.click(btn);
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    expect(onPressedChange).toHaveBeenCalledWith(true);
  });

  it("supports multiple selection in ToggleGroup via ui-sdk", async () => {
    const onChange = vi.fn();
    render(
      <ToggleGroup
        ariaLabel="代码显示"
        defaultValue={["wrap"]}
        onChange={onChange}
        items={[
          { value: "wrap", label: "自动换行" },
          { value: "lines", label: "显示行号" },
        ]}
      />,
    );
    await d.settle();
    await d.click(screen.getByRole("button", { name: "显示行号" }));
    expect(onChange).toHaveBeenCalledWith(["wrap", "lines"]);
  });
});
