// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { ToolCall } from "./ToolCall";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("ToolCall", () => {
  it("toggles details via ui-sdk collapsible and formats structured input", async () => {
    render(
      <ToolCall
        name="search_code"
        summary="query=Citation"
        duration="84ms"
        input={{ query: "Citation", limit: 5 }}
        output="3 matches found"
      />,
    );
    await d.settle();

    const btn = screen.getByRole("button");
    expect(btn.getAttribute("aria-expanded")).toBe("false");

    await d.click(btn);
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(/3 matches found/)).toBeTruthy();
    expect(screen.getByText(/"query": "Citation"/)).toBeTruthy();
  });

  it("renders error alert when failed", async () => {
    render(
      <ToolCall
        name="read_file"
        status="error"
        defaultOpen
        error="ENOENT: file not found"
      />,
    );
    await d.settle();
    expect(screen.getByRole("alert").textContent).toBe("ENOENT: file not found");
  });
});
