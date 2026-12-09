// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { scrollIntoPanel } from "./scroll";

// jsdom 不排版：面板与目标的尺寸、位置都手给
function rect(top: number, height: number): DOMRect {
  return {
    top,
    bottom: top + height,
    height,
    left: 0,
    right: 100,
    width: 100,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

/** 一个 overflow:auto 的面板：视口里顶边在 top、高 height、内容高 content，现在滚到 scrollTop。 */
function panel(parent: HTMLElement, top: number, height: number, content: number, scrollTop = 0) {
  const el = document.createElement("div");
  el.style.overflowY = "auto";
  Object.defineProperty(el, "clientHeight", { value: height });
  Object.defineProperty(el, "scrollHeight", { value: content });
  Object.defineProperty(el, "scrollTop", { value: scrollTop, writable: true });
  el.getBoundingClientRect = () => rect(top, height);
  el.scrollTo = vi.fn() as unknown as typeof el.scrollTo;
  parent.appendChild(el);
  return el;
}

function target(parent: HTMLElement, top: number, height: number) {
  const el = document.createElement("p");
  el.getBoundingClientRect = () => rect(top, height);
  parent.appendChild(el);
  return el;
}

/** jsdom 没有 scrollingElement：指到 html，并把整页的 scrollTo 换成记录 */
function pageScrollSpy() {
  const page = document.documentElement;
  Object.defineProperty(document, "scrollingElement", { value: page, configurable: true });
  const spy = vi.fn();
  page.scrollTo = spy as unknown as typeof page.scrollTo;
  return spy;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("scrollIntoPanel", () => {
  it("已经整个看得见：不滚", () => {
    const box = panel(document.body, 100, 400, 2000);
    scrollIntoPanel(target(box, 200, 30));
    expect(box.scrollTo).not.toHaveBeenCalled();
  });

  it("在下面看不见：只滚到底边贴面板底边（nearest）", () => {
    const box = panel(document.body, 100, 400, 2000, 50);
    scrollIntoPanel(target(box, 600, 30));
    // 底边 630 要贴 500：多滚 130
    expect(box.scrollTo).toHaveBeenCalledWith({ top: 180, behavior: "auto" });
  });

  it("在上面看不见：顶边贴面板顶边", () => {
    const box = panel(document.body, 100, 400, 2000, 300);
    scrollIntoPanel(target(box, 40, 30), { behavior: "smooth" });
    expect(box.scrollTo).toHaveBeenCalledWith({ top: 240, behavior: "smooth" });
  });

  it("比面板还高：顶边对齐，不把开头滚出去", () => {
    const box = panel(document.body, 100, 400, 2000);
    scrollIntoPanel(target(box, 300, 900));
    expect(box.scrollTo).toHaveBeenCalledWith({ top: 200, behavior: "auto" });
  });

  it("start：顶边对齐", () => {
    const box = panel(document.body, 100, 400, 2000, 0);
    scrollIntoPanel(target(box, 700, 40), { block: "start" });
    expect(box.scrollTo).toHaveBeenCalledWith({ top: 600, behavior: "auto" });
  });

  it("目标没有盒子（display: none，量出来全 0）：不滚", () => {
    const box = panel(document.body, 100, 400, 2000, 300);
    const pageScroll = pageScrollSpy();
    const hidden = target(box, 0, 0);
    hidden.getBoundingClientRect = () => ({ ...rect(0, 0), left: 0, right: 0, width: 0 });
    for (const block of ["nearest", "start"] as const) {
      scrollIntoPanel(hidden, { block, page: true });
    }
    expect(box.scrollTo).not.toHaveBeenCalled();
    expect(pageScroll).not.toHaveBeenCalled();
  });

  it("不超出能滚的范围", () => {
    const box = panel(document.body, 100, 400, 1000, 500);
    scrollIntoPanel(target(box, 900, 30), { block: "start" });
    // 想滚到 1300，最多 600
    expect(box.scrollTo).toHaveBeenCalledWith({ top: 600, behavior: "auto" });
  });

  it("只滚最近的那个面板，外层面板和整页都不动", () => {
    const outer = panel(document.body, 0, 800, 3000);
    const inner = panel(outer, 100, 300, 2000);
    const pageScroll = pageScrollSpy();
    scrollIntoPanel(target(inner, 900, 30));
    expect(inner.scrollTo).toHaveBeenCalledTimes(1);
    expect(outer.scrollTo).not.toHaveBeenCalled();
    expect(pageScroll).not.toHaveBeenCalled();
    // 目标在自己的面板里看得见、面板本身在外层下面看不见：也只看自己的面板，外层不动
    const low = panel(outer, 900, 300, 2000);
    scrollIntoPanel(target(low, 1000, 30));
    expect(low.scrollTo).not.toHaveBeenCalled();
    expect(outer.scrollTo).not.toHaveBeenCalled();
  });

  it("没有可滚的面板（内容不比它高的不算）：什么都不滚", () => {
    const flat = panel(document.body, 0, 800, 800);
    const pageScroll = pageScrollSpy();
    scrollIntoPanel(target(flat, 2000, 30));
    expect(flat.scrollTo).not.toHaveBeenCalled();
    expect(pageScroll).not.toHaveBeenCalled();
  });

  it("page：由内往外滚每一层，再滚这一页；外层扣掉里层已经滚过的量", () => {
    const pageScroll = pageScrollSpy();
    const page = document.documentElement;
    Object.defineProperty(page, "clientHeight", { value: 600, configurable: true });
    Object.defineProperty(page, "scrollHeight", { value: 3000, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 600, configurable: true });
    Object.defineProperty(page, "scrollTop", { value: 0, writable: true, configurable: true });
    // 里层面板本身在页面下方 1000，目标在里层里更下面
    const inner = panel(document.body, 1000, 300, 2000);
    scrollIntoPanel(target(inner, 1500, 30), { page: true });
    // 里层：底边 1530 贴 1300，滚 230；目标此后在 1270
    expect(inner.scrollTo).toHaveBeenCalledWith({ top: 230, behavior: "auto" });
    // 整页：1270 + 30 贴 600，滚 700
    expect(pageScroll).toHaveBeenCalledWith({ top: 700, behavior: "auto" });
  });
});
