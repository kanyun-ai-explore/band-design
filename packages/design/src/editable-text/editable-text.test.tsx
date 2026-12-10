// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EditableText } from "./EditableText";

afterEach(cleanup);

describe("EditableText", () => {
  it("commits trimmed changes on Enter and discards on Escape", () => {
    const onCommit = vi.fn();
    render(<EditableText value="春季定稿" ariaLabel="文档标题" onCommit={onCommit} />);

    fireEvent.click(screen.getByRole("button"));
    const input = screen.getByRole("textbox", { name: "文档标题" });
    fireEvent.change(input, { target: { value: "  秋季定稿  " } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onCommit).toHaveBeenCalledWith("秋季定稿");

    // Re-open and cancel with Escape
    fireEvent.click(screen.getByRole("button"));
    const input2 = screen.getByRole("textbox", { name: "文档标题" });
    fireEvent.change(input2, { target: { value: "放弃的修改" } });
    fireEvent.keyDown(input2, { key: "Escape" });
    expect(onCommit).toHaveBeenCalledTimes(1);
  });
});
