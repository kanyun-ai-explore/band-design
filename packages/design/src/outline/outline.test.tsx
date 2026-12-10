// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Outline } from "./Outline";

afterEach(cleanup);

describe("Outline", () => {
  it("marks active item with aria-current=location and calls onSelect", () => {
    const onSelect = vi.fn();
    render(
      <Outline
        title="本页目录"
        activeId="tokens"
        onSelect={onSelect}
        items={[
          { id: "overview", label: "概览", level: 1 },
          { id: "tokens", label: "设计令牌", level: 2 },
          { id: "examples", label: "示例", level: 2 },
        ]}
      />,
    );

    const activeBtn = screen.getByRole("button", { name: "设计令牌" });
    expect(activeBtn.getAttribute("aria-current")).toBe("location");

    fireEvent.click(screen.getByRole("button", { name: "示例" }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "examples" }));
  });
});
