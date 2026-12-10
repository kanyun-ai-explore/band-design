// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CommandBlock } from "./CommandBlock";

afterEach(cleanup);

describe("CommandBlock", () => {
  it("shows command, exit status, and toggles output visibility", () => {
    render(
      <CommandBlock
        command="pnpm test"
        cwd="web-app"
        exitCode={0}
        duration="1.2s"
        output="✓ 42 tests passed"
      />,
    );
    expect(screen.getByText("pnpm test")).toBeTruthy();
    expect(screen.getByText("已完成 · 1.2s")).toBeTruthy();

    const toggle = screen.getByRole("button", { name: "收起" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "输出" }).getAttribute("aria-expanded")).toBe(
      "false",
    );
  });

  it("displays non-zero exit badge in formal Chinese", () => {
    render(<CommandBlock command="tsc --noEmit" exitCode={2} stderr output="TS2322" />);
    expect(screen.getByText("退出码 2")).toBeTruthy();
  });
});
