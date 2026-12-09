// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SearchField } from "./SearchField";

afterEach(cleanup);

describe("SearchField", () => {
  it("是带读屏名的搜索框，占位字缺省用名字，快捷键只画提示", () => {
    render(<SearchField label="搜索 Context" value="" onChange={() => {}} shortcut="/" />);
    const box = screen.getByRole("searchbox", { name: "搜索 Context" });
    expect(box.getAttribute("placeholder")).toBe("搜索 Context");
    const key = document.querySelector(".band-search-key");
    expect(key?.textContent).toBe("/");
    expect(box.getAttribute("aria-keyshortcuts")).toBe("/");
  });

  it("输入回报新值；sm 档带 is-sm", () => {
    const onChange = vi.fn();
    render(<SearchField label="搜索" value="" onChange={onChange} size="sm" />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "设计" } });
    expect(onChange.mock.calls[0]?.[0]).toBe("设计");
    expect(document.querySelector(".band-search")?.classList.contains("is-sm")).toBe(true);
  });
});
