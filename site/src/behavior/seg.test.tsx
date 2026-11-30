import { getAllByRole, getByRole } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, mount, nth, specimenHtml } from "./helpers";

afterEach(cleanup);

const seg = () => mount(specimenHtml("seg", ".seg"));

describe("seg 行为", () => {
  it("读屏：一组按钮，组名是「范围」，选中的那段 aria-pressed 为真", () => {
    const box = seg();
    expect(getByRole(box, "group", { name: "范围" })).toBeTruthy();
    const pressed = getAllByRole(box, "button").map((b) => b.getAttribute("aria-pressed"));
    expect(pressed).toEqual(["true", "false", "false"]);
  });

  it("Tab 在各段之间依次移动，每段都在 Tab 顺序里", async () => {
    const box = seg();
    const btns = getAllByRole(box, "button");
    const user = userEvent.setup();
    for (const b of btns) {
      await user.tab();
      expect(document.activeElement).toBe(b);
    }
  });

  it("Enter 选中当前这一段", async () => {
    const box = seg();
    const second = nth(getAllByRole(box, "button"), 1);
    const onClick = vi.fn();
    second.addEventListener("click", onClick);
    const user = userEvent.setup();
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("空格选中当前这一段", async () => {
    const box = seg();
    const second = nth(getAllByRole(box, "button"), 1);
    const onClick = vi.fn();
    second.addEventListener("click", onClick);
    const user = userEvent.setup();
    await user.tab();
    await user.tab();
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("禁用的那一段跳过：拿不到焦点，点了没有反应", async () => {
    const box = seg();
    const btns = getAllByRole(box, "button") as HTMLButtonElement[];
    const [first, second, third] = [nth(btns, 0), nth(btns, 1), nth(btns, 2)];
    second.disabled = true;
    const onClick = vi.fn();
    second.addEventListener("click", onClick);
    const user = userEvent.setup();
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(third);
    await user.click(second);
    expect(onClick).not.toHaveBeenCalled();
    expect(first).toBeTruthy();
  });
});
