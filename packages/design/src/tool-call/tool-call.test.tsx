// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ToolCall } from "./ToolCall";

afterEach(cleanup);

describe("ToolCall", () => {
  it("toggles details on click and formats structured input", () => {
    render(
      <ToolCall
        name="search_code"
        summary="query=Citation"
        duration="84ms"
        input={{ query: "Citation", limit: 5 }}
        output="3 matches found"
      />,
    );
    const btn = screen.getByRole("button");
    expect(btn.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(btn);
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(/3 matches found/)).toBeTruthy();
    expect(screen.getByText(/"query": "Citation"/)).toBeTruthy();
  });

  it("renders error alert when failed", () => {
    render(
      <ToolCall
        name="read_file"
        status="error"
        defaultOpen
        error="ENOENT: file not found"
      />,
    );
    expect(screen.getByRole("alert").textContent).toBe("ENOENT: file not found");
  });
});
