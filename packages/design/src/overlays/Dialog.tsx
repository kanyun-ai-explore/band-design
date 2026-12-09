/**
 * Dialog / ConfirmDialog：模态一块。行为（焦点困在里面、打开进第一个可聚焦元素、关闭回到打开前的元素、Esc、
 * 点遮罩、输入法组字中的 Esc 不关、模态叠放）用 `@ui-sdk/react/dialog` 与 `alert-dialog`。
 *
 * 落到什么元素：ui-sdk 的内容是 `<div role="dialog" popover="manual">`，靠 `showPopover()` 进浏览器顶层，**不是**
 * `<dialog>` + `showModal()`。所以 Toast 容器（`toast/ToastHost.tsx`）原来只认 `:modal` 的 `<dialog>` 的做法认不出它；
 * 这里给内容元素打 `data-band-modal`，ToastHost 按这个标记把容器挂进最上层的这类弹窗里（弹窗开着时 toast 画在它上面）。
 * 标记只在 `open` 为真时挂：关掉后内容还会留一会儿播退场动画，这段时间不能再算「开着的模态」，否则紧接着打开的
 * 另一个弹窗会被它反超，toast 被搬进正在淡出的那一个。与原生 `<dialog open>` 同构。
 */
import {
  AlertDialog as UiAlertDialog,
  AlertDialogContent as UiAlertDialogContent,
  AlertDialogDescription as UiAlertDialogDescription,
  AlertDialogTitle as UiAlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";
import {
  Dialog as UiDialog,
  DialogContent as UiDialogContent,
  DialogDescription as UiDialogDescription,
  DialogTitle as UiDialogTitle,
} from "@ui-sdk/react/dialog";
import type { ReactNode } from "react";
import "./overlays.css";

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  /**
   * 底部动作区里调用方自己的按钮，主按钮放最右。动作区**固定**在最左带一个关闭按钮（Dialog 没有右上角 ×，
   * 触屏上也没有 Esc），所以这里别再放取消。
   */
  actions?: ReactNode;
  /**
   * 关闭按钮的字。
   * @default 传了 `actions` 时「取消」，没传时「关闭」
   */
  closeLabel?: string;
  /**
   * 缺省 md
   * @default "md"
   */
  size?: "sm" | "md" | "lg";
  /** 靠页面末端的详情抽屉；窄时自然铺满。 */
  placement?: "center" | "end";
  /**
   * 进行中不许关：false 时 Esc 与点遮罩都不关。缺省 true
   * @default true
   */
  dismissible?: boolean;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  actions,
  closeLabel,
  size = "md",
  placement = "center",
  dismissible = true,
}: DialogProps) {
  const label = closeLabel ?? (actions ? "取消" : "关闭");
  return (
    <UiDialog open={open} onOpenChange={(next) => onOpenChange(next)} dismissible={dismissible}>
      <UiDialogContent
        className="band-plugin-react-dialog"
        data-band-modal={open ? "" : undefined}
        data-size={size}
        data-placement={placement}
      >
        <UiDialogTitle className="band-plugin-react-dialog-title">{title}</UiDialogTitle>
        {description ? (
          // 说明里可能放块级内容，默认渲染成 <p> 会嵌套非法
          <UiDialogDescription render={<div />} className="band-plugin-react-dialog-desc">
            {description}
          </UiDialogDescription>
        ) : null}
        {children ? <div className="band-plugin-react-dialog-body">{children}</div> : null}
        <div className="band-plugin-react-dialog-actions">
          {/* 总是画：没有它，触屏上的用户（没有 Esc）遇到没放取消的调用方就关不掉。
              始终是同一个普通按钮，只有 aria-disabled 与点了做不做随状态变：
              - 不用 ui-sdk 的 Close 部件：不靠它的默认动作能被 preventDefault 拦住；
              - 不在状态翻转时换元素：换元素 React 会卸载重挂，持焦点的节点消失、焦点掉到 body */}
          <button
            type="button"
            className="btn"
            aria-disabled={dismissible ? undefined : true}
            onClick={() => {
              if (dismissible) onOpenChange(false);
            }}
          >
            {label}
          </button>
          {actions}
        </div>
      </UiDialogContent>
    </UiDialog>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** 写清后果：会删掉什么、能不能找回 */
  consequence: ReactNode;
  /** 确认按钮写动作本身（「删除工坊」），不写「确定」。进行中时调用方换成进行中的说法（「删除中…」） */
  confirmLabel: string;
  /**
   * 缺省「取消」
   * @default "取消"
   */
  cancelLabel?: string;
  /** @default false */
  danger?: boolean;
  /**
   * 进行中：确认按钮 aria-disabled 并转圈，取消、Esc 都不能关
   * @default false
   */
  busy?: boolean;
  /** 点确认：不会自己关，成功后由调用方把 `open` 置为 false（失败要留在这里重试） */
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  consequence,
  confirmLabel,
  cancelLabel = "取消",
  danger = false,
  busy = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <UiAlertDialog open={open} onOpenChange={(next) => onOpenChange(next)} dismissible={!busy}>
      <UiAlertDialogContent
        className="band-plugin-react-dialog"
        data-band-modal={open ? "" : undefined}
        data-size="sm"
      >
        <UiAlertDialogTitle className="band-plugin-react-dialog-title">{title}</UiAlertDialogTitle>
        <UiAlertDialogDescription render={<div />} className="band-plugin-react-dialog-desc">
          {consequence}
        </UiAlertDialogDescription>
        <div className="band-plugin-react-dialog-actions">
          {/* 取消排第一，打开时焦点落在它上面（最不危险的那一个）。始终是同一个普通按钮，理由同 Dialog 的关闭按钮 */}
          <button
            type="button"
            className="btn"
            // 打开时焦点给它：ui-sdk 的警示对话框只认 Close 部件做初始焦点，取不到就落到第一个可聚焦元素——
            // 后果里有链接时会落到链接上，破坏性确认框里按回车就成了点链接。data-autofocus 是它认的第一顺位
            data-autofocus=""
            aria-disabled={busy || undefined}
            onClick={() => {
              if (!busy) onOpenChange(false);
            }}
          >
            {cancelLabel}
          </button>
          {/* 确认不是 Close 部件：它不自己关，由调用方在成功后关 */}
          <button
            type="button"
            className={`btn primary${danger ? " band-plugin-react-dialog-danger" : ""}${busy ? " band-plugin-react-dialog-busy" : ""}`}
            aria-disabled={busy || undefined}
            aria-busy={busy || undefined}
            onClick={() => {
              if (!busy) onConfirm();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </UiAlertDialogContent>
    </UiAlertDialog>
  );
}
