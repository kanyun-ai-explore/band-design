// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { Tree, type TreeNode } from "./Tree";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

const NODES: TreeNode[] = [
  {
    id: "src",
    label: "src",
    children: [
      { id: "app", label: "App.tsx", meta: "2.4 KB" },
      { id: "styles", label: "styles.css" },
    ],
  },
  { id: "readme", label: "README.md" },
];

describe("Tree", () => {
  it("expands folder nodes on click and notifies selection", async () => {
    const onSelect = vi.fn();
    render(<Tree nodes={NODES} showFileIcon onSelect={onSelect} />);
    await d.settle();

    const src = screen.getByRole("treeitem", { name: /src/ });
    expect(src.getAttribute("aria-expanded")).toBe("false");
    await d.click(src);
    expect(src.getAttribute("aria-expanded")).toBe("true");

    const app = screen.getByRole("treeitem", { name: /App\.tsx/ });
    await d.click(app);
    expect(onSelect).toHaveBeenLastCalledWith(expect.objectContaining({ id: "app" }));
  });

  it("supports ArrowRight and ArrowLeft keyboard expand/collapse via ui-sdk", async () => {
    render(<Tree nodes={NODES} />);
    await d.settle();
    const src = screen.getByRole("treeitem", { name: /src/ });
    src.focus();
    await d.keys("ArrowRight");
    expect(src.getAttribute("aria-expanded")).toBe("true");
    await d.keys("ArrowLeft");
    expect(src.getAttribute("aria-expanded")).toBe("false");
  });
});
