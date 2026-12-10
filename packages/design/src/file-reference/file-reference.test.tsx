// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FileReference,
  formatReferenceLocation,
  formatReferencePath,
} from "./FileReference";

afterEach(cleanup);

describe("FileReference helpers", () => {
  it("compacts deep directory paths while preserving parent folder", () => {
    expect(formatReferencePath("a/b/c/auth.ts", true)).toEqual({
      dir: "…/c/",
      name: "auth.ts",
    });
    expect(formatReferencePath("a/b/c/auth.ts", false)).toEqual({
      dir: "a/b/c/",
      name: "auth.ts",
    });
  });

  it("formats single line, line range, and section labels", () => {
    expect(formatReferenceLocation(42)).toBe(":42");
    expect(formatReferenceLocation(42, 58)).toBe(":42-58");
    expect(formatReferenceLocation(undefined, undefined, "第 3 节")).toBe("· 第 3 节");
  });
});

describe("FileReference", () => {
  it("renders interactive button with full path tooltip and click handler", () => {
    const onClick = vi.fn();
    render(
      <FileReference
        path="src/components/citation/Citation.tsx"
        line={12}
        endLine={24}
        change="modified"
        onClick={onClick}
      />,
    );
    const btn = screen.getByRole("button");
    expect(btn.getAttribute("title")).toBe("src/components/citation/Citation.tsx:12-24");
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
