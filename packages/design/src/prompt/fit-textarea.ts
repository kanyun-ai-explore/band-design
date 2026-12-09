/**
 * 不支持 `field-sizing` 的浏览器（iOS Safari、Firefox）里按内容定正文框的高，最高 240（同 CSS 的 max-height）。
 * 空着时按提示语的行数定高：提示语放进一个看不见的同款副本里量，不碰正文框自己的值
 * （从代码写值会清掉浏览器的撤销记录，正在输入法组字时还会打断组字）。
 */
/** 提示语量出来的高按（提示语、宽度）记住：每次渲染都插拔副本会不停触发 DOM 变动（MutationObserver 们跟着重算）。 */
const measured = new WeakMap<HTMLTextAreaElement, { key: string; h: number }>();

export function fitTextarea(el: HTMLTextAreaElement): void {
  el.style.height = "auto";
  let h = el.scrollHeight;
  const host = el.parentElement;
  // 宽为 0（还没排版、被藏起来，或在 jsdom 里）时量不出东西，不插副本；排上版后 Composer 的 ResizeObserver 再叫一次
  if (el.value === "" && el.placeholder !== "" && host && el.clientWidth > 0) {
    // 键用 clientWidth（便宜）；getComputedStyle 只在真要量时才取（jsdom 与老设备上它很贵）
    const key = `${el.clientWidth}\n${el.placeholder}`;
    const hit = measured.get(el);
    if (hit?.key === key) {
      el.style.height = `${Math.min(Math.max(h, hit.h), 240)}px`;
      return;
    }
    const probe = el.cloneNode(false) as HTMLTextAreaElement;
    // 副本只拿来量：去掉身份、角色与全部 aria-*，读屏和别的代码都不会把它当成第二个输入框
    for (const a of [...probe.getAttributeNames()])
      if (a === "id" || a === "name" || a === "role" || a === "autofocus" || a.startsWith("aria-"))
        probe.removeAttribute(a);
    probe.setAttribute("aria-hidden", "true");
    probe.tabIndex = -1;
    probe.value = el.placeholder;
    Object.assign(probe.style, {
      position: "absolute",
      visibility: "hidden",
      pointerEvents: "none",
      height: "auto",
      width: getComputedStyle(el).width,
    });
    host.append(probe);
    const ph = probe.scrollHeight;
    probe.remove();
    measured.set(el, { key, h: ph });
    h = Math.max(h, ph);
  }
  el.style.height = `${Math.min(h, 240)}px`;
}
