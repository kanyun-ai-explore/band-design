// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SelectionBubble } from "./SelectionBubble";

afterEach(cleanup);

describe("SelectionBubble", () => {
  it("renders toolbar actions and fires onSelect", () => {
    const onComment = vi.fn();
    render(
      <SelectionBubble
        actions={[
          { id: "comment", label: "提意见", primary: true, onSelect: onComment },
          { id: "quote", label: "引用", onSelect: () => {} },
        ]}
      />,
    );
    expect(screen.getByRole("toolbar", { name: "选中操作" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "提意见" }));
    expect(onComment).toHaveBeenCalledTimes(1);
  });

  it("hides when open is false", () => {
    const { container } = render(
      <SelectionBubble open={false} actions={[{ id: "a", label: "复制", onSelect: () => {} }]} />,
    );
    expect(container.firstChild).toBeNull();
  });
});
