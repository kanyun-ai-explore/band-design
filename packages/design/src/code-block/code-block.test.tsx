// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CodeBlock } from "./CodeBlock";

afterEach(cleanup);

describe("CodeBlock", () => {
  it("highlights specified line numbers and supports collapse/expand", () => {
    const code = ["line1", "line2", "line3", "line4", "line5"].join("\n");
    const { container } = render(
      <CodeBlock
        filename="demo.ts"
        language="ts"
        code={code}
        lineNumbers
        startLine={10}
        highlightLines={[11]}
        collapseAfter={3}
      />,
    );

    expect(container.querySelectorAll(".band-code-line").length).toBe(3);
    expect(container.querySelectorAll(".band-code-line[data-hit]").length).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: "展开其余 2 行" }));
    expect(container.querySelectorAll(".band-code-line").length).toBe(5);
  });
});
