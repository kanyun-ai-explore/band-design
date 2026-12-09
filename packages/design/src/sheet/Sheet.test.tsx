// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Sheet, useSheetQuery } from "./Sheet";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function stubPhone(phone: boolean) {
  vi.stubGlobal(
    "matchMedia",
    (q: string) =>
      ({
        matches: phone && q.includes("860"),
        media: q,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
}

describe("Sheet 底部面板", () => {
  it("bodyClassName 加在正文上；restoreFocus 决定关掉后焦点去哪", () => {
    stubPhone(true);
    const target = document.createElement("button");
    document.body.append(target);
    const restore = vi.fn(() => target);
    const { unmount, container } = render(
      <Sheet title="t" onClose={() => {}} bodyClassName="mine" restoreFocus={restore}>
        内容
      </Sheet>,
    );
    expect(container.ownerDocument.querySelector(".band-sheet-body.mine")).not.toBeNull();
    unmount();
    expect(restore).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(target);
    target.remove();
  });

  it("有标题、把手、关闭按钮；关闭与遮罩点击都走 onClose", () => {
    const onClose = vi.fn();
    render(
      <Sheet title="分享" onClose={onClose} footer={<span>页脚</span>}>
        <p>正文</p>
      </Sheet>,
    );
    expect(screen.getByRole("heading", { name: "分享" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "展开到全屏" })).toBeTruthy();
    expect(screen.getByText("页脚")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "关闭" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    const dlg = document.querySelector("dialog") as HTMLDialogElement;
    fireEvent.pointerDown(dlg);
    fireEvent.click(dlg);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
  it("在页头按下、随后 click 因指针捕获改发给 dialog：不当成点遮罩关掉", () => {
    const onClose = vi.fn();
    render(
      <Sheet title="分享" onClose={onClose}>
        x
      </Sheet>,
    );
    const dlg = document.querySelector("dialog") as HTMLDialogElement;
    fireEvent.pointerDown(screen.getByRole("heading", { name: "分享" }));
    fireEvent.click(dlg);
    expect(onClose).not.toHaveBeenCalled();
  });
  it("Esc（cancel）不直接关，交给调用方的 onClose", () => {
    const onClose = vi.fn();
    render(
      <Sheet title="分享" onClose={onClose}>
        x
      </Sheet>,
    );
    const dlg = document.querySelector("dialog") as HTMLDialogElement;
    const ev = new Event("cancel", { cancelable: true });
    dlg.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
  it("叠在里面的面板按 Esc（cancel）只关自己这一层，外层不动", () => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(
      <Sheet title="分享" onClose={outer}>
        <Sheet title="选人" onClose={inner}>
          x
        </Sheet>
      </Sheet>,
    );
    const dlgs = document.querySelectorAll("dialog");
    expect(dlgs.length).toBe(2);
    // 内层 dialog 在外层 dialog 的 DOM 里
    const innerDlg = dlgs[1] as HTMLDialogElement;
    innerDlg.dispatchEvent(new Event("cancel", { cancelable: true }));
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });
  it("hideClose 不画关闭按钮，actions 画在页头", () => {
    render(
      <Sheet
        title="选人"
        onClose={() => {}}
        hideClose
        actions={<button type="button">完成</button>}
      >
        x
      </Sheet>,
    );
    expect(screen.queryByRole("button", { name: "关闭" })).toBeNull();
    expect(screen.getByRole("button", { name: "完成" })).toBeTruthy();
  });
  it("useSheetQuery：手机宽度为真，宽屏为假", () => {
    function Probe() {
      return <span>{useSheetQuery() ? "phone" : "wide"}</span>;
    }
    stubPhone(true);
    render(<Probe />);
    expect(screen.getByText("phone")).toBeTruthy();
    cleanup();
    stubPhone(false);
    render(<Probe />);
    expect(screen.getByText("wide")).toBeTruthy();
  });

  it("leading、subtitle 与 hideTitle：副标题不混进对话框名称，hideTitle 视觉隐藏标题但保留可访问名称", () => {
    const { rerender } = render(
      <Sheet title="设置" subtitle="只有你看得到这里" onClose={() => {}}>
        列表
      </Sheet>,
    );
    const dlg = document.querySelector("dialog") as HTMLDialogElement;
    const titleId = dlg.getAttribute("aria-labelledby") ?? "";
    expect(document.getElementById(titleId)?.textContent).toBe("设置");
    expect(screen.getByText("只有你看得到这里")).toBeTruthy();

    rerender(
      <Sheet
        title="设置"
        subtitle="只有你看得到这里"
        hideTitle
        leading={<button type="button">返回设置</button>}
        onClose={() => {}}
      >
        分区正文
      </Sheet>,
    );
    expect(document.getElementById(titleId)?.className).toContain("sr-only");
    expect(document.getElementById(titleId)?.textContent).toBe("设置");
    expect(screen.getByRole("button", { name: "返回设置" })).toBeTruthy();
    expect(screen.queryByText("只有你看得到这里")).toBeNull();
  });
});
