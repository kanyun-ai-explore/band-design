import { getAllByRole, getByRole } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, mount, nth, specimenHtml } from "./helpers";

afterEach(cleanup);

const q = () => mount(specimenHtml("queue", ".qlist"));

describe("queue 行为", () => {
  it("读屏：是带名字的列表，每行是一个列表项", () => {
    const box = q();
    const list = getByRole(box, "list", { name: "Agent 队列" });
    expect(getAllByRole(list, "listitem").length).toBe(2);
  });

  it("序号：从 1 写起，按先后排", () => {
    const box = q();
    const nums = Array.from(box.querySelectorAll(".qn")).map((n) => n.textContent);
    expect(nums).toEqual(["1", "2"]);
  });

  it("Tab 顺序：每一行先停在内容上，再停在「撤回」上", async () => {
    const box = q();
    const user = userEvent.setup();
    const items = getAllByRole(box, "listitem");
    const first = nth(items, 0);
    const entries = Array.from(box.querySelectorAll<HTMLElement>("button.qt"));
    await user.tab();
    expect(document.activeElement).toBe(nth(entries, 0));
    await user.tab();
    expect(document.activeElement).toBe(getByRole(first, "button", { name: "撤回" }));
    await user.tab();
    expect(document.activeElement).toBe(nth(entries, 1));
  });

  it("Enter、空格：内容打开意见，「撤回」撤回，各触发一次", async () => {
    const box = q();
    const open = vi.fn();
    const withdraw = vi.fn();
    const entry = nth(Array.from(box.querySelectorAll<HTMLElement>("button.qt")), 0);
    const w = getByRole(box, "button", { name: "撤回" });
    entry.addEventListener("click", open);
    w.addEventListener("click", withdraw);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(open).toHaveBeenCalledTimes(1);
    await user.tab();
    await user.keyboard(" ");
    expect(withdraw).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("没有撤回权限的行：那一格留空，行里没有按钮可按", () => {
    const box = q();
    const second = nth(getAllByRole(box, "listitem"), 1);
    expect(second.querySelectorAll("button").length).toBe(1);
    expect(second.children.length).toBe(3);
  });

  it("一次交了几条：只写编号", () => {
    const box = q();
    expect(nth(Array.from(box.querySelectorAll("button.qt")), 1).textContent).toMatch(/^#6 #7/);
  });
});
