import { getAllByRole, getByRole } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, mount, specimenHtml } from "./helpers";

afterEach(cleanup);

const card = (row: string) => mount(specimenHtml("thread", row));
const ROWS = ["待处理", "排队", "处理中", "待确认（带回执）", "已解决（插件把整张卡调淡）"];

describe("thread 行为", () => {
  it("读屏：每张卡是一个 article，不是可聚焦的控件", () => {
    for (const r of ROWS) {
      const box = card(r);
      expect(box.querySelector("article.thread")).toBeTruthy();
      expect(box.querySelector("button, a[href], input, textarea, select, [tabindex]")).toBeNull();
    }
  });

  it("头：编号、状态标签、挂在哪，按这个顺序", () => {
    const kids = Array.from(card("待处理").querySelector(".th")?.children ?? []);
    expect(kids.map((k) => k.className.split(" ")[0])).toEqual(["num", "chip", "anchor-chip"]);
    expect(kids[0]?.textContent).toBe("#3");
    expect(kids[2]?.textContent).toBe("标题 · v3");
  });

  it("五种状态：状态标签用字写出状态，不靠颜色", () => {
    const want: Record<string, [string, RegExp]> = {
      待处理: ["s-open", /^待处理$/],
      排队: ["s-queued", /^排队 · 第 \d+ 位$/],
      处理中: ["s-running", /处理中$/],
      "待确认（带回执）": ["s-awaiting", /^待确认$/],
      "已解决（插件把整张卡调淡）": ["s-resolved", /^已解决$/],
    };
    for (const r of ROWS) {
      const chip = card(r).querySelector(".th .chip");
      const [cls, text] = want[r] as [string, RegExp];
      expect(chip?.classList.contains(cls)).toBe(true);
      expect(chip?.textContent ?? "").toMatch(text);
    }
  });

  it("回执：夹在正文后面，写谁交的、改在哪一版、改了什么、改了哪些文件", () => {
    const box = card("待确认（带回执）");
    const t = box.querySelector("article.thread") as HTMLElement;
    const receipt = t.querySelector(".receipt") as HTMLElement;
    expect(receipt.parentElement).toBe(t);
    expect(t.lastElementChild).toBe(receipt);
    expect(receipt.querySelector(".rh")?.textContent).toMatch(/Rondo · 回合回执 · 改在 v\d+/);
    expect(receipt.querySelector(".files")?.textContent).toMatch(/\.tsx/);
    expect(receipt.textContent).toMatch(/标题改成/);
  });

  it("头像：回执里的 Agent 头像对读屏隐藏（名字已经写在字里）", () => {
    const av = card("待确认（带回执）").querySelector(".receipt .av");
    expect(av?.getAttribute("aria-hidden")).toBe("true");
  });

  it("已解决：卡变淡但内容还在，文字照样能读", () => {
    const box = card("已解决（插件把整张卡调淡）");
    const t = box.querySelector("article.thread") as HTMLElement;
    expect(t.style.opacity).toBe("0.62");
    expect(t.textContent).toMatch(/早鸟价写错了/);
    expect(t.querySelector(".chip")?.textContent).toBe("已解决");
  });

  it("键盘：只读的卡不进 Tab 顺序，Tab 直接略过", async () => {
    const box = mount(`${ROWS.map((r) => specimenHtml("thread", r)).join("")}<button type="button">后面</button>`);
    expect(getAllByRole(box, "article").length).toBe(ROWS.length);
    await userEvent.setup().tab();
    expect(document.activeElement).toBe(getByRole(box, "button", { name: "后面" }));
  });
});
