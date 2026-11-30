import { getByRole, getAllByRole } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, mount, specimenHtml } from "./helpers";

afterEach(cleanup);

const pop = () => mount(specimenHtml("pop", ".pop"));

describe("popover 行为", () => {
  it("读屏：是一个带名字的对话框", () => {
    const box = pop();
    expect(getByRole(box, "dialog", { name: "新意见" })).toBeTruthy();
  });

  it("关闭按钮：名字是「关闭」，不是字面的 ×", () => {
    const box = pop();
    const x = getByRole(box, "button", { name: "关闭" });
    expect(x.classList.contains("x")).toBe(true);
    expect(x.getAttribute("type")).toBe("button");
  });

  it("Tab 顺序：关闭、意见框、勾选、发布", async () => {
    const box = pop();
    const user = userEvent.setup();
    const order = [
      getByRole(box, "button", { name: "关闭" }),
      getByRole(box, "textbox", { name: "意见" }),
      getByRole(box, "checkbox"),
      getByRole(box, "button", { name: "发布" }),
    ];
    for (const el of order) {
      await user.tab();
      expect(document.activeElement).toBe(el);
    }
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(order[2]);
  });

  it("意见框：能输入，Shift+Enter 换行", async () => {
    const box = pop();
    const ta = getByRole(box, "textbox", { name: "意见" }) as HTMLTextAreaElement;
    const user = userEvent.setup();
    await user.click(ta);
    await user.keyboard("第一行{Shift>}{Enter}{/Shift}第二行");
    expect(ta.value).toBe("第一行\n第二行");
  });

  it("主按钮：只有一个，点一次触发一次", async () => {
    const box = pop();
    const primaries = box.querySelectorAll("button.primary");
    expect(primaries.length).toBe(1);
    const onClick = vi.fn();
    primaries[0]?.addEventListener("click", onClick);
    await userEvent.setup().click(getByRole(box, "button", { name: "发布" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("放进表单：弹层里的按钮点了不提交表单", async () => {
    const box = mount(`<form>${specimenHtml("pop", ".pop")}</form>`);
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    box.querySelector("form")?.addEventListener("submit", onSubmit);
    const user = userEvent.setup();
    for (const b of getAllByRole(box, "button")) await user.click(b);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
