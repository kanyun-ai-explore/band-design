import { getByRole } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, mount, specimenHtml } from "./helpers";

afterEach(cleanup);

const row = (r: string) => mount(specimenHtml("pin", r));
const open3 = () => row("待处理 .open");

describe("pin 行为", () => {
  it("读屏：是按钮，名字「意见 #3」，不念裸数字", () => {
    const box = open3();
    expect(getByRole(box, "button", { name: "意见 #3" }).textContent).toBe("3");
  });

  it("Tab 聚焦，Enter 与空格各触发一次", async () => {
    const box = open3();
    const b = getByRole(box, "button", { name: "意见 #3" });
    const onClick = vi.fn();
    b.addEventListener("click", onClick);
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(b);
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("两位数：同一个按钮，字是完整的两位", () => {
    const box = row("两位数");
    expect(getByRole(box, "button", { name: "意见 #12" }).textContent).toBe("12");
  });

  it("多个编号：Tab 按先后顺序逐个走", async () => {
    const box = mount(["待处理 .open", "排队 · 处理中", "待确认 .awaiting"].map((r) => specimenHtml("pin", r)).join(""));
    const bs = Array.from(box.querySelectorAll("button"));
    const user = userEvent.setup();
    for (const b of bs) {
      await user.tab();
      expect(document.activeElement).toBe(b);
    }
  });

  it("正在写的那一条：画「+」，没有编号，对读屏隐藏、不可聚焦", async () => {
    const box = mount(`${row("正在写 .draft").innerHTML}<button type="button">后面</button>`);
    const draft = box.querySelector(".pin.draft") as HTMLElement;
    expect(draft.textContent).toBe("+");
    expect(draft.getAttribute("aria-hidden")).toBe("true");
    await userEvent.setup().tab();
    expect(document.activeElement?.textContent).toBe("后面");
  });
});
