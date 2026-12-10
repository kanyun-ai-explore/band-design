// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ScrollArea } from "./ScrollArea";

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ScrollArea", () => {
  it("renders accessible scrollable region with content", () => {
    render(
      <ScrollArea maxHeight="160px" ariaLabel="变更日志">
        <div>第 1 条记录</div>
        <div>第 2 条记录</div>
      </ScrollArea>,
    );
    expect(screen.getByRole("region", { name: "变更日志" })).toBeTruthy();
    expect(screen.getByText("第 1 条记录")).toBeTruthy();
  });
});
