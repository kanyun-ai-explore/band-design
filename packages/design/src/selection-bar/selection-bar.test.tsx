// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SelectionBar } from "./SelectionBar";

afterEach(cleanup);

describe("SelectionBar", () => {
  it("renders nothing when count is 0", () => {
    const { container } = render(<SelectionBar count={0} />);
    expect(container.firstChild).toBeNull();
  });

  it("supports select all, clear, and host actions", () => {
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
    fireEvent.click(screen.getByRole("button", { name: "全选" }));
    expect(onSelectAll).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "取消选择" }));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "归档" })).toBeTruthy();
  });
});
