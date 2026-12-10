// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { OverflowList } from "./OverflowList";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("OverflowList", () => {
  it("collapses items past maxVisible into +N ui-sdk popover", async () => {
    const tags = ["设计规范", "代码审校", "数据看板", "深色模式", "多端适配"];
    render(
      <OverflowList
        items={tags}
        maxVisible={3}
        getKey={(t) => t}
        renderItem={(t) => <span className="chip">{t}</span>}
      />,
    );
    await d.settle();

    expect(screen.getByText("设计规范")).toBeTruthy();
    expect(screen.queryByText("深色模式")).toBeNull();

    const trigger = screen.getByRole("button", { name: "展开其余 2 项" });
    expect(trigger.textContent).toBe("+2");
    await d.click(trigger);
    expect(screen.getByText("深色模式")).toBeTruthy();

    await d.keys("Escape");
    expect(screen.queryByText("深色模式")).toBeNull();
  });
});
