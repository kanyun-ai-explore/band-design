// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { CommandPalette } from "./CommandPalette";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("CommandPalette", () => {
  it("filters commands and invokes onSelect via ui-sdk command", async () => {
    const onSelect = vi.fn();
    render(
      <CommandPalette
        onSelect={onSelect}
        items={[
          { id: "new-doc", label: "新建文档", group: "文档", shortcut: "⌘N" },
          { id: "settings", label: "项目设置", group: "导航", keywords: "config" },
        ]}
      />,
    );
    await d.settle();

    const input = screen.getByRole("combobox", { name: "命令面板" });
    fireEvent.change(input, { target: { value: "设置" } });
    await d.settle();

    await d.click(screen.getByRole("option", { name: /项目设置/ }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "settings" }));
  });
});
