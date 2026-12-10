// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { NavMenu } from "./NavMenu";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("NavMenu", () => {
  it("opens dropdown panel on trigger click and fires link callback", async () => {
    const onSelect = vi.fn();
    render(
      <NavMenu
        items={[
          {
            id: "docs",
            label: "规范",
            links: [
              { label: "基础令牌", href: "#tokens", description: "颜色、字号与节拍", onSelect },
              { label: "组件库", href: "#components", description: "共享展示与表单件" },
            ],
          },
          { id: "changelog", label: "更新记录", href: "#changelog" },
        ]}
      />,
    );
    await d.settle();

    await d.click(screen.getByRole("button", { name: "规范" }));
    const link = screen.getByRole("link", { name: /基础令牌/ });
    await d.click(link);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});
