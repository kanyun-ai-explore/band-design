// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryChip } from "./MemoryChip";

afterEach(cleanup);

describe("MemoryChip", () => {
  it("fires click and remove callbacks independently", () => {
    const onClick = vi.fn();
    const onRemove = vi.fn();
    render(
      <MemoryChip
        scope="工坊"
        label="书面语规范"
        onClick={onClick}
        onRemove={onRemove}
      />,
    );
    fireEvent.click(screen.getByText("书面语规范"));
    expect(onClick).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "移除记忆：书面语规范" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
