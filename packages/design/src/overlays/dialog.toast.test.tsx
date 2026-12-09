// @vitest-environment jsdom
/**
 * Dialog / ConfirmDialog 开着时，toast 要画在它们之上（Toast 容器挂进最上层的模态里，见 `toast/ToastHost.tsx`）。
 *
 * ui-sdk 的弹窗不是 `<dialog>` + `showModal()`，而是 `<div role="dialog" popover="manual">` + `showPopover()`：
 * `:modal` 对它不成立，ToastHost 原来的选择器认不出它，toast 会留在文档根、被弹窗的 ::backdrop 压住且点不到。
 * 我们给内容打 `data-band-modal`，ToastHost 按它认。这里验的是「认得出、搬得对、次序对、Esc 不串」；
 * 「真的在浏览器顶层之上、点得到」jsdom 看不出，见回报里的真浏览器核对。
 *
 * jsdom 没有 `showPopover`：补一个会照浏览器发 `toggle`（`newState`）的，ui-sdk 才会设 `popover` 属性、
 * 走顶层分支，ToastHost 记次序用的 `toggle` 也才有得收。补法只在这个文件里。
 */
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastHost } from "../toast/ToastHost";
import { dismissAllToasts, toast } from "../toast/store";
import { ConfirmDialog, Dialog } from "./Dialog";
import { type Driver, driver } from "./test-driver";

const proto = HTMLElement.prototype as HTMLElement & {
  showPopover?: () => void;
  hidePopover?: () => void;
};
const saved = { show: proto.showPopover, hide: proto.hidePopover };

function toggle(el: Element, newState: "open" | "closed") {
  const e = new Event("toggle");
  Object.defineProperty(e, "newState", { value: newState });
  el.dispatchEvent(e);
}

let d: Driver;
beforeEach(() => {
  proto.showPopover = function (this: HTMLElement) {
    queueMicrotask(() => toggle(this, "open"));
  };
  proto.hidePopover = function (this: HTMLElement) {
    queueMicrotask(() => toggle(this, "closed"));
  };
  d = driver();
  dismissAllToasts();
});
afterEach(() => {
  cleanup();
  d.dispose();
  dismissAllToasts();
  proto.showPopover = saved.show;
  proto.hidePopover = saved.hide;
});

const wait = (ms = 30) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
/** 我们的弹窗（`data-band-modal`）；原生模态也是 role=dialog，按角色查会撞。 */
const band = () => document.querySelector("[data-band-modal]") as HTMLElement;
const stack = () => document.querySelector(".band-plugin-react-toast-stack") as HTMLElement | null;
const pop = (text: string, extra: Partial<Parameters<typeof toast>[0]> = {}) =>
  act(() => {
    toast({ text, ...extra });
  });

function Shell({
  confirm = false,
  initialOpen = true,
}: { confirm?: boolean; initialOpen?: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  return (
    <>
      <ToastHost />
      <button type="button" id="opener" onClick={() => setOpen(true)}>
        打开
      </button>
      {confirm ? (
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          title="确认删除"
          consequence="删掉后找不回来"
          confirmLabel="删除"
          onConfirm={() => {}}
        />
      ) : (
        <Dialog open={open} onOpenChange={setOpen} title="设置">
          <input aria-label="名字" />
        </Dialog>
      )}
    </>
  );
}

describe("Dialog 开着时的 Toast", () => {
  it("Dialog 开着弹 toast：容器挂进弹窗里（能点、不被遮罩压住）", async () => {
    render(<Shell />);
    await wait();
    pop("已保存");
    await waitFor(() => expect(band().contains(stack())).toBe(true));
    // 弹窗里的东西不是 inert：toast 的按钮点得到
    const inert = (el: Element | null) => {
      for (let n = el; n; n = n.parentElement) if ((n as HTMLElement).inert === true) return true;
      return false;
    };
    expect(inert(stack())).toBe(false);
  });

  it("ConfirmDialog 开着同样：容器挂进警示对话框里", async () => {
    render(<Shell confirm />);
    await wait();
    pop("已保存");
    await waitFor(() => expect(band().contains(stack())).toBe(true));
  });

  it("toast 先在、Dialog 后开：容器搬进去，已经进过场的那条不重放动画；关了回文档根", async () => {
    render(<Shell initialOpen={false} />);
    await wait();
    pop("导出失败", { kind: "bad", action: { label: "重试", onClick: () => {} } });
    const first = document.querySelector(".band-plugin-react-toast") as HTMLElement;
    expect(first.className).not.toContain("toast-again");
    expect(stack()?.closest('[role="dialog"]')).toBeNull();

    await d.click(document.getElementById("opener") as HTMLElement);
    await waitFor(() => expect(band().contains(stack())).toBe(true));
    const moved = document.querySelector(".band-plugin-react-toast") as HTMLElement;
    expect(moved.className).toContain("band-plugin-react-toast-again");

    // 关弹窗（Esc）：回文档根
    await d.keys("Escape");
    await wait(50);
    await waitFor(() => {
      expect(stack()).toBeTruthy();
      expect(stack()?.closest('[role="dialog"]')).toBeNull();
    });
  });

  it("toast 上按 Esc：只收那一条，弹窗不跟着关", async () => {
    render(<Shell />);
    await wait();
    pop("导出失败", { kind: "bad", action: { label: "重试", onClick: () => {} } });
    await waitFor(() => expect(band().contains(stack())).toBe(true));
    const retry = screen.getByRole("button", { name: "重试" });
    act(() => retry.focus());
    await d.keys("Escape");
    await wait();
    expect(screen.queryByText("导出失败")).toBeNull();
    expect(band()).toBeTruthy();
  });

  it("toast 里的动作在弹窗开着时点得动", async () => {
    const retry = vi.fn();
    render(<Shell />);
    await wait();
    pop("导出失败", { kind: "bad", action: { label: "重试", onClick: retry } });
    await waitFor(() => expect(band().contains(stack())).toBe(true));
    await d.click(screen.getByRole("button", { name: "重试" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});

/**
 * 这一组在 jsdom 里只守「关掉的那个不是 toast 的落点」：jsdom 里 ui-sdk 关掉后直接卸载内容，「节点还在、标记却该摘掉」
 * 那一刀（标记不随 open）在这里抓不住；它由 `dialog.marker.test.tsx` 守（用「关着也画内容」的替身复现节点还在），
 * 真实浏览器中 Esc 后 marked=0，且标记不随 open 时 marked=1。
 */
describe("关掉的弹窗不再算开着", () => {
  it("open 变 false 后内容即使还在文档里（退场动画），也摘掉 data-band-modal，toast 不往里搬", async () => {
    function Two() {
      const [a, setA] = useState(true);
      const [b, setB] = useState(false);
      return (
        <>
          <ToastHost />
          <button
            type="button"
            onClick={() => {
              setA(false);
              setB(true);
            }}
          >
            换一个
          </button>
          <Dialog open={a} onOpenChange={setA} title="甲">
            <input aria-label="甲的字段" />
          </Dialog>
          <Dialog open={b} onOpenChange={setB} title="乙">
            <input aria-label="乙的字段" />
          </Dialog>
        </>
      );
    }
    render(<Two />);
    await wait();
    act(() => {
      (screen.getByRole("button", { name: "换一个" }) as HTMLButtonElement).click();
    });
    await wait();
    // 仍挂着 data-band-modal 的只能是开着的那一个（乙）
    const marked = [...document.querySelectorAll("[data-band-modal]")];
    expect(marked.length).toBe(1);
    expect(marked[0]?.textContent).toContain("乙");
    await pop("已保存");
    await wait();
    expect(stack()?.closest("[data-band-modal]")?.textContent).toContain("乙");
  });
});

describe("Dialog 与原生模态叠放时 toast 跟最上面那个", () => {
  /** 内核浮层 / 各插件弹窗那种原生模态：`<dialog data-band-layer>` + showModal；jsdom 没有 showModal，开 `open` 并补 toggle。 */
  function openNative() {
    const el = document.createElement("dialog");
    el.setAttribute("data-band-layer", "plugin");
    document.body.append(el);
    el.setAttribute("open", "");
    toggle(el, "open");
    return el;
  }

  it("Band Dialog 先开、原生模态后开、之后才来第一条 toast：落进原生那个（后开的在上）", async () => {
    render(<Shell />);
    await wait();
    const native = openNative();
    await wait();
    pop("已保存");
    await waitFor(() => expect(native.contains(stack())).toBe(true));
    expect(band().contains(stack())).toBe(false);
    native.remove();
  });

  it("原生模态先开、Band Dialog 后开：落进 Band Dialog", async () => {
    const native = openNative();
    render(<Shell initialOpen={false} />);
    await wait();
    await d.click(document.getElementById("opener") as HTMLElement);
    await wait();
    pop("已保存");
    await waitFor(() => expect(band().contains(stack())).toBe(true));
    expect(native.contains(stack())).toBe(false);
    native.remove();
  });

  it("toast 在、Band Dialog 开着，再压上一个原生模态：toast 跟过去；原生关了再回来", async () => {
    render(<Shell />);
    await wait();
    pop("已保存");
    await waitFor(() => expect(band().contains(stack())).toBe(true));
    const native = openNative();
    await waitFor(() => expect(native.contains(stack())).toBe(true));
    native.remove();
    await waitFor(() => expect(band().contains(stack())).toBe(true));
  });
});
