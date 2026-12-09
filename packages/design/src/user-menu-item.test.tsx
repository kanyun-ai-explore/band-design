// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { BookOpen, Disc3, Settings } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UserMenuItem } from "./user-menu-item";

afterEach(cleanup);

describe("UserMenuItem", () => {
  it("快捷键不进按钮名称，读屏从 aria-keyshortcuts 取实际按键", () => {
    const onSelect = vi.fn();
    render(
      <UserMenuItem
        icon={Settings}
        label="设置"
        keys={{ label: "Ctrl ,", shortcut: "Control+," }}
        onSelect={onSelect}
      />,
    );
    const button = screen.getByRole("button", { name: "设置" });
    expect(button.getAttribute("aria-keyshortcuts")).toBe("Control+,");
    expect(within(button).getByText("Ctrl ,").closest('[aria-hidden="true"]')).not.toBeNull();
    expect(button.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("蓝点的含义和时刻是读屏描述，不改变按钮名称", () => {
    render(
      <UserMenuItem
        icon={Disc3}
        label="更新"
        trail="今天 16:00"
        dot="有未看的更新"
        onSelect={() => {}}
      />,
    );
    const button = screen.getByRole("button", {
      name: "更新",
      description: "今天 16:00 有未看的更新",
    });
    expect(button.querySelector('.band-user-menu-dot[aria-hidden="true"]')).not.toBeNull();
    const note = within(button).getByText("有未看的更新");
    expect(note.className).toBe("sr-only");
    expect(button.getAttribute("aria-describedby")?.split(" ")).toContain(note.id);
  });

  it("给出 href 时保留原生链接，不拦截导航", () => {
    const onSelect = vi.fn();
    render(<UserMenuItem icon={BookOpen} label="使用文档" href="#docs" onSelect={onSelect} />);
    const link = screen.getByRole("link", { name: "使用文档" });
    expect(link.getAttribute("href")).toBe("#docs");
    expect(fireEvent.click(link)).toBe(true);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});
