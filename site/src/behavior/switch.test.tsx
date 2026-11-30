import { getByRole, getByText } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, mount, specimenHtml } from "./helpers";

afterEach(cleanup);

const off = () => mount(specimenHtml("switch", "关"));
const sw = (b: HTMLElement) => getByRole(b, "switch") as HTMLInputElement;

describe("switch 行为", () => {
  it("读屏：是开关（switch），关着 checked 为假，开着为真", () => {
    expect(getByRole(off(), "switch", { name: "通知我", checked: false })).toBeTruthy();
    const on = mount(specimenHtml("switch", "开 :checked"));
    expect(getByRole(on, "switch", { name: "通知我", checked: true })).toBeTruthy();
  });

  it("Tab 移到开关，空格拨动，再按拨回", async () => {
    const b = off();
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(sw(b));
    await user.keyboard(" ");
    expect(sw(b).checked).toBe(true);
    await user.keyboard(" ");
    expect(sw(b).checked).toBe(false);
  });

  it("每次拨动触发一次 change", async () => {
    const b = off();
    const onChange = vi.fn();
    sw(b).addEventListener("change", onChange);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard(" ");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("点文字也拨动：整行都能点", async () => {
    const b = off();
    await userEvent.setup().click(getByText(b, "通知我"));
    expect(sw(b).checked).toBe(true);
  });

  it("请求失败拨回去：把 checked 设回原值，读屏读到的状态跟着回去", async () => {
    const b = off();
    sw(b).addEventListener("change", () => {
      sw(b).checked = false;
    });
    await userEvent.setup().click(sw(b));
    expect(getByRole(b, "switch", { checked: false })).toBe(sw(b));
  });

  it("禁用：拿不到焦点，点文字也不拨", async () => {
    const b = off();
    sw(b).disabled = true;
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).not.toBe(sw(b));
    await user.click(getByText(b, "通知我"));
    expect(sw(b).checked).toBe(false);
  });
});
