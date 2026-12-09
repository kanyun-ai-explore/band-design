// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PaneHeader } from "./ui";

afterEach(cleanup);

describe("PaneHeader 给宿主样式的钩子", () => {
  it("整行带 data-band-pane-head，标题（h2）带 data-band-pane-heading，别的控件两者都不带", () => {
    const { container } = render(
      <PaneHeader title="对话">
        <button type="button">全部</button>
      </PaneHeader>,
    );
    const head = container.querySelector("[data-band-pane-head]");
    expect(head).not.toBeNull();
    const heading = head?.querySelector("[data-band-pane-heading]");
    expect(heading?.tagName).toBe("H2");
    expect(heading?.textContent).toBe("对话");
    const button = head?.querySelector("button");
    expect(button?.hasAttribute("data-band-pane-heading")).toBe(false);
  });
});
