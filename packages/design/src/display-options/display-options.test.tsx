// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { DisplayOptions } from "./DisplayOptions";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("DisplayOptions", () => {
  it("opens ui-sdk popover and dispatches view, sort, and field toggles", async () => {
    const onViewChange = vi.fn();
    const onSortChange = vi.fn();
    const onToggleField = vi.fn();

    render(
      <DisplayOptions
        views={[
          { value: "list", label: "列表" },
          { value: "grid", label: "网格" },
        ]}
        view="list"
        onViewChange={onViewChange}
        sortOptions={[
          { value: "updated", label: "最近更新" },
          { value: "name", label: "名称" },
        ]}
        sortBy="updated"
        onSortChange={onSortChange}
        fields={[{ key: "owner", label: "负责人", visible: true }]}
        onToggleField={onToggleField}
      />,
    );
    await d.settle();

    await d.click(screen.getByRole("button", { name: "显示选项" }));
    await d.click(screen.getByRole("radio", { name: "网格" }));
    expect(onViewChange).toHaveBeenCalledWith("grid");

    fireEvent.change(screen.getByLabelText("排序方式"), { target: { value: "name" } });
    expect(onSortChange).toHaveBeenCalledWith("name");

    await d.click(screen.getByRole("switch", { name: "负责人" }));
    expect(onToggleField).toHaveBeenCalledWith("owner", false);
  });
});
