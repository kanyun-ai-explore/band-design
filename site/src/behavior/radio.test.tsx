import { getAllByRole, getByRole, getByText } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, mount, nth, specimenHtml } from "./helpers";

afterEach(cleanup);

// 组页「代码」一节写的结构：fieldset + legend，三个同名 radio；第一个预选。
// 单个 radio 的 HTML 取自页面示例（保证变异自测时它们也变成 div）。
const group = () => {
  const one = (label: string, checked: boolean) =>
    specimenHtml("radio", checked ? "选中 :checked" : "没选")
      .replace(/name="r2?"/, 'name="vis"')
      .replace("仅团队", label);
  return mount(
    `<fieldset><legend>谁能看到</legend>${one("仅团队", true)}${one("指定的人", false)}${one("所有人", false)}</fieldset><button type="button">下一个</button>`,
  );
};

describe("radio 行为", () => {
  it("读屏：一组单选，组名来自 legend，选中的 checked 为真", () => {
    const b = group();
    expect(getByRole(b, "group", { name: "谁能看到" })).toBeTruthy();
    expect(getByRole(b, "radio", { name: "仅团队", checked: true })).toBeTruthy();
    expect(getByRole(b, "radio", { name: "所有人", checked: false })).toBeTruthy();
  });

  it("Tab 进入这一组停在选中的那一项，再按一次离开这一组", async () => {
    const b = group();
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(getByRole(b, "radio", { name: "仅团队" }));
    await user.tab();
    expect(document.activeElement).toBe(getByRole(b, "button"));
  });

  it("↓ → 移到下一项并同时选中，到头循环", async () => {
    const b = group();
    const rs = getAllByRole(b, "radio") as HTMLInputElement[];
    const [a, c, d] = [nth(rs, 0), nth(rs, 1), nth(rs, 2)];
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(c);
    expect([a.checked, c.checked, d.checked]).toEqual([false, true, false]);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(d);
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(a);
    expect(a.checked).toBe(true);
  });

  it("↑ ← 移到上一项并同时选中", async () => {
    const b = group();
    const rs = getAllByRole(b, "radio") as HTMLInputElement[];
    const [a, c, d] = [nth(rs, 0), nth(rs, 1), nth(rs, 2)];
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{ArrowUp}");
    expect(document.activeElement).toBe(d);
    expect(d.checked).toBe(true);
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(c);
    expect(a.checked).toBe(false);
  });

  it("点文字选中这一项，同组其余的取消", async () => {
    const b = group();
    await userEvent.setup().click(getByText(b, "指定的人"));
    const rs = getAllByRole(b, "radio") as HTMLInputElement[];
    const [a, c] = [nth(rs, 0), nth(rs, 1)];
    expect([a.checked, c.checked]).toEqual([false, true]);
  });

  it("点已选中的那一项不会取消", async () => {
    const b = group();
    const a = getByRole(b, "radio", { name: "仅团队" }) as HTMLInputElement;
    await userEvent.setup().click(a);
    expect(a.checked).toBe(true);
  });

  it("整组禁用：Tab 跳过整组", async () => {
    const b = group();
    for (const r of getAllByRole(b, "radio") as HTMLInputElement[]) r.disabled = true;
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(getByRole(b, "button"));
  });

  it("出错：aria-invalid 写在每个 input 上", () => {
    const b = group();
    for (const r of getAllByRole(b, "radio")) r.setAttribute("aria-invalid", "true");
    expect(getAllByRole(b, "radio").every((r) => r.getAttribute("aria-invalid") === "true")).toBe(true);
  });
});
