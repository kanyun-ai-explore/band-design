// @vitest-environment jsdom
/**
 * Toast 的容器（样张 §5）：宿主画一层，插件只入队；错误带「重试」、没有动作时补「关闭」；
 * 键盘 Tab 到动作、Esc 收起那一条。
 */
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastHost } from "./ToastHost";
import { dismissAllToasts, dismissToast, toast } from "./store";

beforeEach(() => dismissAllToasts());
afterEach(() => {
  cleanup();
  dismissAllToasts();
});

/** 在 act 里弹一条：store 不是 React 状态，变更要让 React 收得到。 */
function pop(opts: Parameters<typeof toast>[0]): string {
  let id = "";
  act(() => {
    id = toast(opts);
  });
  return id;
}

describe("ToastHost", () => {
  it("成功、失败的小圆标是 band-icons 的实心圆标（svg），不是字符 ✓ / !", () => {
    render(<ToastHost />);
    pop({ kind: "ok", text: "已保存" });
    pop({ kind: "bad", text: "保存失败" });
    for (const kind of ["ok", "bad"]) {
      const icon = document.querySelector(`.band-plugin-react-toast-icon.${kind}`);
      expect(icon?.querySelector("svg"), kind).toBeTruthy();
      expect(icon?.textContent, kind).toBe("");
    }
  });

  it("一页只有一层容器，内容在 aria-live 里", () => {
    render(<ToastHost />);
    pop({ text: "已保存", detail: "改动没有交付" });
    const stack = screen.getByLabelText("通知");
    expect(stack.getAttribute("aria-live")).toBe("polite");
    expect(stack.querySelectorAll(".band-plugin-react-toast-stack").length).toBe(0);
    expect(screen.getByText("已保存")).toBeTruthy();
    expect(screen.getByText("改动没有交付")).toBeTruthy();
  });

  it("错误是 alert，带「重试」；点了调动作并收起那一条", () => {
    const retry = vi.fn();
    render(<ToastHost />);
    pop({
      kind: "bad",
      text: "导出失败",
      detail: "目标目录不可写",
      action: { label: "重试", onClick: retry },
    });
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("导出失败");
    // 同一条里改文字（进行中变成勾）也要播：只播 additions 会漏掉 text 变更
    expect(alert.parentElement?.getAttribute("aria-relevant")).toBe("additions text");
    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("导出失败")).toBeNull();
  });

  it("没有动作的错误补一个「关闭」，不会永远赖着", () => {
    render(<ToastHost />);
    pop({ kind: "bad", text: "复制失败" });
    fireEvent.click(screen.getByRole("button", { name: "关闭" }));
    expect(screen.queryByText("复制失败")).toBeNull();
  });

  it("动作里用同一个 id 弹「重试中…」，不会被顺手收掉", () => {
    render(<ToastHost />);
    act(() => {
      toast({
        id: "export",
        kind: "bad",
        text: "导出失败",
        action: {
          label: "重试",
          onClick: () => {
            toast({ id: "export", kind: "busy", text: "重试中…" });
          },
        },
      });
    });
    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    expect(screen.queryByText("导出失败")).toBeNull();
    expect(screen.getByText("重试中…")).toBeTruthy();
  });

  it("Tab 到动作按钮；Esc 收起那一条", () => {
    render(<ToastHost />);
    pop({ kind: "bad", text: "第一件失败", action: { label: "重试", onClick: () => {} } });
    pop({ kind: "bad", text: "第二件失败", action: { label: "重试", onClick: () => {} } });
    const [first] = screen.getAllByRole("button", { name: "重试" });
    expect(first).toBeTruthy();
    fireEvent.keyDown(first as HTMLElement, { key: "Escape" });
    expect(screen.queryByText("第一件失败")).toBeNull();
    expect(screen.getByText("第二件失败")).toBeTruthy();
  });

  it("success 收起后容器还在（同一层，不闪）", () => {
    render(<ToastHost />);
    const stack = screen.getByLabelText("通知");
    act(() => {
      const id = toast({ text: "已复制" });
      dismissToast(id);
    });
    expect(screen.getByLabelText("通知")).toBe(stack);
    expect(stack.querySelectorAll(".band-plugin-react-toast").length).toBe(0);
  });

  it("焦点在 toast 动作上按 Esc：收起那条，模态不跟着关", () => {
    const layer = document.createElement("dialog");
    layer.setAttribute("data-band-layer", "dialog");
    layer.setAttribute("open", "");
    // 内核浮层的 Esc 只看 defaultPrevented：没被拦住就关模态
    let modalClosed = 0;
    const kernelEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      modalClosed += 1;
    };
    try {
      window.addEventListener("keydown", kernelEsc);
      document.body.append(layer);
      render(<ToastHost />);
      pop({ kind: "bad", text: "导出失败", action: { label: "重试", onClick: () => {} } });
      const retry = screen.getByRole("button", { name: "重试" });
      retry.focus();
      // fireEvent 会把事件沿焦点元素冒泡到 window，与真浏览器一致
      fireEvent.keyDown(retry, { key: "Escape" });
      expect(screen.queryByText("导出失败")).toBeNull();
      expect(modalClosed).toBe(0);
    } finally {
      window.removeEventListener("keydown", kernelEsc);
      layer.remove();
    }
  });

  it("Esc 收起那一条时连默认动作也拦掉（不只是挡住冒泡）", () => {
    render(<ToastHost />);
    pop({ kind: "bad", text: "导出失败", action: { label: "重试", onClick: () => {} } });
    const retry = screen.getByRole("button", { name: "重试" });
    // 浏览器自己的 Esc 默认动作（比如 <dialog> 的 cancel）看的是 defaultPrevented，stopPropagation
    // 只挡住再往上冒泡、挡不住它；这条派发一个 cancelable 的 keydown 钉住 preventDefault 本身。
    const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    fireEvent(retry, esc);
    expect(esc.defaultPrevented).toBe(true);
    expect(screen.queryByText("导出失败")).toBeNull();
  });

  it("容器只播报变化的那一条（aria-atomic=false），超长 detail 断行", () => {
    render(<ToastHost />);
    pop({ text: "已保存" });
    pop({ text: "已复制", detail: `https://example.test/${"a".repeat(200)}` });
    const stack = screen.getByLabelText("通知");
    // role=status 默认 atomic=true，会把整摞重念；这里显式关掉
    expect(stack.getAttribute("aria-atomic")).toBe("false");
    expect(screen.getByText(/a{200}/)).toBeTruthy();
  });

  it("容器换位置时重挂，已经进过场的那条不重放动画", async () => {
    render(<ToastHost />);
    pop({ kind: "bad", text: "保存失败", action: { label: "重试", onClick: () => {} } });
    const first = document.querySelector(".band-plugin-react-toast") as HTMLElement;
    expect(first.className).not.toContain("band-plugin-react-toast-again");

    const layer = document.createElement("dialog");
    layer.setAttribute("data-band-layer", "dialog");
    layer.setAttribute("open", "");
    document.body.append(layer);
    await waitFor(() => {
      expect(layer.querySelector(".band-plugin-react-toast")).toBeTruthy();
    });
    const moved = layer.querySelector(".band-plugin-react-toast") as HTMLElement;
    expect(moved).not.toBe(first);
    expect(moved.className).toContain("band-plugin-react-toast-again");
    layer.remove();
  });

  it("第一条 toast 之前开的模态也按打开先后算（toggle 记的次序）", async () => {
    // 两个模态都在第一条 toast 之前打开：文档靠前的那个后开。
    // 浏览器里 showModal() 会发 toggle，jsdom 不会，这里照浏览器的行为补一个。
    const open = (el: HTMLDialogElement) => {
      el.setAttribute("open", "");
      el.dispatchEvent(new Event("toggle"));
    };
    const inRoot = document.createElement("dialog");
    inRoot.setAttribute("data-band-layer", "dialog");
    document.body.prepend(inRoot);
    const atBodyEnd = document.createElement("dialog");
    atBodyEnd.setAttribute("data-band-layer", "dialog");
    document.body.append(atBodyEnd);
    open(atBodyEnd);
    open(inRoot);

    render(<ToastHost />);
    pop({ kind: "bad", text: "保存失败", action: { label: "重试", onClick: () => {} } });
    await waitFor(() =>
      expect(inRoot.querySelector(".band-plugin-react-toast-stack")).toBeTruthy(),
    );
    expect(atBodyEnd.querySelector(".band-plugin-react-toast-stack")).toBeNull();
    inRoot.remove();
    atBodyEnd.remove();
  });

  it("模态按打开先后取最上层，不按文档顺序", async () => {
    const late = document.createElement("dialog");
    late.setAttribute("data-band-layer", "dialog");
    document.body.append(late);
    render(<ToastHost />);
    pop({ kind: "bad", text: "保存失败", action: { label: "重试", onClick: () => {} } });
    late.setAttribute("open", "");
    await waitFor(() => expect(late.querySelector(".band-plugin-react-toast-stack")).toBeTruthy());

    // 文档靠前的 dialog 后开（内核浮层 append 在 body 末尾、插件弹窗在 #root 里，就是这种次序）：
    // 顶层栈按 showModal 的调用顺序，后来开的那个在上面，toast 要跟过去
    const early = document.createElement("dialog");
    early.setAttribute("data-band-layer", "dialog");
    document.body.prepend(early);
    early.setAttribute("open", "");
    await waitFor(() => expect(early.querySelector(".band-plugin-react-toast-stack")).toBeTruthy());
    expect(late.querySelector(".band-plugin-react-toast-stack")).toBeNull();
    early.remove();
    late.remove();
  });

  it("模态后开也搬进去；非模态的 <dialog open> 不算；关掉回文档根", async () => {
    render(<ToastHost />);
    pop({ kind: "bad", text: "保存失败", action: { label: "重试", onClick: () => {} } });
    const host = document.querySelector(".band-plugin-react-toast-stack") as HTMLElement;
    expect(host).toBeTruthy();

    // 模态后开：订阅（MutationObserver 看 open 属性）把它搬进最上层模态
    const layer = document.createElement("dialog");
    layer.setAttribute("data-band-layer", "dialog");
    layer.setAttribute("open", "");
    document.body.append(layer);
    // 非模态的 <dialog open>（意见弹层那种）不算模态
    const popover = document.createElement("dialog");
    popover.setAttribute("open", "");
    document.body.append(popover);
    await waitFor(() => {
      expect(layer.querySelector(".band-plugin-react-toast-stack")).toBeTruthy();
    });
    expect(popover.querySelector(".band-plugin-react-toast-stack")).toBeNull();

    layer.remove();
    await waitFor(() => {
      const stack = document.querySelector(".band-plugin-react-toast-stack");
      expect(stack).toBeTruthy();
      expect(stack?.closest("dialog")).toBeNull();
    });
    popover.remove();
  });
});

describe("ToastHost 的页面隐藏与 F6", () => {
  function setVisibility(state: "hidden" | "visible") {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
    document.dispatchEvent(new Event("visibilitychange"));
  }
  afterEach(() => {
    act(() => setVisibility("visible"));
    // biome-ignore lint/performance/noDelete: 还原 jsdom 自带的 getter
    delete (document as { visibilityState?: unknown }).visibilityState;
  });

  it("页面隐藏时成功回执不收，回来接着走", () => {
    vi.useFakeTimers();
    try {
      render(<ToastHost />);
      pop({ text: "已复制" });
      vi.advanceTimersByTime(1000);
      act(() => setVisibility("hidden"));
      act(() => {
        vi.advanceTimersByTime(60_000);
      });
      expect(screen.getByText("已复制")).toBeTruthy();
      act(() => setVisibility("visible"));
      act(() => {
        vi.advanceTimersByTime(2999);
      });
      expect(screen.getByText("已复制")).toBeTruthy();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.queryByText("已复制")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("F6：焦点从页面别处跳到最新一条，再按一次回到原处", () => {
    render(
      <>
        <button type="button">页面上的按钮</button>
        <ToastHost />
      </>,
    );
    pop({ kind: "bad", text: "第一条" });
    pop({ kind: "bad", text: "第二条" });
    const origin = screen.getByRole("button", { name: "页面上的按钮" });
    act(() => origin.focus());
    fireEvent.keyDown(origin, { key: "F6" });
    const rows = screen.getAllByRole("alert");
    expect(document.activeElement).toBe(rows[rows.length - 1]);
    expect(document.activeElement?.textContent).toContain("第二条");
    fireEvent.keyDown(document.activeElement as Element, { key: "F6" });
    expect(document.activeElement).toBe(origin);
  });

  it("退场有时长时：收掉中间那条，它留在原位淡出，F6 仍到最新一条", () => {
    vi.useFakeTimers();
    document.documentElement.style.setProperty("--sixteenth", "125ms");
    try {
      render(
        <>
          <button type="button">页面上的按钮</button>
          <ToastHost />
        </>,
      );
      const ids = ["A", "B", "C"].map((text) => pop({ kind: "bad", text }));
      act(() => dismissToast(ids[1] as string));
      const stack = document.querySelector(".band-plugin-react-toast-stack") as HTMLElement;
      const order = () =>
        [...stack.children].map(
          (row) =>
            `${row.textContent?.match(/[ABC]/)?.[0]}${row.classList.contains("is-leaving") ? "*" : ""}`,
        );
      expect(order()).toEqual(["A", "B*", "C"]);
      const origin = screen.getByRole("button", { name: "页面上的按钮" });
      act(() => origin.focus());
      fireEvent.keyDown(origin, { key: "F6" });
      expect(document.activeElement?.textContent).toContain("C");
      act(() => {
        vi.advanceTimersByTime(125);
      });
      expect(order()).toEqual(["A", "C"]);
    } finally {
      document.documentElement.style.removeProperty("--sixteenth");
      vi.useRealTimers();
    }
  });

  it("退场途中同一个 id 又弹出来：只留在场的那条，走完不多出旧的", () => {
    vi.useFakeTimers();
    document.documentElement.style.setProperty("--sixteenth", "125ms");
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      render(<ToastHost />);
      const ids = ["A", "B", "C"].map((text) => pop({ kind: "bad", text }));
      act(() => dismissToast(ids[1] as string));
      pop({ kind: "bad", text: "B2", id: ids[1] });
      const stack = document.querySelector(".band-plugin-react-toast-stack") as HTMLElement;
      const texts = () => [...stack.children].map((row) => row.textContent?.match(/B2|[ABC]/)?.[0]);
      act(() => {
        vi.advanceTimersByTime(126);
      });
      expect(texts()).toEqual(["A", "C", "B2"]);
      expect(errors.mock.calls.some((c) => String(c[0]).includes("same key"))).toBe(false);
    } finally {
      errors.mockRestore();
      document.documentElement.style.removeProperty("--sixteenth");
      vi.useRealTimers();
    }
  });

  it("F6：焦点已在摞里但不是经 F6 进来的（Tab 走到「重试」上），不丢到页面上", () => {
    render(<ToastHost />);
    pop({ kind: "bad", text: "失败", action: { label: "重试", onClick: () => {} } });
    const retry = screen.getByRole("button", { name: "重试" });
    // 动作按钮在 Tab 顺序里（不是 tabindex=-1）
    expect(retry.tabIndex).toBe(0);
    act(() => retry.focus());
    fireEvent.keyDown(retry, { key: "F6" });
    expect(document.activeElement).toBe(retry);
  });

  it("F6：回执收干净后原处作废，下一批里 Tab 走到「重试」上再按 F6 不会跳回旧原处", () => {
    render(
      <>
        <button type="button">页面上的按钮</button>
        <ToastHost />
      </>,
    );
    pop({ kind: "bad", text: "第一批" });
    const origin = screen.getByRole("button", { name: "页面上的按钮" });
    act(() => origin.focus());
    fireEvent.keyDown(origin, { key: "F6" });
    expect(document.activeElement?.textContent).toContain("第一批");
    // 没按第二次 F6 回去，回执先被收掉了
    act(() => dismissAllToasts());
    pop({ kind: "bad", text: "第二批", action: { label: "重试", onClick: () => {} } });
    const retry = screen.getByRole("button", { name: "重试" });
    act(() => retry.focus());
    fireEvent.keyDown(retry, { key: "F6" });
    expect(document.activeElement).toBe(retry);
  });

  it("F6：没有回执时不拦；带修饰键的 F6 留给浏览器", () => {
    render(<ToastHost />);
    const none = new KeyboardEvent("keydown", { key: "F6", bubbles: true, cancelable: true });
    document.dispatchEvent(none);
    expect(none.defaultPrevented).toBe(false);
    pop({ kind: "bad", text: "失败" });
    const shifted = new KeyboardEvent("keydown", {
      key: "F6",
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(shifted);
    expect(shifted.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });

  it("F6：输入法组字中的 F6 归输入法，不跳", () => {
    render(<ToastHost />);
    pop({ kind: "bad", text: "失败" });
    fireEvent.keyDown(document.body, { key: "F6", keyCode: 229, isComposing: true });
    expect(document.activeElement).toBe(document.body);
  });

  it("F6 到的那条会暂停计时；焦点离开后再留 2 秒", () => {
    vi.useFakeTimers();
    try {
      render(
        <>
          <button type="button">页面上的按钮</button>
          <ToastHost />
        </>,
      );
      pop({ text: "已复制" });
      const origin = screen.getByRole("button", { name: "页面上的按钮" });
      act(() => origin.focus());
      fireEvent.keyDown(origin, { key: "F6" });
      act(() => {
        vi.advanceTimersByTime(60_000);
      });
      expect(screen.getByText("已复制")).toBeTruthy();
      fireEvent.keyDown(document.activeElement as Element, { key: "F6" });
      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(screen.queryByText("已复制")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
