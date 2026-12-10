// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { SelectionBar } from "./SelectionBar";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("SelectionBar", () => {
  it("renders nothing when count is 0", () => {
    const { container } = render(<SelectionBar count={0} />);
    expect(container.firstChild).toBeNull();
  });

  it("supports select all, clear, and host actions inside ui-sdk toolbar", async () => {
    const onSelectAll = vi.fn();
    const onClear = vi.fn();
    render(
      <SelectionBar
        count={2}
        total={5}
        onSelectAll={onSelectAll}
        onClear={onClear}
        actions={<button type="button">归档</button>}
      />,
    );
    await d.settle();
    expect(screen.getByRole("toolbar", { name: "已选 2 项批量操作" })).toBeTruthy();

    await d.click(screen.getByRole("button", { name: "全选" }));
    expect(onSelectAll).toHaveBeenCalledTimes(1);
    await d.click(screen.getByRole("button", { name: "取消选择" }));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "归档" })).toBeTruthy();
  });
});
