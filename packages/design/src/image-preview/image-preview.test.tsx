// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { ImagePreview } from "./ImagePreview";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("ImagePreview", () => {
  it("opens ui-sdk dialog lightbox on click, zooms, and closes on Escape", async () => {
    render(
      <ImagePreview
        src="data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw=="
        alt="封面草图"
        caption="第 2 版"
      />,
    );
    await d.settle();

    await d.click(screen.getByRole("button", { name: "放大查看图片：封面草图" }));

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("100%")).toBeTruthy();

    await d.click(screen.getByRole("button", { name: "放大" }));
    expect(screen.getByText("125%")).toBeTruthy();

    await d.keys("Escape");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
