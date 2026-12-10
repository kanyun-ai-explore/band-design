// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ImagePreview } from "./ImagePreview";

afterEach(cleanup);

describe("ImagePreview", () => {
  it("opens lightbox on click, zooms, and closes on Escape", () => {
    render(<ImagePreview src="data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==" alt="封面草图" caption="第 2 版" />);
    fireEvent.click(screen.getByRole("button", { name: "放大查看图片：封面草图" }));

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("100%")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "放大" }));
    expect(screen.getByText("125%")).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
