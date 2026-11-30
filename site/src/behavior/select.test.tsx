import { getByRole } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, mount, specimenHtml } from "./helpers";

afterEach(cleanup);

const html = () => specimenHtml("select", ".select");
const sel = (box: HTMLElement) => getByRole(box, "combobox", { name: "版本" }) as HTMLSelectElement;

describe("select 行为", () => {
  it("读屏：是下拉框，名字来自 aria-label，当前值是第一项", () => {
    const box = mount(html());
    expect(sel(box).value).toBe("v3 · 最新");
    expect(sel(box).selectedOptions[0]?.textContent).toBe("v3 · 最新");
  });

  it("Tab 聚焦", async () => {
    const box = mount(html());
    await userEvent.setup().tab();
    expect(document.activeElement).toBe(sel(box));
  });

  it("挑选：选一项就换值，触发一次 change", async () => {
    const box = mount(html());
    const onChange = vi.fn();
    sel(box).addEventListener("change", onChange);
    await userEvent.setup().selectOptions(sel(box), "v2");
    expect(sel(box).value).toBe("v2");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("选项：每一项都有能读的文字，选项数与页面一致", () => {
    const box = mount(html());
    const opts = Array.from(sel(box).options).map((o) => o.textContent);
    expect(opts).toEqual(["v3 · 最新", "v2"]);
  });

  it("禁用：拿不到焦点，当前值仍然在、仍能读", async () => {
    const box = mount(html().replace("<select", "<select disabled"));
    const s = sel(box);
    await userEvent.setup().tab();
    expect(document.activeElement).not.toBe(s);
    expect(s.disabled).toBe(true);
    expect(s.value).toBe("v3 · 最新");
  });
});
