// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { JsonTree } from "./JsonTree";

afterEach(cleanup);

describe("JsonTree", () => {
  it("expands and collapses nested objects by depth", () => {
    render(
      <JsonTree
        title="配置"
        defaultExpandDepth={1}
        data={{ model: "band-pro", limits: { timeoutMs: 3000 } }}
      />,
    );
    expect(screen.getByText('"band-pro"')).toBeTruthy();
    expect(screen.queryByText("3000")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /limits/ }));
    expect(screen.getByText("3000")).toBeTruthy();
  });
});
