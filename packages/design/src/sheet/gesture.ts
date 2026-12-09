/* 手机底部面板的高度与手势：Sheet 与消费页共用。 */
/**
 * 手机上产物详情的底部面板：先停 4/5 高，上面露出变暗的对话；
 * 顶部把手上拉或点一下到全屏（只留状态栏），下拉、快速下划或点露出的对话收回；快速上划也吸到全屏。
 * 这里只管高度与手势：面板就是原来的 `<dialog>`，只加盖一层，不动底下的对话（不重挂载）。
 * 高度只写在 `<dialog>` 自己的 style 上；地址栏收放改的是 dvh，不触发任何重画。
 */
export type SheetState = "rest" | "full";

/** 手机断点，同 layouts.css 与 project.css 的 @media。 */
export const SHEET_QUERY = "(max-width: 860px)";
/** 放手时下划快过它（像素 / 毫秒）直接收回，上划快过它直接到全屏。 */
export const FLICK = 0.8;
/** 停在这个高度比例以下放手就收回、以上到 85% 以上算全屏。 */
export const CLOSE_BELOW = 0.55;
export const FULL_ABOVE = 0.9;
/** 位移小于它算点击。 */
export const TAP_PX = 3;

export type Settle = "close" | "full" | "rest";

/** 放手时落到哪一档：纯函数，方便单测。`ratio` 是放手时高度占全屏高度的比例，`v` 向下为正。 */
export function settle(input: {
  moved: boolean;
  state: SheetState;
  ratio: number;
  v: number;
}): Settle {
  if (!input.moved) return input.state === "full" ? "rest" : "full";
  if (input.v > FLICK || input.ratio < CLOSE_BELOW) return "close";
  if (input.v < -FLICK || input.ratio > FULL_ABOVE) return "full";
  return "rest";
}

function isPhone(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(SHEET_QUERY).matches;
}

/** 状态栏以下的全屏高度（px）：量一个按 CSS 算出来的探针，这样安全区由浏览器给。 */
function fullHeight(host: HTMLElement): number {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;visibility:hidden;pointer-events:none;width:0;height:calc(100dvh - env(safe-area-inset-top, 0px))";
  host.append(probe);
  const h = probe.getBoundingClientRect().height;
  probe.remove();
  return h || window.innerHeight;
}

/**
 * 给 `<dialog>` 装上手势；`grab` 是顶部把手按钮，`close` 在收回动画走完后调。
 * 页头（`head` 选中的那块，没点在按钮上）也能拖；缺省是产物详情的页头。返回卸载函数。
 */
export function attachSheet(
  d: HTMLDialogElement,
  grab: HTMLButtonElement,
  close: () => void,
  head = ".band-project-dialog-head",
  canDismiss?: () => boolean,
): () => void {
  let drag: {
    /** 开始拖之前的档位：取消手势时回到它。 */
    from: SheetState;
    y: number;
    h: number;
    full: number;
    moved: boolean;
    lastY: number;
    lastT: number;
    v: number;
  } | null = null;
  const state = (): SheetState => (d.dataset.sheet === "full" ? "full" : "rest");
  const label = () =>
    grab.setAttribute("aria-label", state() === "full" ? "收回到大半屏" : "展开到全屏");
  const set = (s: SheetState) => {
    d.dataset.sheet = s;
    d.style.height = "";
    label();
  };
  set("rest");
  const dismiss = () => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    d.dataset.closing = "";
    d.style.height = "0px";
    window.setTimeout(close, reduce ? 0 : 140);
  };
  const onDown = (e: PointerEvent) => {
    if ((!isPhone() && e.pointerType !== "touch") || e.button !== 0 || drag) return;
    const t = e.target as Element | null;
    // 叠在里面的面板（DOM 里在外层 dialog 内）的手势事件会冒泡上来：只认落在自己这一层的
    if (t?.closest("dialog") !== d) return;
    const onGrab = t === grab;
    const onHead = !!t?.closest(head) && !t.closest("button, a, input, select");
    if (!onGrab && !onHead) return;
    drag = {
      from: state(),
      y: e.clientY,
      h: d.offsetHeight,
      full: fullHeight(d),
      moved: false,
      lastY: e.clientY,
      lastT: e.timeStamp,
      v: 0,
    };
    d.dataset.dragging = "";
    grab.dataset.active = "";
    try {
      d.setPointerCapture(e.pointerId);
    } catch {
      // 合成事件没有活动指针：照常往下拖
    }
  };
  const onMove = (e: PointerEvent) => {
    if (!drag) return;
    const dy = e.clientY - drag.y;
    if (Math.abs(dy) > TAP_PX) drag.moved = true;
    const dt = Math.max(1, e.timeStamp - drag.lastT);
    drag.v = (e.clientY - drag.lastY) / dt;
    drag.lastY = e.clientY;
    drag.lastT = e.timeStamp;
    d.style.height = `${Math.max(80, Math.min(drag.full, drag.h - dy))}px`;
  };
  let suppressClickTimer: number | null = null;
  const clearSuppressClick = () => {
    if (suppressClickTimer !== null) {
      window.clearTimeout(suppressClickTimer);
      suppressClickTimer = null;
    }
    window.removeEventListener("click", eatSyntheticClick, true);
    window.removeEventListener("pointerdown", clearSuppressClick, true);
  };
  const eatSyntheticClick = (e: MouseEvent) => {
    // 键盘激活（detail === 0）放行；只吞掉刚结束的指针手势随后合成的 click，
    // 防止在 prefers-reduced-motion: reduce 下高度瞬间跳变后，同一次轻点落到挪进原坐标的链接或按钮上。
    if (e.detail === 0) return;
    clearSuppressClick();
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const armSuppressClick = () => {
    clearSuppressClick();
    window.addEventListener("click", eatSyntheticClick, true);
    window.addEventListener("pointerdown", clearSuppressClick, true);
    suppressClickTimer = window.setTimeout(clearSuppressClick, 400);
  };
  const onUp = () => {
    if (!drag) return;
    const x = drag;
    drag = null;
    delete d.dataset.dragging;
    delete grab.dataset.active;
    armSuppressClick();
    const out = settle({
      moved: x.moved,
      state: state(),
      ratio: d.offsetHeight / x.full,
      v: x.v,
    });
    if (out === "close") {
      // 离开守卫（例如表单有未保存输入）拦住时不能先把面板缩成 0px：回到拖之前的档位，再交由 onClose 弹确认
      if (canDismiss && !canDismiss()) {
        set(x.from);
        close();
        return;
      }
      return dismiss();
    }
    set(out);
  };
  // 浏览器收走手势（系统手势、来电、滚动接管）不算用户放手：回到拖之前的档位，不算落点、不收回
  const onCancel = () => {
    if (!drag) return;
    const x = drag;
    drag = null;
    delete d.dataset.dragging;
    delete grab.dataset.active;
    set(x.from);
  };
  // 点把手触发的 click 已经在 pointerup 里按「点击」处理过：吞掉，免得键盘 Enter 以外再切一次
  const onClick = (e: MouseEvent) => {
    if (e.detail === 0) set(state() === "full" ? "rest" : "full");
    e.stopPropagation();
  };
  d.addEventListener("pointerdown", onDown);
  d.addEventListener("pointermove", onMove);
  d.addEventListener("pointerup", onUp);
  d.addEventListener("pointercancel", onCancel);
  grab.addEventListener("click", onClick);
  return () => {
    clearSuppressClick();
    d.removeEventListener("pointerdown", onDown);
    d.removeEventListener("pointermove", onMove);
    d.removeEventListener("pointerup", onUp);
    d.removeEventListener("pointercancel", onCancel);
    grab.removeEventListener("click", onClick);
  };
}
