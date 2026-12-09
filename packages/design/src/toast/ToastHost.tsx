/**
 * Toast 的唯一一层容器：由宿主画一次，各页面与插件不重复画。
 * 位置、层级、最多三条、错误不自动消失这些规则在 `./store.ts` 与 `./toast.css`；这里只负责把当前这一摞画出来。
 *
 * 层级：模态（原生 `<dialog>` + `showModal()`，内核 `ctx.layers` 与各插件的弹窗都是）在浏览器的顶层里，
 * `::backdrop` 把普通 z-index 的元素全压住，模态开着时外面还是 inert 的（点不到、读屏也读不到）。所以有模态
 * 开着时把这一层挂进最上面那个模态里（进它的子树，能点、能播），模态关了再回到文档根；模态后开、或上面又压
 * 一层时，订阅会把它搬过去。
 *
 * 键盘：Tab 走到动作按钮（「重试」/「关闭」）；焦点在一条上时按 Esc 收起那条（组字中的键归输入法，走 withImeGuard）。
 * 指针停在一条上、或焦点在一条上时先不收，离开后成功的那条再留两秒（样张 §5）。
 * 页面隐藏（标签页切到后台）时所有成功回执暂停，回来接着走剩下的。
 * F6：把焦点移到最新一条（那一条因此暂停），再按一次回到按之前的位置。
 */

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { DoneDisc, FailedDisc } from "../band-icons";
import { Icon } from "../icon";
import { withImeGuard } from "../ime";
import {
  TOAST_CLOSE_LABEL,
  type ToastItem,
  dismissToast,
  emptyToasts,
  pauseToast,
  resumeToast,
  setToastPageHidden,
  subscribeToasts,
  syncToastPause,
  toastsSnapshot,
} from "./store";
import "./toast.css";

/**
 * 最上层的模态：只认真正在顶层里的 `<dialog>`（`:modal`）与标了浮层的 `<dialog open data-band-layer>`，
 * 再加 `Dialog` / `ConfirmDialog`（`overlays/`）：它们建在 `@ui-sdk/react` 上，落在 `popover="manual"` 的 `<div>` 里
 * （进顶层靠 `showPopover()`，不是 `showModal()`，`:modal` 对它不成立、`<dialog>` 选择器也认不出），
 * 由我们给内容元素打 `data-band-modal`，只在弹窗开着时挂：ui-sdk 关掉后内容节点还留在文档里（真 Chromium 实测，
 * 退场动画之后也不卸载），所以标记跟着 `open` 挂、摘，这里认属性就够；
 * 不加 `:popover-open`（jsdom 认得这个伪类却永远不匹配，测试会假绿）。不借用 `data-band-layer`：那是内核浮层的标记，
 * 内核按它找「文档里最后一个浮层」来判 Esc 归谁。
 * 不用 `dialog[open]`：意见弹层那种非模态的 `<dialog open>` 不在顶层、也没有遮罩，不算。`aria-modal` 的普通 div
 * （壳子的搜索浮层）同样不在顶层，按层级本来就在 toast 上面。
 * 老浏览器不认 `:modal` 时整个选择器会解析失败，退回只认标了浮层的那种。
 *
 * 谁在最上面按「打开先后」定，不按文档顺序：顶层栈是 `showModal()` 的调用顺序，而内核浮层 append 到 body 末尾、
 * 各插件自己的 `<dialog>` 常驻在 `#root` 里（文档靠前）——先开浮层、再开 `#root` 里的弹窗时，后者才在上面。
 * 次序靠文档级的 `toggle` 事件记（`<dialog>` 开、关都会发；模块一加载就挂上，所以第一条 toast 之前开的也算数），
 * 关掉就销号、重开重排。认不出次序的（`toggle` 来之前的旧模态、不支持 `toggle` 的环境）按扫描到的先后补号，
 * 那一批里会退化成文档顺序——只在同一次扫描里同时出现多个时才有差别。
 * 号码表不清空（清空会丢掉「先开」的信息）；关掉或从文档里消失的模态在下一次扫描时销号，
 * 所以「开着的时候被整个移除」的那一个会多留一会儿引用，直到下一次有 toast。
 */
const MODAL_SELECTOR = "dialog:modal, dialog[open][data-band-layer], [data-band-modal]";
const MODAL_FALLBACK = "dialog[open][data-band-layer], [data-band-modal]";

const modalOrder = new Map<Element, number>();
let modalSeq = 0;

function openModals(): Element[] {
  try {
    return [...document.querySelectorAll(MODAL_SELECTOR)];
  } catch {
    return [...document.querySelectorAll(MODAL_FALLBACK)];
  }
}

/** 记下「谁在最上层」：扫描不到的删掉，新出现的补号，取序号最大的那个。 */
function modalTarget(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const modals = openModals();
  const live = new Set(modals);
  for (const el of [...modalOrder.keys()]) if (!live.has(el)) modalOrder.delete(el);
  for (const el of modals) if (!modalOrder.has(el)) modalOrder.set(el, ++modalSeq);
  let top: Element | null = null;
  let seq = -1;
  for (const el of modals) {
    const n = modalOrder.get(el) ?? 0;
    if (n > seq) {
      seq = n;
      top = el;
    }
  }
  return (top as HTMLElement | null) ?? null;
}

const modalListeners = new Set<() => void>();
let modalObserver: MutationObserver | null = null;
let modalSnapshot: HTMLElement | null = null;

function topChanged(): void {
  const next = modalTarget();
  if (next === modalSnapshot) return;
  modalSnapshot = next;
  for (const fn of [...modalListeners]) fn();
}

/**
 * `<dialog>` 与 `data-band-modal` 的 popover 开、关都发 `toggle`（不冒泡，所以要 capture）。模块一加载就挂：
 * 第一条 toast 出现之前开的模态也要按真实次序记下来，否则它们会在第一次扫描里按文档顺序领号
 * （原生模态与 ui-sdk 的 Dialog 交错打开时，次序只能靠这里记）。
 */
if (typeof document !== "undefined") {
  document.addEventListener(
    "toggle",
    (e) => {
      const el = e.target as HTMLElement | null;
      if (!el || typeof el.tagName !== "string") return;
      let opened: boolean;
      if (el.tagName === "DIALOG") opened = (el as HTMLDialogElement).open;
      else if (el.hasAttribute("data-band-modal"))
        opened = (e as Event & { newState?: string }).newState !== "closed";
      else return;
      if (opened) {
        if (!modalOrder.has(el)) modalOrder.set(el, ++modalSeq);
      } else {
        modalOrder.delete(el);
      }
      if (modalListeners.size > 0) topChanged();
    },
    true,
  );
}

/**
 * 模态开、关（`showModal()` 给 `<dialog>` 加 `open` 属性；关掉是摘属性或移除元素）时通知。共用一份观察。
 *
 * TODO: 观察面是整个 documentElement（childList + subtree + open）。有 toast 时才挂、没 toast 时断开，
 * 所以大部分时间没有开销；但真有回执在屏上时，任意 DOM 变动都会跑一次全文档 `querySelectorAll`。
 * 掉帧的话把观察面收到 body 的直接子节点，或让内核暴露一个「最上层浮层」的公开订阅（与
 * band-comment 的 `subscribeTopLayer` 合并成一份，两处现在各有一份同构实现）。
 */
function subscribeModals(listener: () => void): () => void {
  modalListeners.add(listener);
  if (!modalObserver && typeof MutationObserver !== "undefined") {
    modalSnapshot = modalTarget();
    modalObserver = new MutationObserver(topChanged);
    modalObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      // data-band-modal 跟着弹窗开关挂、摘：只摘属性、不派 toggle 时也要醒
      attributeFilter: ["open", "data-band-modal"],
    });
  }
  return () => {
    modalListeners.delete(listener);
    if (modalListeners.size === 0) {
      modalObserver?.disconnect();
      modalObserver = null;
    }
  };
}

/** 没有人订阅时现查；有订阅时用观察器算好的快照（同一元素返回同一个引用）。 */
function modalSnapshotNow(): HTMLElement | null {
  return modalObserver ? modalSnapshot : modalTarget();
}

/**
 * 已经在屏上出现过的 toast id：容器换 portal 目标（模态开 / 关）时 React 会把整棵子树卸载重挂，
 * 进场动画不能跟着重放。记在这里，重挂的那次不加动画类。
 */
const entered = new Set<string>();

/**
 * 一条 toast。播报靠容器上的 live region（`aria-live="polite"` + `aria-atomic="false"`，只念变化的那一条）；
 * 错误那条另外带 `role="alert"`，出事时立刻打断播报。行本身不占 `status` 角色——那会占住页面里别处按角色找状态的用例。
 */
function ToastRow({ item, leaving = false }: { item: ToastItem; leaving?: boolean }) {
  // TODO: 错误行是 assertive、容器是 polite，同一条理论上会被念两次（`aria-atomic="false"` 之后只播变化的那条，
  // 但 alert 与容器的 polite 仍可能各播一次）。没有 AT 实测，等真机读屏走查里确认了再决定要不要去掉 alert。
  // 没有动作的错误必须留一条出路（规则：点「重试」或关掉），补一个「关闭」
  const label = item.action?.label ?? (item.kind === "bad" ? TOAST_CLOSE_LABEL : undefined);
  const row = useRef<HTMLDivElement>(null);
  // 这一行是不是第一次出现（决定要不要走进场动画）
  const first = useRef(!entered.has(item.id));
  // 容器搬进 / 搬出模态时行会卸载重挂，指针与焦点的 leave / blur 不会补发：挂载这一刻按真实状态对齐，
  // 别让暂停原因泄漏、也别把没暂停的成功回执重新计时
  useEffect(() => {
    entered.add(item.id);
    const el = row.current;
    if (!el) return;
    syncToastPause(item.id, {
      pointer: el.matches(":hover"),
      focus: el.contains(document.activeElement),
    });
  }, [item.id]);
  const run = () => {
    // 先收这一条再跑动作：动作常用同一个 id 弹「重试中…」（`toast({ id, kind: "busy" })`），
    // 反过来会把刚弹出来的那条收掉
    dismissToast(item.id);
    item.action?.onClick();
  };
  return (
    <div
      ref={row}
      className={[
        "band-plugin-react-toast",
        first.current ? "" : "band-plugin-react-toast-again",
        leaving ? "is-leaving" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      // 正在退场的那条已经收了：不再播报、不接指针和键盘
      aria-hidden={leaving || undefined}
      inert={leaving}
      role={item.kind === "bad" && !leaving ? "alert" : undefined}
      // 不进 Tab 顺序，只让 F6 能把焦点放上来
      tabIndex={-1}
      onPointerEnter={() => pauseToast(item.id, "pointer")}
      onPointerLeave={() => resumeToast(item.id, "pointer")}
      // 键盘用户停在动作按钮上也一样：焦点在，就先别收
      onFocus={() => pauseToast(item.id, "focus")}
      onBlur={() => resumeToast(item.id, "focus")}
      onKeyDown={withImeGuard((e) => {
        if (e.key !== "Escape") return;
        // 这条 Esc 归 toast：容器现在可能挂在模态里（模态内可聚焦），不拦住的话同一下会冒泡到
        // 内核浮层的 Esc（它只看 defaultPrevented）或浏览器的 cancel，把用户正在填的对话框一起关掉
        e.preventDefault();
        e.stopPropagation();
        dismissToast(item.id);
      })}
    >
      <span className={`band-plugin-react-toast-icon ${item.kind}`} aria-hidden="true">
        {item.kind === "ok" ? (
          <Icon icon={DoneDisc} size={16} />
        ) : item.kind === "bad" ? (
          <Icon icon={FailedDisc} size={16} />
        ) : null}
      </span>
      <span className="band-plugin-react-toast-text">
        {item.text}
        {item.detail ? (
          <small className="band-plugin-react-toast-detail">{item.detail}</small>
        ) : null}
      </span>
      {label ? (
        <button type="button" className="band-plugin-react-toast-act" onClick={run}>
          {label}
        </button>
      ) : (
        <span />
      )}
    </div>
  );
}

/** 宿主画的一次性容器；一页只有一个（`band-shell`）。插件调 `toast()`，不自己画。 */
export function ToastHost() {
  const items = useSyncExternalStore(subscribeToasts, toastsSnapshot, emptyToasts);
  // 一条 toast 都没有时不订阅模态：整页大部分时间没有回执，不值得为它挂一个全文档的观察器
  const watching = items.length > 0;
  const stackRef = useRef<HTMLDivElement>(null);
  /** F6 离开时焦点原来在哪，再按一次回去。 */
  const returnTo = useRef<HTMLElement | null>(null);

  // 页面隐藏时暂停所有成功回执、回来续算。宿主挂着就一直跟，不依赖有没有 toast：先隐藏、后弹的也要从隐藏起算
  useEffect(() => {
    const sync = () => setToastPageHidden(document.visibilityState === "hidden");
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      setToastPageHidden(false);
    };
  }, []);

  // F6：焦点在页面别处就跳到最新一条；已经在这摞里就回原处（原处没了就放手）。没有回执时不拦。
  // 只吃单按 F6：带修饰键的组合（Shift + F6 是浏览器自己的反向切区）留给浏览器。
  useEffect(() => {
    if (!watching) {
      // 回执收干净了：记着的原处作废，下一批回执从头算
      returnTo.current = null;
      return;
    }
    const onKey = withImeGuard((e: globalThis.KeyboardEvent) => {
      if (e.key !== "F6" || e.defaultPrevented) return;
      if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
      const stack = stackRef.current;
      // 正在退场的那条不算
      const latest = stack
        ? [...stack.children].filter((row) => !row.classList.contains("is-leaving")).at(-1)
        : undefined;
      if (!stack || !(latest instanceof HTMLElement)) return;
      e.preventDefault();
      const active = document.activeElement;
      if (active instanceof HTMLElement && stack.contains(active)) {
        const back = returnTo.current;
        returnTo.current = null;
        // 不是经 F6 进来的（Tab 走到「重试」「关闭」上）没有原处可回：留在原位，不把焦点丢到页面上
        if (back?.isConnected) back.focus();
        return;
      }
      returnTo.current = active instanceof HTMLElement && active !== document.body ? active : null;
      latest.focus();
    });
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [watching]);
  const target = useSyncExternalStore(
    watching ? subscribeModals : noSubscribe,
    watching ? modalSnapshotNow : noTarget,
    noTarget,
  );
  const shown = useLeaving(items);
  // 收掉的先忘记「已经进过场」，同一个 id 下次是新的一条
  useEffect(() => {
    if (items.length === 0) {
      entered.clear();
      return;
    }
    const live = new Set(items.map((item) => item.id));
    for (const id of entered) if (!live.has(id)) entered.delete(id);
  }, [items]);
  // 容器一直挂着（live region 要先在文档里，后加进去的内容才会被播报），但不带角色：
  // 带 role=status 会占住「状态」这个角色，页面里别处按角色找状态的用例（e2e 的版本导入提示）会同时命中两个。
  const stack = (
    <div
      ref={stackRef}
      className="band-plugin-react-toast-stack"
      aria-label="通知"
      aria-live="polite"
      aria-relevant="additions text"
      // 只播报变化的那一条：改动整摞时不要把每一条都重念
      aria-atomic="false"
    >
      {shown.map(({ item, leaving }) => (
        <ToastRow key={item.id} item={item} leaving={leaving} />
      ))}
    </div>
  );
  return target ? createPortal(stack, target) : stack;
}

/** 退场时长：读 `--sixteenth`；读不到（测试环境没有样式表）时为 0，收起即卸载。减少动态效果时照样淡出（只是不位移）。 */
function exitMs(): number {
  if (typeof document === "undefined") return 0;
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--sixteenth").trim();
  const n = Number.parseFloat(raw);
  if (!Number.isFinite(n)) return 0;
  return raw.endsWith("ms") ? n : n * 1000;
}

/**
 * 收掉的那条先留在原位淡出（`--sixteenth` + `--ease-exit`），走完再卸载：一按就没、后面的跟着一跳看不出发生了什么
 * （按节拍动效出现与消失）。同一个 id 又弹出来就直接接回在场的那条。
 */
type Leaving = { item: ToastItem; before: readonly string[] };

function useLeaving(items: readonly ToastItem[]): { item: ToastItem; leaving: boolean }[] {
  const prev = useRef<readonly ToastItem[]>(items);
  const [gone, setGone] = useState<readonly Leaving[]>([]);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  /** 上一次提交到页面上的先后（含退场中的）：收掉的那条按它记下排在自己前面的是谁。 */
  const committed = useRef<readonly string[]>(items.map((item) => item.id));
  useLayoutEffect(() => {
    const live = new Set(items.map((item) => item.id));
    const removed = prev.current.filter((item) => !live.has(item.id));
    prev.current = items;
    setGone((g) =>
      g.some((x) => live.has(x.item.id)) ? g.filter((x) => !live.has(x.item.id)) : g,
    );
    if (removed.length === 0) return;
    const ms = exitMs();
    if (ms === 0) return;
    const ids = committed.current;
    const entries: Leaving[] = removed.map((item) => ({
      item,
      before: ids.slice(0, Math.max(0, ids.indexOf(item.id))),
    }));
    setGone((g) => [...g, ...entries]);
    const t = setTimeout(() => {
      timers.current.delete(t);
      setGone((g) => g.filter((x) => !entries.includes(x)));
    }, ms);
    timers.current.add(t);
  }, [items]);
  useEffect(() => {
    const own = timers.current;
    return () => {
      for (const t of own) clearTimeout(t);
    };
  }, []);
  const shown = items.map((item) => ({ item, leaving: false }));
  // 退场的那条插回原位：跟在收掉之前排在它前面、现在还在的那条后面（都不在了就放最前）。
  // 不另编全局序号：在排序比较器里现编号会把先进场的排到后面，F6 就找错「最新一条」。
  const live = new Set(items.map((item) => item.id));
  for (const { item, before } of gone) {
    // 同一个 id 退场途中又弹出来：在场的那条就是它，退场的这份不再画（layout effect 随后也会清掉）
    if (live.has(item.id)) continue;
    let insert = 0;
    for (let i = before.length - 1; i >= 0; i--) {
      const j = shown.findIndex((row) => row.item.id === before[i]);
      if (j !== -1) {
        insert = j + 1;
        break;
      }
    }
    shown.splice(insert, 0, { item, leaving: true });
  }
  const ids = shown.map((row) => row.item.id).join("\n");
  // 声明在上一个 layout effect 之后：同一次提交里先按旧先后记下退场位置，再更新成这次的
  useLayoutEffect(() => {
    committed.current = ids === "" ? [] : ids.split("\n");
  }, [ids]);
  return shown;
}

/** 没有 toast 时的空订阅。 */
function noSubscribe(): () => void {
  return () => {};
}

/** 没有 toast 时不去找模态（省掉一次全文档查询）。 */
function noTarget(): HTMLElement | null {
  return null;
}
