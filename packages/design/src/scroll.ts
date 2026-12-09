/**
 * 把一个元素滚进它所在的那个滚动面板里，只滚这一个面板。不依赖 React，
 * 不用 React 的插件从子路径 `band-design/display` 引。
 *
 * 不用 `scrollIntoView`：它会把目标的所有可滚祖先都滚一遍，包括整页和外层页面；文档只要比视口高一点，整页就被
 * 带起来，顶栏被切、底下露出空白。找不到可滚的面板就不动：外壳的整页不滚。全仓门禁见 `scripts/check-scroll-and-sr.mjs`。
 *
 * - `nearest`（缺省）：已经整个看得见就不动，否则滚到贴近的那一边。
 * - `start`：顶边对齐。
 * - 目标没有盒子（`display: none`，比如藏在没切到的标签页里）：不动，和 `scrollIntoView` 一样。
 * - `page`：元素在预览页自己的文档里（网页查看器的壳页）：由内往外滚每一层可滚祖先，最后滚这一页本身；
 *   不越过它所在的 iframe。
 */
export function scrollIntoPanel(
  el: Element,
  {
    block = "nearest",
    behavior = "auto",
    page = false,
  }: { block?: "nearest" | "start"; behavior?: ScrollBehavior; page?: boolean } = {},
): void {
  const doc = el.ownerDocument;
  const view = doc.defaultView;
  // 只量一次：里层滚过的量记在 moved 里（平滑滚动时外层再量，量到的还是没动的位置）
  const r = el.getBoundingClientRect();
  // 没有盒子的量出来全是 0，照算会把面板滚到顶
  if (r.width === 0 && r.height === 0) return;
  let moved = 0;
  for (const box of scrollersOf(el, page)) {
    const rTop = r.top - moved;
    const whole = box === (doc.scrollingElement ?? doc.documentElement);
    const top = whole ? 0 : box.getBoundingClientRect().top + box.clientTop;
    const height = whole ? (view?.innerHeight ?? box.clientHeight) : box.clientHeight;
    let delta = 0;
    if (block === "start") delta = rTop - top;
    else if (rTop < top) delta = rTop - top;
    // 比面板还高的：顶边对齐，不把开头滚出去
    else if (rTop + r.height > top + height)
      delta = Math.min(rTop + r.height - (top + height), rTop - top);
    const max = box.scrollHeight - box.clientHeight;
    const to = Math.max(0, Math.min(box.scrollTop + delta, max));
    if (Math.abs(to - box.scrollTop) >= 1) {
      moved += to - box.scrollTop;
      if (typeof box.scrollTo === "function") box.scrollTo({ top: to, behavior });
      else box.scrollTop = to;
    }
    if (!page) return;
  }
}

/** 由内往外的可滚祖先（`overflow-y: auto / scroll` 且内容比它高）。`page` 时最后加上这一页本身，否则到 body 为止。 */
function scrollersOf(el: Element, page: boolean): Element[] {
  const doc = el.ownerDocument;
  const out: Element[] = [];
  for (
    let p = el.parentElement;
    p && p !== doc.body && p !== doc.documentElement;
    p = p.parentElement
  ) {
    const y = getComputedStyle(p).overflowY;
    if ((y === "auto" || y === "scroll") && p.scrollHeight > p.clientHeight) out.push(p);
  }
  const whole = doc.scrollingElement ?? doc.documentElement;
  if (page && whole && whole.scrollHeight > whole.clientHeight) out.push(whole);
  return out;
}
