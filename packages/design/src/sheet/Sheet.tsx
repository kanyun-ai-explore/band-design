import { X } from "lucide-react";
/**
 * 手机底部面板：先停 80% 高，顶部把手或页头上拉到全屏、下拉收回；
 * 弹层可以叠（`showModal` 进浏览器顶层栈，后开的在上）。项目页的「进度和产物」、分享弹层与选人弹层共用这一个外形。
 * 高度与手势在 `./gesture`；样式在 `./sheet.css`（`.band-sheet*`）。只在手机宽度（`SHEET_QUERY`）上用：
 * 宽屏的调用方照旧画居中弹窗，用 `useSheetQuery()` 判。
 */
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Icon } from "../icon";
import { SHEET_QUERY, attachSheet } from "./gesture";
import "./sheet.css";

/** 现在是不是手机宽度（同底部面板手势的断点）；SSR 与不支持 matchMedia 时为 false。 */
export function useSheetQuery(): boolean {
  const get = () =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia(SHEET_QUERY).matches;
  const [phone, setPhone] = useState(get);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(SHEET_QUERY);
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return phone;
}

export interface SheetProps {
  /** 页头标题（同时作对话框的可访问名称）。 */
  title: ReactNode;
  /** 页头左侧、标题之前的控件（例如二层页的返回按钮）。 */
  leading?: ReactNode;
  /** 标题旁的次要说明（独立于标题元素，不混进对话框名称）。 */
  subtitle?: ReactNode;
  /** 视觉隐藏标题（例如已由 `leading` 返回按钮与正文 `h1` 表达层级时），保留可访问名称。 */
  hideTitle?: boolean;
  /** 关掉（点遮罩、Esc、关闭按钮、下拉收回都走它）；调用方在这里卸载本组件。 */
  onClose: () => void;
  /** 下拉收回前检查能否直接收起；返回 false 时回弹到原档位并照旧调 `onClose`（如弹未保存确认）。 */
  canDismiss?: () => boolean;
  /** 页头右侧、关闭按钮之前的动作（例如「完成」）。 */
  actions?: ReactNode;
  /** 页头下面、正文上面固定不滚的一块（例如搜索框）。 */
  top?: ReactNode;
  /** 页脚固定不滚的一块（例如主操作按钮）。 */
  footer?: ReactNode;
  /** 不显示页头右上角的关闭按钮（页头已有「完成」这类动作时）。 */
  hideClose?: boolean;
  className?: string;
  /** 正文那一块的附加类名（宿主给自己的内容加样式，例如撑满、不要内边距）。 */
  bodyClassName?: string;
  /**
   * 关掉以后焦点交给谁：参数是打开时焦点所在的元素；返回 null 就不动。
   * 缺省是还给它（它还在文档里、不是 body 才还）；打开它的菜单项已随菜单收起时由调用方换个去处。
   */
  restoreFocus?: (opener: Element | null) => HTMLElement | null;
  children: ReactNode;
}

export function Sheet({
  title,
  leading,
  subtitle,
  hideTitle = false,
  onClose,
  canDismiss,
  actions,
  top,
  footer,
  hideClose = false,
  className,
  bodyClassName,
  restoreFocus,
  children,
}: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const grab = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const close = useRef(onClose);
  close.current = onClose;
  const dismissGuard = useRef(canDismiss);
  dismissGuard.current = canDismiss;
  const restore = useRef(restoreFocus);
  restore.current = restoreFocus;
  // 点遮罩才关：按下也得在遮罩上。拖把手 / 页头时手势给 dialog 设了指针捕获，随后的 click 会改发给 dialog 本身，只看 target 会误关
  const downOnBackdrop = useRef(false);
  useEffect(() => {
    const d = ref.current;
    const g = grab.current;
    if (!d || !g) return;
    // 关掉以后焦点回到打开它的那个按钮
    const opener = document.activeElement;
    if (typeof d.showModal === "function" && !d.open) d.showModal();
    else d.setAttribute("open", "");
    d.focus({ preventScroll: true });
    const detach = attachSheet(
      d,
      g,
      () => close.current(),
      ".band-sheet-head",
      () => (dismissGuard.current ? dismissGuard.current() : true),
    );
    return () => {
      detach();
      if (d.open && typeof d.close === "function") d.close();
      const back = restore.current
        ? restore.current(opener)
        : opener instanceof HTMLElement && opener.isConnected && opener !== document.body
          ? opener
          : null;
      back?.focus({ preventScroll: true });
    };
  }, []);
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: 点遮罩关掉是鼠标的捷径；键盘用 Esc 和「关闭」按钮
    <dialog
      ref={ref}
      className={`band-sheet${className ? ` ${className}` : ""}`}
      data-band-layer="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      onCancel={(e) => {
        e.preventDefault();
        // React 里 cancel 会沿组件树往上走：叠在分享面板上的选人面板按 Esc 只关自己这一层
        e.stopPropagation();
        onClose();
      }}
      onPointerDown={(e) => {
        downOnBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        const fromBackdrop = downOnBackdrop.current;
        downOnBackdrop.current = false;
        if (e.target === e.currentTarget && fromBackdrop) onClose();
      }}
    >
      <button ref={grab} type="button" className="band-sheet-grab" />
      <header className="band-sheet-head">
        {leading}
        <h2 id={titleId} className={`band-sheet-title${hideTitle ? " sr-only" : ""}`}>
          {title}
        </h2>
        {!hideTitle && subtitle !== undefined && subtitle !== null && subtitle !== "" && (
          <span className="band-sheet-sub">{subtitle}</span>
        )}
        <span className="band-sheet-spacer" aria-hidden="true" />
        {actions}
        {!hideClose && (
          <button type="button" className="iconbtn md" aria-label="关闭" onClick={onClose}>
            <Icon icon={X} />
          </button>
        )}
      </header>
      {top && <div className="band-sheet-top">{top}</div>}
      <div className={`band-sheet-body${bodyClassName ? ` ${bodyClassName}` : ""}`}>{children}</div>
      {footer && <footer className="band-sheet-foot">{footer}</footer>}
    </dialog>
  );
}
