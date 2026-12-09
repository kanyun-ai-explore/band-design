// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { StrictMode, useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { SettingsDialog } from "./kit";

let input: Driver;
beforeEach(() => {
  input = driver();
  // jsdom 不提供 ResizeObserver；此处不测抽屉尺寸。
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  input.dispose();
  vi.unstubAllGlobals();
});

function Host({
  narrow = true,
  afterClose,
}: { narrow?: boolean; afterClose?: (opener: HTMLButtonElement) => void }) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    if (opener.current) afterClose?.(opener.current);
  };
  return (
    <>
      <button type="button">其他操作</button>
      <button ref={opener} type="button" onClick={() => setOpen(true)}>
        打开设置
      </button>
      {open && (
        <SettingsDialog
          narrow={narrow}
          title="确认修改"
          onClose={close}
          actions={
            <button type="button" onClick={close}>
              取消
            </button>
          }
        >
          修改的说明。
        </SettingsDialog>
      )}
    </>
  );
}

async function openDialog(afterClose?: (opener: HTMLButtonElement) => void) {
  const host = (narrow: boolean) => (
    <StrictMode>
      <Host narrow={narrow} afterClose={afterClose} />
    </StrictMode>
  );
  const view = render(host(true));
  const opener = screen.getByRole<HTMLButtonElement>("button", { name: "打开设置" });
  // jsdom 的点击不执行浏览器默认聚焦；真触屏路径用 Chromium 验证。
  act(() => opener.focus());
  await input.click(opener);
  const dialog = screen.getByRole("dialog", { name: "确认修改" });
  await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
  return { opener, dialog, widen: () => view.rerender(host(false)) };
}

describe("SettingsDialog 窄屏焦点", () => {
  it.each(["取消", "Esc", "遮罩"])("用%s关闭后还焦到实际触发按钮", async (action) => {
    const { opener, dialog } = await openDialog();
    if (action === "取消") await input.click(screen.getByRole("button", { name: "取消" }));
    else if (action === "Esc") await input.keys("Escape");
    // jsdom 无布局，driver 把点在 body 上的输入送给真实 SDK 的外部点击处理。
    else await input.click(document.body);
    expect(dialog.isConnected).toBe(false);
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it.each(["disabled", "hidden", "inert"])("触发按钮变为 %s 时不尝试还焦", async (attr) => {
    const { opener, dialog } = await openDialog((button) => button.setAttribute(attr, ""));
    const focus = vi.spyOn(opener, "focus");
    try {
      await input.keys("Escape");
      await new Promise(requestAnimationFrame);
      expect(dialog.isConnected).toBe(false);
      expect(focus).not.toHaveBeenCalled();
    } finally {
      focus.mockRestore();
    }
  });

  it("仍打开、仅切到宽屏时，不把焦点还给背景", async () => {
    const { opener, dialog, widen } = await openDialog();
    const focus = vi.spyOn(opener, "focus");
    try {
      widen();
      await new Promise(requestAnimationFrame);
      expect(dialog.isConnected).toBe(false);
      expect(screen.getByRole("dialog", { name: "确认修改" }).tagName).toBe("DIALOG");
      expect(focus).not.toHaveBeenCalled();
    } finally {
      focus.mockRestore();
    }
  });

  it("关闭时已把焦点交给别的控件，不抢焦点", async () => {
    const { dialog } = await openDialog((button) => {
      // 先等新的页面内容提交，再给另一项操作焦点。
      const next = button.previousElementSibling;
      if (next instanceof HTMLElement) queueMicrotask(() => next.focus());
    });
    await input.keys("Escape");
    await new Promise(requestAnimationFrame);
    expect(dialog.isConnected).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "其他操作" }));
  });
});
