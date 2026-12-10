// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { Listbox } from "./Listbox";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("Listbox", () => {
  it("selects single and multiple options via ui-sdk listbox", async () => {
    const onChange = vi.fn();
    render(
      <Listbox
        multiple
        ariaLabel="订阅事件"
        defaultValue={["comment"]}
        onChange={onChange}
        options={[
          { value: "comment", label: "新增意见", meta: "实时" },
          { value: "approve", label: "批准通过" },
        ]}
      />,
    );
    await d.settle();

    await d.click(screen.getByRole("option", { name: /批准通过/ }));
    expect(onChange).toHaveBeenCalledWith(["comment", "approve"]);
  });
});
