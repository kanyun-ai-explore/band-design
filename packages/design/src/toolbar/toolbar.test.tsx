// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { Toolbar, ToolbarButton, ToolbarSeparator } from "./Toolbar";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("Toolbar", () => {
  it("supports arrow-key roving focus across buttons via ui-sdk", async () => {
    const onUndo = vi.fn();
    render(
      <Toolbar ariaLabel="编辑工具栏">
        <ToolbarButton onClick={onUndo}>撤销</ToolbarButton>
        <ToolbarButton>重做</ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton variant="primary">发布</ToolbarButton>
      </Toolbar>,
    );
    await d.settle();

    const undo = screen.getByRole("button", { name: "撤销" });
    const redo = screen.getByRole("button", { name: "重做" });
    undo.focus();
    await d.keys("ArrowRight");
    expect(document.activeElement).toBe(redo);

    await d.click(undo);
    expect(onUndo).toHaveBeenCalledTimes(1);
  });
});
