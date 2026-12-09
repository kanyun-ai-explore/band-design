// @vitest-environment jsdom
import { type Mock, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attachSheet, settle } from "./gesture";

describe("底部面板放手落点", () => {
  it("点一下在大半屏与全屏之间切", () => {
    expect(settle({ moved: false, state: "rest", ratio: 0.8, v: 0 })).toBe("full");
    expect(settle({ moved: false, state: "full", ratio: 1, v: 0 })).toBe("rest");
  });
  it("拖得很矮收回，快速下划也收回", () => {
    expect(settle({ moved: true, state: "rest", ratio: 0.4, v: 0 })).toBe("close");
    expect(settle({ moved: true, state: "rest", ratio: 0.8, v: 1.2 })).toBe("close");
  });
  it("拖到接近顶或快速上划到全屏，其余回到大半屏", () => {
    expect(settle({ moved: true, state: "rest", ratio: 0.95, v: 0 })).toBe("full");
    expect(settle({ moved: true, state: "rest", ratio: 0.8, v: -1 })).toBe("full");
    expect(settle({ moved: true, state: "full", ratio: 0.8, v: 0 })).toBe("rest");
  });
});

/** 驱动 attachSheet 的手势：jsdom 没有 PointerEvent，用普通事件补上用到的字段。 */
describe("底部面板手势收尾", () => {
  const FULL = 800;
  let d: HTMLDialogElement;
  let grab: HTMLButtonElement;
  let close: Mock<() => void>;
  let detach: () => void;
  let height = 640;

  const fire = (target: Element, type: string, y: number, t: number) => {
    const e = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(e, { clientY: y, button: 0, pointerId: 1 });
    // 事件的 timeStamp 是只读访问器：覆盖成自己的值
    Object.defineProperty(e, "timeStamp", { value: t });
    target.dispatchEvent(e);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: !q.includes("reduce"), media: q }));
    d = document.createElement("dialog");
    const head = document.createElement("div");
    head.className = "band-project-dialog-head";
    grab = document.createElement("button");
    head.append(grab);
    d.append(head);
    document.body.append(d);
    height = 640;
    Object.defineProperty(d, "offsetHeight", { get: () => height, configurable: true });
    d.setPointerCapture = () => undefined;
    // fullHeight 的探针量高度：固定成 FULL
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
      height: FULL,
    } as DOMRect);
    close = vi.fn<() => void>();
    detach = attachSheet(d, grab, close);
  });
  afterEach(() => {
    detach();
    d.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("叠在里面的面板的页头按下：外层不进入拖动，只有内层自己的手势处理它", () => {
    const innerDlg = document.createElement("dialog");
    const innerHead = document.createElement("div");
    innerHead.className = "band-project-dialog-head";
    innerDlg.append(innerHead);
    d.append(innerDlg);
    fire(innerHead, "pointerdown", 300, 0);
    expect(d.dataset.dragging).toBeUndefined();
  });
  it("拖到很矮放手：收回，动画后调 close", () => {
    fire(grab, "pointerdown", 100, 0);
    height = 300;
    fire(d, "pointermove", 440, 400);
    fire(d, "pointerup", 440, 800);
    expect(d.dataset.closing).toBe("");
    vi.advanceTimersByTime(200);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("快速下划放手：收回", () => {
    fire(grab, "pointerdown", 100, 0);
    height = 600;
    fire(d, "pointermove", 160, 20);
    fire(d, "pointerup", 160, 40);
    expect(d.dataset.closing).toBe("");
  });

  it("拖动中被取消：回到拖之前的档位，不收回、不调 close", () => {
    fire(grab, "pointerdown", 100, 0);
    height = 300;
    fire(d, "pointermove", 440, 400);
    fire(d, "pointercancel", 440, 500);
    vi.advanceTimersByTime(500);
    expect(d.dataset.sheet).toBe("rest");
    expect(d.dataset.closing).toBeUndefined();
    expect(d.dataset.dragging).toBeUndefined();
    expect(d.style.height).toBe("");
    expect(close).not.toHaveBeenCalled();
  });

  it("按下后零位移就被取消：档位不变（不弹到全屏）", () => {
    fire(grab, "pointerdown", 100, 0);
    fire(d, "pointercancel", 100, 10);
    expect(d.dataset.sheet).toBe("rest");
    expect(d.dataset.dragging).toBeUndefined();
  });

  it("全屏态下轻点被取消：仍是全屏", () => {
    d.dataset.sheet = "full";
    fire(grab, "pointerdown", 100, 0);
    fire(d, "pointercancel", 100, 10);
    expect(d.dataset.sheet).toBe("full");
  });

  it("轻点把手放手：大半屏切到全屏", () => {
    fire(grab, "pointerdown", 100, 0);
    fire(d, "pointerup", 100, 10);
    expect(d.dataset.sheet).toBe("full");
  });

  it("canDismiss 返回 false 时下拉收回不把面板缩成 0px：回到拖之前的档位并交由 close 弹确认", () => {
    detach();
    const guardedClose = vi.fn<() => void>();
    detach = attachSheet(d, grab, guardedClose, ".band-project-dialog-head", () => false);
    fire(grab, "pointerdown", 100, 0);
    height = 300;
    fire(d, "pointermove", 440, 400);
    fire(d, "pointerup", 440, 800);
    expect(d.dataset.closing).toBeUndefined();
    expect(d.dataset.sheet).toBe("rest");
    expect(d.style.height).toBe("");
    expect(guardedClose).toHaveBeenCalledTimes(1);
  });

  it("轻点把手展开后吞掉紧随其后的合成 click，不误触挪到原坐标的链接；下一次新点击与键盘激活照常生效", () => {
    const link = document.createElement("a");
    link.href = "#members";
    const clicked = vi.fn();
    link.addEventListener("click", (e) => {
      e.preventDefault();
      clicked();
    });
    d.append(link);

    fire(grab, "pointerdown", 100, 0);
    fire(d, "pointerup", 100, 10);
    expect(d.dataset.sheet).toBe("full");

    // 模拟浏览器在 prefers-reduced-motion 下紧接着把同一次触摸的 click 派到挪上来的链接
    const synthetic = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 });
    link.dispatchEvent(synthetic);
    expect(synthetic.defaultPrevented).toBe(true);
    expect(clicked).not.toHaveBeenCalled();

    // 下一次真实点击（pointerdown + click）正常放行
    fire(link, "pointerdown", 100, 50);
    link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    expect(clicked).toHaveBeenCalledTimes(1);

    // 键盘 Enter 激活把手（detail === 0）照常切换
    grab.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 }));
    expect(d.dataset.sheet).toBe("rest");
  });
});
