import { getByRole } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, mount, specimenHtml } from "./helpers";

afterEach(cleanup);

const srow = (r: string) => mount(specimenHtml("srow", r));
const ib = (r: string) => mount(specimenHtml("ib", r));

describe("rows 行为", () => {
  it("侧栏行：是按钮，名字是项目名加时间", () => {
    const box = srow("项目行");
    const b = getByRole(box, "button");
    expect(b.textContent).toBe("每日 AI 资讯昨天");
  });

  it("侧栏行：状态符号对读屏隐藏，名字里没有状态词", () => {
    const box = srow("需要你 .unread");
    expect(box.querySelector(".glyph")?.getAttribute("aria-hidden")).toBe("true");
    expect(getByRole(box, "button").textContent).not.toMatch(/需要你/);
  });

  it("侧栏行：Enter、空格各点一次", async () => {
    const box = srow("项目行");
    const onClick = vi.fn();
    const b = getByRole(box, "button");
    b.addEventListener("click", onClick);
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(b);
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("当前页：aria-current=page 写在行上", () => {
    const box = srow("当前页 aria-current");
    expect(getByRole(box, "button").getAttribute("aria-current")).toBe("page");
    expect(srow("项目行").querySelector("[aria-current]")).toBeNull();
  });

  it("导航行：在带名字的导航里，计数是名字的一部分", () => {
    const box = srow("导航行 .side-nav");
    expect(getByRole(box, "navigation", { name: "主导航" })).toBeTruthy();
    expect(getByRole(box, "button", { name: /待我处理/ }).textContent).toMatch(/3$/);
  });

  it("事项行：整行是一个按钮，主行、副行、动作词都在名字里", () => {
    const box = ib("需要你 .inbox");
    const b = getByRole(box, "button");
    expect(b.textContent).toContain("Rondo 改好了你的意见 #3，确认是否解决");
    expect(b.textContent).toContain("2026 春招活动页 · 10:42");
    expect(b.textContent).toContain("去确认");
    expect(box.querySelectorAll("button").length).toBe(1);
  });

  it("事项行：Enter、空格各点一次，动作词不是第二个按钮", async () => {
    const box = ib("需要你 .inbox");
    const onClick = vi.fn();
    const b = getByRole(box, "button");
    b.addEventListener("click", onClick);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
    await user.tab();
    expect(document.activeElement).not.toBe(b);
  });

  it("正在进行：动作词只写「去看」，状态符号对读屏隐藏", () => {
    const box = ib("正在进行 .inbox.quiet");
    expect(box.querySelector(".act")?.textContent).toBe("去看");
    expect(box.querySelector(".glyph")?.getAttribute("aria-hidden")).toBe("true");
  });
});
