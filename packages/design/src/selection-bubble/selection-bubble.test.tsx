// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { SelectionBubble } from "./SelectionBubble";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("SelectionBubble", () => {
  it("renders ui-sdk toolbar actions with roving keyboard navigation", async () => {
    const onComment = vi.fn();
    render(
      <SelectionBubble
        actions={[
          { id: "comment", label: "提意见", primary: true, onSelect: onComment },
          { id: "quote", label: "引用", onSelect: () => {} },
        ]}
      />,
    );
    await d.settle();
    expect(screen.getByRole("toolbar", { name: "选中操作" })).toBeTruthy();

    const first = screen.getByRole("button", { name: "提意见" });
    const second = screen.getByRole("button", { name: "引用" });
    first.focus();
    await d.keys("ArrowRight");
    expect(document.activeElement).toBe(second);

    await d.click(first);
    expect(onComment).toHaveBeenCalledTimes(1);
  });

  it("hides when open is false", () => {
    const { container } = render(
      <SelectionBubble open={false} actions={[{ id: "a", label: "复制", onSelect: () => {} }]} />,
    );
    expect(container.firstChild).toBeNull();
  });
});
