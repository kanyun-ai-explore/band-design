import { getAllByRole, getByRole, getByText } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, mount, specimenHtml } from "./helpers";

afterEach(cleanup);

const off = () => mount(specimenHtml("checkbox", "没勾"));
const box_ = (b: HTMLElement) => getByRole(b, "checkbox") as HTMLInputElement;

describe("checkbox 行为", () => {
  it("读屏：是复选框，名字是 label 里的字，勾上 checked 为真", () => {
    expect(getByRole(off(), "checkbox", { name: "只看我的" })).toBeTruthy();
    const on = mount(specimenHtml("checkbox", "勾上 :checked"));
    expect(getByRole(on, "checkbox", { name: "只看我的", checked: true })).toBeTruthy();
  });

  it("空格勾上，再按取消", async () => {
    const b = off();
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(box_(b));
    await user.keyboard(" ");
    expect(box_(b).checked).toBe(true);
    await user.keyboard(" ");
    expect(box_(b).checked).toBe(false);
  });

  it("Enter 不切换", async () => {
    const b = off();
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(box_(b).checked).toBe(false);
  });

  it("点文字也切换：整行都能点", async () => {
    const b = off();
    await userEvent.setup().click(getByText(b, "只看我的"));
    expect(box_(b).checked).toBe(true);
  });

  it("每个复选框都在 Tab 顺序里", async () => {
    const b = mount(`${specimenHtml("checkbox", "没勾")}${specimenHtml("checkbox", "勾上 :checked")}`);
    const [a, c] = getAllByRole(b, "checkbox");
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(a);
    await user.tab();
    expect(document.activeElement).toBe(c);
  });

  it("半选：用脚本设 indeterminate，点一下变成勾上并清掉半选", async () => {
    const b = mount(specimenHtml("checkbox", "半选 :indeterminate"));
    const input = box_(b);
    input.indeterminate = true;
    expect(input.indeterminate).toBe(true);
    await userEvent.setup().click(input);
    expect(input.indeterminate).toBe(false);
    expect(input.checked).toBe(true);
  });

  it("禁用：拿不到焦点，点文字也不切换", async () => {
    const b = off();
    box_(b).disabled = true;
    const onChange = vi.fn();
    box_(b).addEventListener("change", onChange);
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).not.toBe(box_(b));
    await user.click(getByText(b, "只看我的"));
    expect(box_(b).checked).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("出错：aria-invalid 写在 input 上，勾上以后仍在", async () => {
    const b = off();
    box_(b).setAttribute("aria-invalid", "true");
    await userEvent.setup().click(box_(b));
    expect(box_(b).checked).toBe(true);
    expect(box_(b).getAttribute("aria-invalid")).toBe("true");
  });
});
