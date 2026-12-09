// @vitest-environment jsdom
/**
 * 栏缝的行为：window splitter 的 aria、键盘（← → 16、Shift 64、Home / End、Enter、双击）、拖动（吸默认宽、
 * 拖过头收起、收着往外拖展开）、栏宽记录（localStorage 与根上的 CSS 变量）。jsdom 没有布局，位置只看回调。
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Gutter, type GutterProps, PaneGutter } from "./Gutter";
import {
  PANES,
  bootPaneWidths,
  paneWidth,
  resetPaneWidth,
  resetPaneWidthsForTest,
  setPaneWidth,
} from "./pane-width";

beforeEach(() => {
  window.localStorage.clear();
  resetPaneWidthsForTest();
});
afterEach(cleanup);

function setup(over: Partial<GutterProps> = {}) {
  const onChange = vi.fn();
  const onFold = vi.fn();
  const onExpand = vi.fn();
  const onFolding = vi.fn();
  render(
    <div>
      <Gutter
        label="对话栏宽度"
        value={352}
        min={300}
        max={720}
        def={352}
        fold={240}
        side="end"
        onChange={onChange}
        onFold={onFold}
        onExpand={onExpand}
        onFolding={onFolding}
        {...over}
      />
    </div>,
  );
  return {
    g: screen.getByRole("separator", { name: "对话栏宽度" }),
    onChange,
    onFold,
    onExpand,
    onFolding,
  };
}

const down = (g: Element, x: number) =>
  fireEvent.pointerDown(g, { button: 0, clientX: x, clientY: 10, pointerId: 1 });
const move = (g: Element, x: number) =>
  fireEvent.pointerMove(g, { clientX: x, clientY: 10, pointerId: 1 });
const up = (g: Element) => fireEvent.pointerUp(g, { pointerId: 1 });

describe("Gutter", () => {
  it("是能聚焦的 separator，带值与上下限", () => {
    const { g } = setup();
    expect(g.getAttribute("tabindex")).toBe("0");
    expect(g.getAttribute("aria-orientation")).toBe("vertical");
    expect(g.getAttribute("aria-valuenow")).toBe("352");
    expect(g.getAttribute("aria-valuemin")).toBe("300");
    expect(g.getAttribute("aria-valuemax")).toBe("720");
    expect(g.getAttribute("aria-valuetext")).toBe("352 像素");
  });

  it("键盘：栏在右边时 ← 变宽 16，Shift 64，Home / End 到头", () => {
    const { g, onChange } = setup();
    fireEvent.keyDown(g, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith(368, true);
    fireEvent.keyDown(g, { key: "ArrowRight", shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith(300, true);
    fireEvent.keyDown(g, { key: "Home" });
    expect(onChange).toHaveBeenLastCalledWith(300, true);
    fireEvent.keyDown(g, { key: "End" });
    expect(onChange).toHaveBeenLastCalledWith(720, true);
  });

  it("键盘：栏在左边时方向反过来；到不了的截在上下限", () => {
    const { g, onChange } = setup({ side: "start", value: 310 });
    fireEvent.keyDown(g, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith(300, true);
    fireEvent.keyDown(g, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith(326, true);
  });

  it("Enter 收起，收着时 Enter 与 → / ← 展开", () => {
    const a = setup();
    fireEvent.keyDown(a.g, { key: "Enter" });
    expect(a.onFold).toHaveBeenCalledTimes(1);
    cleanup();
    const b = setup({ collapsed: true });
    expect(b.g.getAttribute("aria-valuetext")).toBe("已收起");
    fireEvent.keyDown(b.g, { key: "Enter" });
    fireEvent.keyDown(b.g, { key: "ArrowLeft" });
    expect(b.onExpand).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(b.g, { key: "ArrowRight" });
    expect(b.onExpand).toHaveBeenCalledTimes(2);
  });

  it("双击回默认", () => {
    const { g, onChange } = setup({ value: 500 });
    fireEvent.doubleClick(g);
    expect(onChange).toHaveBeenLastCalledWith(352, true);
  });

  it("拖动：往左拖变宽，途中不记、松手记；整页进入拖动态", () => {
    const { g, onChange } = setup();
    down(g, 800);
    expect(document.documentElement.classList.contains("band-gutter-dragging")).toBe(true);
    move(g, 700);
    expect(onChange).toHaveBeenLastCalledWith(452, false);
    up(g);
    expect(onChange).toHaveBeenLastCalledWith(452, true);
    expect(document.documentElement.classList.contains("band-gutter-dragging")).toBe(false);
  });

  it("拖动：靠近默认宽吸住，超出上下限截断", () => {
    const { g, onChange } = setup({ value: 400 });
    down(g, 800);
    move(g, 845); // 400 - 45 = 355，离 352 在 6 以内
    expect(onChange).toHaveBeenLastCalledWith(352, false);
    expect(g.hasAttribute("data-tick")).toBe(true);
    move(g, 0);
    expect(onChange).toHaveBeenLastCalledWith(720, false);
    up(g);
  });

  it("拖过头：松手才收起，退回来就取消", () => {
    const { g, onChange, onFold, onFolding } = setup();
    down(g, 800);
    move(g, 920); // 352 - 120 = 232 < 240
    expect(g.hasAttribute("data-fold")).toBe(true);
    expect(onFolding).toHaveBeenLastCalledWith(true);
    move(g, 850);
    expect(g.hasAttribute("data-fold")).toBe(false);
    expect(onFolding).toHaveBeenLastCalledWith(false);
    move(g, 930);
    up(g);
    expect(onFold).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalledWith(expect.any(Number), true);
  });

  it("拖了又拖过头收起：撤回途中预览的宽度，不提交", () => {
    const { g, onChange, onFold } = setup();
    down(g, 800);
    move(g, 850); // 预览 302
    expect(onChange).toHaveBeenLastCalledWith(302, false);
    move(g, 950); // 过头
    up(g);
    expect(onFold).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(352, false);
    expect(onChange).not.toHaveBeenCalledWith(expect.any(Number), true);
  });

  it("容器放不下可调区间（上限 = 下限）：拖动与按键都不改记下的宽度", () => {
    const { g, onChange } = setup({ maxOf: () => 100, value: 500 });
    down(g, 800);
    move(g, 700);
    up(g);
    fireEvent.keyDown(g, { key: "ArrowLeft" });
    fireEvent.keyDown(g, { key: "End" });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("拖到一半组件被卸载：撤回预览宽度并清掉整页拖动态", () => {
    const onChange = vi.fn();
    const onFolding = vi.fn();
    const { unmount } = render(
      <Gutter
        label="g"
        value={352}
        min={300}
        max={720}
        def={352}
        fold={240}
        side="end"
        onChange={onChange}
        onFolding={onFolding}
      />,
    );
    const g = screen.getByRole("separator");
    down(g, 800);
    move(g, 700);
    expect(onChange).toHaveBeenLastCalledWith(452, false);
    unmount();
    expect(onChange).toHaveBeenLastCalledWith(352, false);
    expect(document.documentElement.classList.contains("band-gutter-dragging")).toBe(false);
  });

  it("PaneGutter 拖到一半卸载：宽度回存储里的值，且不留预览态（别的标签页之后提交的值能进来）", () => {
    setPaneWidth("chat", 500);
    const { unmount } = render(<PaneGutter pane="chat" side="end" label="g" />);
    const g = screen.getByRole("separator");
    down(g, 800);
    move(g, 700);
    expect(paneWidth("chat")).toBe(600);
    unmount();
    expect(paneWidth("chat")).toBe(500);
    // 本页此刻在拖别的栏，别的标签页提交 chat=650：不应再被当成预览保留
    document.documentElement.classList.add("band-gutter-dragging");
    window.localStorage.setItem("band.pane-widths", JSON.stringify({ chat: 650 }));
    window.dispatchEvent(new StorageEvent("storage", { key: "band.pane-widths" }));
    document.documentElement.classList.remove("band-gutter-dragging");
    expect(paneWidth("chat")).toBe(650);
  });

  it("记下的宽度大于容器放得下的：显示上限，1px 拖动与 End / 右移都不把它改写成上限", () => {
    setPaneWidth("chat", 720);
    render(<PaneGutter pane="chat" side="end" label="g" maxOf={() => 460} />);
    const g = screen.getByRole("separator");
    expect(g.getAttribute("aria-valuenow")).toBe("460");
    expect(g.getAttribute("aria-valuemax")).toBe("460");
    down(g, 800);
    move(g, 799); // 往右 = 对话栏变窄的反方向：side=end 时 dx<0 变宽，被夹在上限
    up(g);
    fireEvent.keyDown(g, { key: "End" });
    fireEvent.keyDown(g, { key: "ArrowLeft" });
    expect(JSON.parse(window.localStorage.getItem("band.pane-widths") ?? "{}").chat).toBe(720);
    // 真往窄里改才提交
    fireEvent.keyDown(g, { key: "ArrowRight" });
    expect(JSON.parse(window.localStorage.getItem("band.pane-widths") ?? "{}").chat).toBe(444);
  });

  it("收起时记下 720、容器放得下 460：从收起拖到上限松手，不把 720 写成 460，右栏仍展开", () => {
    setPaneWidth("chat", 720);
    let isCollapsed = true;
    const onExpand = vi.fn(() => {
      isCollapsed = false;
    });
    const host = (collapsed: boolean) => (
      <PaneGutter
        pane="chat"
        side="end"
        label="g"
        collapsed={collapsed}
        onExpand={onExpand}
        maxOf={() => 460}
      />
    );
    const { rerender } = render(host(isCollapsed));
    const g = screen.getByRole("separator");
    down(g, 800);
    move(g, 340); // 从收起一路拖到上限
    rerender(host(isCollapsed));
    up(screen.getByRole("separator"));
    expect(onExpand).toHaveBeenCalledTimes(1);
    expect(isCollapsed).toBe(false);
    expect(JSON.parse(window.localStorage.getItem("band.pane-widths") ?? "{}").chat).toBe(720);
  });

  it("容器上限落在默认宽的吸附区间里：往宽里拖 1px 不吸到默认宽、不改写记下的宽度", () => {
    setPaneWidth("chat", 720);
    render(<PaneGutter pane="chat" side="end" label="g" maxOf={() => 350} />);
    const g = screen.getByRole("separator");
    down(g, 800);
    move(g, 799);
    up(g);
    expect(JSON.parse(window.localStorage.getItem("band.pane-widths") ?? "{}").chat).toBe(720);
    expect(paneWidth("chat")).toBe(720);
  });

  it("pointercancel：撤回预览、不写存储，结束预览态；折叠态下也不收起", () => {
    setPaneWidth("chat", 720);
    const onFold = vi.fn();
    render(<PaneGutter pane="chat" side="end" label="g" maxOf={() => 460} onFold={onFold} />);
    const g = screen.getByRole("separator");
    down(g, 800);
    move(g, 900);
    fireEvent.pointerCancel(g, { pointerId: 1 });
    expect(JSON.parse(window.localStorage.getItem("band.pane-widths") ?? "{}").chat).toBe(720);
    expect(paneWidth("chat")).toBe(720);
    expect(onFold).not.toHaveBeenCalled();
    expect(document.documentElement.classList.contains("band-gutter-dragging")).toBe(false);
  });

  it("拖过折叠线后 pointercancel：不收起，折叠预览也结束", () => {
    setPaneWidth("chat", 500);
    const onFold = vi.fn();
    const onFolding = vi.fn();
    render(<PaneGutter pane="chat" side="end" label="g" onFold={onFold} onFolding={onFolding} />);
    const g = screen.getByRole("separator");
    down(g, 800);
    move(g, 1100); // 往窄里拖过 fold（240）
    expect(onFolding).toHaveBeenLastCalledWith(true);
    fireEvent.pointerCancel(g, { pointerId: 1 });
    expect(onFolding).toHaveBeenLastCalledWith(false);
    expect(g.dataset.fold).toBeUndefined();
    expect(onFold).not.toHaveBeenCalled();
    expect(JSON.parse(window.localStorage.getItem("band.pane-widths") ?? "{}").chat).toBe(500);
  });

  it("拖出去又拖回起点松手：不留预览态，别的标签页之后提交的值能进来", () => {
    setPaneWidth("chat", 500);
    render(<PaneGutter pane="chat" side="end" label="g" />);
    const g = screen.getByRole("separator");
    down(g, 800);
    move(g, 700);
    move(g, 800);
    up(g);
    document.documentElement.classList.add("band-gutter-dragging");
    window.localStorage.setItem("band.pane-widths", JSON.stringify({ chat: 560 }));
    window.dispatchEvent(new StorageEvent("storage", { key: "band.pane-widths" }));
    document.documentElement.classList.remove("band-gutter-dragging");
    expect(paneWidth("chat")).toBe(560);
  });

  it("存储里的值越界或不是数字：读进来钳到 [min, max]，不当成有效宽度", () => {
    window.localStorage.setItem(
      "band.pane-widths",
      JSON.stringify({ chat: 9999, side: -5, flow: "300" }),
    );
    resetPaneWidthsForTest();
    expect(paneWidth("chat")).toBe(PANES.chat.max);
    expect(paneWidth("side")).toBe(PANES.side.min);
    expect(paneWidth("flow")).toBe(PANES.flow.def);
    // 只在显示时夹：改别的栏写回存储时，这些值原样留着
    setPaneWidth("side", 300);
    const saved = JSON.parse(window.localStorage.getItem("band.pane-widths") ?? "{}");
    expect(saved.chat).toBe(9999);
    expect(saved.side).toBe(300);
  });

  it("记下 720、容器只放得下 460：碰一下栏缝不改存储，容器放大后回到 720", () => {
    setPaneWidth("chat", 720);
    const { rerender } = render(<PaneGutter pane="chat" side="end" label="g" maxOf={() => 460} />);
    const g = screen.getByRole("separator");
    expect(g.getAttribute("aria-valuenow")).toBe("460");
    down(g, 800);
    move(g, 799);
    up(g);
    fireEvent.keyDown(g, { key: "End" });
    expect(JSON.parse(window.localStorage.getItem("band.pane-widths") ?? "{}").chat).toBe(720);
    rerender(<PaneGutter pane="chat" side="end" label="g" maxOf={() => 900} />);
    expect(screen.getByRole("separator").getAttribute("aria-valuenow")).toBe("720");
    expect(JSON.parse(window.localStorage.getItem("band.pane-widths") ?? "{}").chat).toBe(720);
  });

  it("没动就松手：不写存储", () => {
    const { g, onChange } = setup();
    down(g, 800);
    up(g);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("没有收起的栏：拖到最窄就停在下限", () => {
    const { g, onChange, onFold } = setup({ fold: undefined, onFold: undefined });
    down(g, 800);
    move(g, 1000);
    expect(onChange).toHaveBeenLastCalledWith(300, false);
    up(g);
    expect(onFold).not.toHaveBeenCalled();
  });

  it("收着：往外拖过收起线就展开", () => {
    const { g, onExpand, onChange } = setup({ collapsed: true });
    down(g, 800);
    move(g, 780);
    expect(onExpand).not.toHaveBeenCalled();
    move(g, 500); // 300 >= 240
    expect(onExpand).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(300, false);
    up(g);
  });

  it("按容器收最大宽度", () => {
    const { g } = setup({ maxOf: () => 480 });
    expect(g.getAttribute("aria-valuemax")).toBe("480");
  });
});

describe("栏宽记录", () => {
  it("没记过是默认宽；设了截在上下限并写进 localStorage 与根变量", () => {
    expect(paneWidth("chat")).toBe(PANES.chat.def);
    setPaneWidth("chat", 9999);
    expect(paneWidth("chat")).toBe(PANES.chat.max);
    setPaneWidth("chat", 400);
    expect(JSON.parse(window.localStorage.getItem("band.pane-widths") ?? "{}")).toEqual({
      chat: 400,
    });
    expect(document.documentElement.style.getPropertyValue("--band-w-chat")).toBe("400px");
  });

  it("拖动途中不记，重新读出来的是松手那一次", () => {
    setPaneWidth("flow", 300, false);
    expect(window.localStorage.getItem("band.pane-widths")).toBeNull();
    setPaneWidth("flow", 310, true);
    resetPaneWidthsForTest();
    expect(paneWidth("flow")).toBe(310);
  });

  it("启动把记下的写成根变量；坏数据与存储不可用都回默认", () => {
    window.localStorage.setItem("band.pane-widths", JSON.stringify({ side: 300, chat: "x" }));
    bootPaneWidths();
    expect(document.documentElement.style.getPropertyValue("--band-w-side")).toBe("300px");
    expect(document.documentElement.style.getPropertyValue("--band-w-chat")).toBe("352px");
    resetPaneWidthsForTest();
    window.localStorage.setItem("band.pane-widths", "{坏的");
    expect(paneWidth("side")).toBe(PANES.side.def);
    resetPaneWidthsForTest();
    const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(paneWidth("side")).toBe(PANES.side.def);
    spy.mockRestore();
  });

  it("保存时保留别的标签页已记的栏（不用本页缓存整份覆盖）", () => {
    setPaneWidth("chat", 500);
    // 另一个标签页之后记了侧栏
    window.localStorage.setItem("band.pane-widths", JSON.stringify({ chat: 500, side: 300 }));
    setPaneWidth("flow", 300);
    expect(JSON.parse(window.localStorage.getItem("band.pane-widths") ?? "{}")).toEqual({
      chat: 500,
      side: 300,
      flow: 300,
    });
    window.localStorage.setItem("band.pane-widths", JSON.stringify({ chat: 500, side: 320 }));
    resetPaneWidth("chat");
    expect(JSON.parse(window.localStorage.getItem("band.pane-widths") ?? "{}")).toEqual({
      side: 320,
    });
  });

  it("别的标签页改了：storage 事件把值读进来并写变量", () => {
    setPaneWidth("chat", 400);
    window.localStorage.setItem("band.pane-widths", JSON.stringify({ chat: 480 }));
    window.dispatchEvent(new StorageEvent("storage", { key: "band.pane-widths" }));
    expect(paneWidth("chat")).toBe(480);
    expect(document.documentElement.style.getPropertyValue("--band-w-chat")).toBe("480px");
  });

  it("拖动途中别的标签页写了别的栏：本页预览的这一栏不被退回", () => {
    setPaneWidth("chat", 500);
    setPaneWidth("chat", 600, false);
    document.documentElement.classList.add("band-gutter-dragging");
    window.localStorage.setItem("band.pane-widths", JSON.stringify({ chat: 500, side: 300 }));
    window.dispatchEvent(new StorageEvent("storage", { key: "band.pane-widths" }));
    document.documentElement.classList.remove("band-gutter-dragging");
    expect(paneWidth("chat")).toBe(600);
    expect(paneWidth("side")).toBe(300);
    expect(document.documentElement.style.getPropertyValue("--band-w-chat")).toBe("600px");
  });

  it("重置回默认并清掉记录", () => {
    setPaneWidth("side", 300);
    resetPaneWidth("side");
    expect(paneWidth("side")).toBe(PANES.side.def);
    expect(JSON.parse(window.localStorage.getItem("band.pane-widths") ?? "{}")).toEqual({});
  });
});
