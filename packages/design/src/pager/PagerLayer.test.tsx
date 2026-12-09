// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PagerLayer } from "./PagerLayer";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

let narrowNow = true;
function stubNarrow(narrow: boolean) {
  narrowNow = narrow;
}

function setup(props: Partial<React.ComponentProps<typeof PagerLayer>> = {}) {
  const onGo = vi.fn();
  const onPausedChange = vi.fn();
  const utils = render(
    <PagerLayer
      narrow={narrowNow}
      index={1}
      count={4}
      onGo={onGo}
      paused={false}
      onPausedChange={onPausedChange}
      hint="点按右侧进入下一屏"
      {...props}
    >
      <p>正文</p>
      <a href="/x">链接</a>
    </PagerLayer>,
  );
  const root = utils.container.querySelector(".band-pager") as HTMLElement;
  return { onGo, onPausedChange, root, ...utils };
}

describe("PagerLayer", () => {
  it("宽屏：两个翻页按钮，不画页脚", () => {
    stubNarrow(false);
    const { onGo, root } = setup();
    expect(root.classList.contains("is-narrow")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "下一屏" }));
    expect(onGo).toHaveBeenCalledWith(2);
    expect(root.querySelector(".band-pager-foot")).toBeNull();
  });

  it("窄屏：点按区仍是带名称的按钮，页脚显示位置", () => {
    stubNarrow(true);
    const { onGo, root } = setup();
    fireEvent.click(screen.getByRole("button", { name: "上一屏" }));
    expect(onGo).toHaveBeenCalledWith(0);
    expect(root.querySelector(".band-pager-foot")?.textContent).toContain("2 / 4");
  });

  it("第一屏：左侧点按区不可用但留在原处，显示提示；末屏右侧同理", () => {
    stubNarrow(true);
    const first = setup({ index: 0 });
    const prev = screen.getByRole("button", { name: "上一屏" });
    expect(prev.getAttribute("aria-disabled")).toBe("true");
    expect(prev.hasAttribute("disabled")).toBe(false);
    fireEvent.click(prev);
    expect(first.onGo).not.toHaveBeenCalled();
    expect(first.root.textContent).toContain("点按右侧进入下一屏");
    cleanup();
    const last = setup({ index: 3 });
    expect(screen.getByRole("button", { name: "下一屏" }).getAttribute("aria-disabled")).toBe(
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "下一屏" }));
    expect(last.onGo).not.toHaveBeenCalled();
  });

  it("结束页保护：右侧区不可用，左侧保留", () => {
    stubNarrow(true);
    const { root, onGo } = setup({ index: 2, endGuard: true });
    const next = screen.getByRole("button", { name: "下一屏" });
    expect(next.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(next);
    expect(onGo).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "上一屏" }).getAttribute("aria-disabled")).toBe(
      "false",
    );
    expect(root.classList.contains("is-end")).toBe(true);
  });

  it("左右滑动翻页，并吞掉随后的点击", () => {
    stubNarrow(true);
    vi.useFakeTimers();
    const { onGo, root } = setup();
    const next = screen.getByRole("button", { name: "下一屏" });
    fireEvent.pointerDown(next, { clientX: 300, clientY: 400, pointerType: "touch" });
    fireEvent.pointerUp(next, { clientX: 200, clientY: 410, pointerType: "touch" });
    expect(onGo).toHaveBeenLastCalledWith(2);
    fireEvent.click(next);
    expect(onGo).toHaveBeenCalledTimes(1);
    act(() => {
      vi.runAllTimers();
    });
    fireEvent.pointerDown(root, { clientX: 100, clientY: 400, pointerType: "touch" });
    fireEvent.pointerUp(root, { clientX: 200, clientY: 400, pointerType: "touch" });
    expect(onGo).toHaveBeenLastCalledWith(0);
  });

  it("按住暂停、松开继续，且这次按住不算点按", () => {
    stubNarrow(true);
    vi.useFakeTimers();
    const { onGo, onPausedChange, root } = setup();
    const next = screen.getByRole("button", { name: "下一屏" });
    fireEvent.pointerDown(next, { clientX: 200, clientY: 400, pointerType: "touch" });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onPausedChange).toHaveBeenLastCalledWith(true);
    expect(root.classList.contains("is-holding")).toBe(true);
    fireEvent.pointerUp(next, { clientX: 200, clientY: 400, pointerType: "touch" });
    expect(onPausedChange).toHaveBeenLastCalledWith(false);
    fireEvent.click(next);
    expect(onGo).not.toHaveBeenCalled();
  });

  it("本来就暂停着时，松开不替用户继续", () => {
    stubNarrow(true);
    vi.useFakeTimers();
    const { onPausedChange, root } = setup({ paused: true });
    fireEvent.pointerDown(root, { clientX: 200, clientY: 400, pointerType: "touch" });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    fireEvent.pointerUp(root, { clientX: 200, clientY: 400, pointerType: "touch" });
    expect(onPausedChange).not.toHaveBeenCalled();
  });

  it("按住后在翻页层之外松手，也会结束暂停与压暗", () => {
    stubNarrow(true);
    vi.useFakeTimers();
    const { onPausedChange, root } = setup();
    fireEvent.pointerDown(root, { clientX: 200, clientY: 400, pointerType: "mouse", button: 0 });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(root.classList.contains("is-holding")).toBe(true);
    fireEvent.pointerUp(window);
    expect(onPausedChange).toHaveBeenLastCalledWith(false);
    expect(root.classList.contains("is-holding")).toBe(false);
  });

  it("窗口失焦与换屏都会结束按住", () => {
    stubNarrow(true);
    vi.useFakeTimers();
    const { onPausedChange, root, rerender } = setup();
    fireEvent.pointerDown(root, { clientX: 200, clientY: 400, pointerType: "touch" });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    fireEvent.blur(window);
    expect(onPausedChange).toHaveBeenLastCalledWith(false);
    onPausedChange.mockClear();
    fireEvent.pointerDown(root, { clientX: 200, clientY: 400, pointerType: "touch" });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    rerender(
      <PagerLayer
        narrow
        index={2}
        count={4}
        onGo={() => {}}
        paused={false}
        onPausedChange={onPausedChange}
      />,
    );
    expect(onPausedChange).toHaveBeenLastCalledWith(false);
  });

  it("窄屏拦长按菜单，链接上不拦", () => {
    stubNarrow(true);
    const { root } = setup();
    const link = screen.getByRole("link", { name: "链接" });
    expect(fireEvent.contextMenu(screen.getByText("正文"))).toBe(false);
    expect(fireEvent.contextMenu(link)).toBe(true);
    expect(fireEvent.contextMenu(root)).toBe(false);
  });

  it("宽屏不拦右键菜单", () => {
    stubNarrow(false);
    setup();
    expect(fireEvent.contextMenu(screen.getByText("正文"))).toBe(true);
  });
});
