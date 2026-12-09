// @vitest-environment jsdom
/**
 * `data-band-modal` 跟着 `open` 挂、摘（ToastHost 认它找最上层的弹窗）。
 *
 * 真浏览器里 ui-sdk 关掉弹窗后内容节点不卸载，jsdom 里却直接卸载，
 * 所以 `dialog.toast.test.tsx` 抓不住「标记不随 open」这一刀。这里把 ui-sdk 的 dialog / alert-dialog 换成
 * 「关着也照样把内容画出来」的替身，复现「节点还在」这个前提，只断言我们自己的那一层：开着才有标记。
 */
import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

type P = { children?: ReactNode; render?: unknown; [k: string]: unknown };
const passthrough = ({ children, render: _r, ...rest }: P) => <div {...rest}>{children}</div>;
const root = ({ children }: P) => <>{children}</>;

vi.mock("@ui-sdk/react/dialog", () => ({
  Dialog: root,
  DialogContent: passthrough,
  DialogTitle: passthrough,
  DialogDescription: passthrough,
  DialogClose: ({ children, ...rest }: P) => (
    <button type="button" {...(rest as Record<string, unknown>)}>
      {children}
    </button>
  ),
}));
vi.mock("@ui-sdk/react/alert-dialog", () => ({
  AlertDialog: root,
  AlertDialogContent: passthrough,
  AlertDialogTitle: passthrough,
  AlertDialogDescription: passthrough,
  AlertDialogClose: ({ children, ...rest }: P) => (
    <button type="button" {...(rest as Record<string, unknown>)}>
      {children}
    </button>
  ),
}));

const { ConfirmDialog, Dialog } = await import("./Dialog");

afterEach(cleanup);

describe("data-band-modal 只在开着时挂（关掉后节点还在时也不算开着）", () => {
  it("Dialog：open=false 时内容还在，但没有标记；open=true 时有", () => {
    const r = render(<Dialog open={false} onOpenChange={() => {}} title="甲" />);
    expect(r.container.querySelector(".band-plugin-react-dialog")).not.toBeNull();
    expect(r.container.querySelector("[data-band-modal]")).toBeNull();
    r.rerender(<Dialog open onOpenChange={() => {}} title="甲" />);
    expect(r.container.querySelector("[data-band-modal]")).not.toBeNull();
  });

  it("ConfirmDialog：同上", () => {
    const props = {
      onOpenChange: () => {},
      title: "删除",
      consequence: "找不回",
      confirmLabel: "删除",
      onConfirm: () => {},
    };
    const r = render(<ConfirmDialog open={false} {...props} />);
    expect(r.container.querySelector(".band-plugin-react-dialog")).not.toBeNull();
    expect(r.container.querySelector("[data-band-modal]")).toBeNull();
    r.rerender(<ConfirmDialog open {...props} />);
    expect(r.container.querySelector("[data-band-modal]")).not.toBeNull();
  });
});
