// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BarList } from "./BarList";

afterEach(cleanup);

describe("BarList", () => {
  it("sorts items when requested and triggers onSelect", () => {
    const onSelect = vi.fn();
    render(
      <BarList
        sort
        items={[
          { id: "a", label: "文档工坊", value: 12, displayValue: "12 次" },
          { id: "b", label: "代码审查", value: 48, displayValue: "48 次" },
        ]}
        onSelect={onSelect}
      />,
    );
    const buttons = screen.getAllByRole("button");
    expect(buttons[0]?.textContent).toContain("代码审查");
    expect(buttons[1]?.textContent).toContain("文档工坊");
    fireEvent.click(buttons[0]!);
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "b" }));
  });
});
