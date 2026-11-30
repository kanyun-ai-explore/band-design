import userEvent from "@testing-library/user-event";
import { getByRole } from "@testing-library/dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, mount, specimenHtml } from "./helpers";

afterEach(cleanup);

const primary = () => specimenHtml("button", "主按钮 .primary");

describe("button 行为", () => {
  it("读屏：是按钮，名字就是上面的字", () => {
    const box = mount(primary());
    expect(getByRole(box, "button", { name: "交给 Rondo" })).toBeTruthy();
  });

  it("Enter 按下一次", async () => {
    const box = mount(primary());
    const onClick = vi.fn();
    const btn = getByRole(box, "button");
    btn.addEventListener("click", onClick);
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(btn);
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("空格按下一次", async () => {
    const box = mount(primary());
    const onClick = vi.fn();
    const btn = getByRole(box, "button");
    btn.addEventListener("click", onClick);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("Tab / Shift+Tab 在按钮之间依次移动", async () => {
    const box = mount(
      `${specimenHtml("button", "普通")}${primary()}${specimenHtml("button", "小 .sm")}`,
    );
    const [a, b, c] = Array.from(box.querySelectorAll("button"));
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(a);
    await user.tab();
    expect(document.activeElement).toBe(b);
    await user.tab();
    expect(document.activeElement).toBe(c);
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(b);
  });

  it("type=button：放进表单里点了也不提交", async () => {
    const box = mount(`<form>${primary()}</form>`);
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    box.querySelector("form")?.addEventListener("submit", onSubmit);
    await userEvent.setup().click(getByRole(box, "button"));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("禁用：拿不到焦点，点了没有反应", async () => {
    const box = mount(primary());
    const btn = getByRole(box, "button") as HTMLButtonElement;
    btn.disabled = true;
    const onClick = vi.fn();
    btn.addEventListener("click", onClick);
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).not.toBe(btn);
    await user.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("图标按钮：只有图标，名字来自 aria-label", () => {
    const box = mount(specimenHtml("iconbtn", ".iconbtn"));
    expect(getByRole(box, "button", { name: "更多" })).toBeTruthy();
  });
});
