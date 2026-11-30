import { getAllByText } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, mount, specimenHtml } from "./helpers";

afterEach(cleanup);

const CHIP_ROWS = [
  "运行中 .s-running",
  "排队 .s-queued",
  "通过 .s-approved",
  "待确认 .s-awaiting",
  "审阅中 .s-in_review",
  "失败 .s-failed",
  "缺省（无状态）",
  "不带点 .plain",
] as const;
const all = () => mount(CHIP_ROWS.map((r) => specimenHtml("chip", r)).join("") + specimenHtml("tag", ".tag"));

describe("chip 行为", () => {
  it("读屏：是一段普通文字，没有按钮、链接等角色", () => {
    const box = all();
    expect(box.querySelectorAll(".chip, .tag").length).toBe(CHIP_ROWS.length + 1);
    expect(box.querySelector("button, a, [role], [tabindex]")).toBeNull();
  });

  it("文字写状态本身：每个状态标签都有字，不只是一个彩色点", () => {
    const box = all();
    for (const c of Array.from(box.querySelectorAll(".chip"))) {
      expect((c.textContent ?? "").trim().length).toBeGreaterThan(0);
    }
    expect(getAllByText(box, "构建失败").length).toBe(1);
  });

  it("颜色类跟状态走：状态类名与表里一一对应，不带类的是缺省灰", () => {
    const box = all();
    const cls = Array.from(box.querySelectorAll(".chip")).map((c) =>
      Array.from(c.classList).find((k) => k.startsWith("s-")) ?? "none",
    );
    expect(cls).toEqual(["s-running", "s-queued", "s-approved", "s-awaiting", "s-in_review", "s-failed", "none", "s-approved"]);
  });

  it(".plain：去掉点的写法只加一个类，字与状态类不变", () => {
    const box = mount(specimenHtml("chip", "不带点 .plain"));
    const c = box.querySelector(".chip") as HTMLElement;
    expect(c.classList.contains("plain")).toBe(true);
    expect(c.classList.contains("s-approved")).toBe(true);
    expect(c.textContent).toBe("已选");
  });

  it("不能点：点了没有反应，Tab 也停不到", async () => {
    const box = mount(`${all().innerHTML}<button type="button">后面</button>`);
    const chip = box.querySelector(".chip") as HTMLElement;
    expect(chip.tagName).toBe("SPAN");
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement?.textContent).toBe("后面");
    await user.click(chip);
    expect(document.activeElement).not.toBe(chip);
    expect(document.activeElement).toBe(document.body);
  });

  it("标签 .tag：只是文字，不带状态类", () => {
    const box = mount(specimenHtml("tag", ".tag"));
    const t = box.querySelector(".tag") as HTMLElement;
    expect(t.textContent).toBe("网页");
    expect(Array.from(t.classList).some((k) => k.startsWith("s-"))).toBe(false);
  });
});
