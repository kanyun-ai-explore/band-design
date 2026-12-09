/**
 * Reveal：按需展开的一段（选了「指定的人」才出现的人选框、点开的提醒列表）。展开收起走高度过渡（`--eighth`），
 * 收起时整段 `inert`：看不见的按钮、输入框不进 Tab 顺序，读屏也不念。
 *
 * 没用 ui-sdk 的 Collapsible：它的面板收起时离开页面（或 `hidden`），没法做「展开有高度」；Reveal 也没有自己的触发器，
 * 开合由别的控件（单选、提醒条）决定，触发器的 `aria-expanded` / `aria-controls` 由那个控件写，用 `id` 对上。
 * 这里的行为只有「收起即 inert」与「收起时焦点回到触发器」两条，属于 UI SDK 未覆盖的轻量行为封装。
 *
 * 展开动画走完才不裁切（下拉、焦点圈能画出框外）；收起与动画中裁切。收起时它仍在版式里、高度 0：
 * 父容器有 `gap` 的话会多出一道空隙，放进带 gap 的容器时把 Reveal 和它前一项包在一起。
 */
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import "./reveal.css";

export interface RevealProps {
  open: boolean;
  children: ReactNode;
  /** 给触发器的 `aria-controls` 用。 */
  id?: string;
  className?: string;
}

/** 可能接得住焦点：在页面上、没禁用、不在 inert 里（看不见的接不住，靠 focus 之后核对 activeElement 兜住） */
function focusable(el: HTMLElement | null | undefined): el is HTMLElement {
  return !!el && el.isConnected && !(el as HTMLButtonElement).disabled && !el.closest("[inert]");
}

export function Reveal({ open, children, id, className }: RevealProps) {
  const root = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  // 从收起变展开时焦点在哪：收起时没有能接焦点的 aria-controls 触发器，就交回它
  const opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(open);
  // 展开走完（或减少动态时直接）才算停稳，停稳后不裁切
  const [settled, setSettled] = useState(open);
  useLayoutEffect(() => {
    const el = root.current;
    const box = inner.current;
    if (!open) {
      setSettled(false);
      // 先挪焦点再设 inert：有的浏览器设 inert 时就把里面的焦点丢到 body
      const active = document.activeElement;
      if (box && active instanceof HTMLElement && box.contains(active)) {
        const triggers = id
          ? [...document.querySelectorAll<HTMLElement>("[aria-controls]")].filter((t) =>
              (t.getAttribute("aria-controls") ?? "").split(/\s+/).includes(id),
            )
          : [];
        for (const back of [...triggers, opener.current]) {
          if (!focusable(back) || box.contains(back)) continue;
          back.focus({ preventScroll: true });
          if (document.activeElement === back) break;
        }
        // 谁都接不住（一开始就展开、又没有触发器）：Reveal 自己接，免得 inert 把焦点丢到 body
        if (el && box.contains(document.activeElement)) {
          el.tabIndex = -1;
          el.focus({ preventScroll: true });
        }
      }
      box?.setAttribute("inert", "");
      wasOpen.current = false;
      return;
    }
    box?.removeAttribute("inert");
    // 收起时为接焦点临时加的 tabIndex 撤掉，展开后点空白处不落到根上
    if (el?.getAttribute("tabindex") === "-1") el.removeAttribute("tabindex");
    if (!wasOpen.current) {
      const active = document.activeElement;
      opener.current = active instanceof HTMLElement && !el?.contains(active) ? active : null;
    }
    wasOpen.current = true;
    const duration = el ? Number.parseFloat(getComputedStyle(el).transitionDuration) || 0 : 0;
    if (duration === 0) {
      setSettled(true);
      return;
    }
    // transitionend 不一定来（祖先 display:none、过渡被打断）：到时也算停稳
    const t = setTimeout(() => setSettled(true), duration * 1000 + 50);
    return () => clearTimeout(t);
  }, [open, id]);
  return (
    <div
      ref={root}
      id={id}
      className={[
        "band-reveal",
        open ? "is-open" : "",
        open && settled ? "is-settled" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-open={open ? "" : undefined}
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && e.propertyName === "grid-template-rows" && open)
          setSettled(true);
      }}
    >
      {/* inert 由上面的 layout effect 设：要先把焦点挪出去 */}
      <div ref={inner} className="band-reveal-in">
        {children}
      </div>
    </div>
  );
}
