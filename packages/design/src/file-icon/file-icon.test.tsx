// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FileIcon, resolveFileIconKind } from "./FileIcon";

afterEach(cleanup);

describe("FileIcon", () => {
  it("resolves file kinds cleanly by extension or trailing slash", () => {
    expect(resolveFileIconKind("src/App.tsx")).toBe("code");
    expect(resolveFileIconKind("report.csv")).toBe("table");
    expect(resolveFileIconKind("cover.webp")).toBe("image");
    expect(resolveFileIconKind("assets/")).toBe("folder");
    expect(resolveFileIconKind("README")).toBe("file");
  });

  it("sets data-kind and supports explicit kind override", () => {
    const { container } = render(<FileIcon name="notes.md" kind="archive" tile />);
    const el = container.querySelector(".band-ficon");
    expect(el?.getAttribute("data-kind")).toBe("archive");
    expect(el?.hasAttribute("data-tile")).toBe(true);
  });
});
