/**
 * 页面上有没有一条带「停止」的状态消息（对话流、评论框里的 {@link StatusMessage}）。
 * 回合栏是锁定插件，看不到别的插件的 React 树，只能看文档：状态消息带 `stop` 时在外层标 `data-band-turn-status`，
 * 标记的值是它所属回合的 `changeRequestId`，回合栏只认当前回合的；藏起来的（`hidden` / `inert` 祖先里，
 * 比如没激活的标签页；或样式让它不显示，比如手机上没切到的那一栏）不算，免得对话面板看不见时一个「停止」都没有。回合栏据此不再重复写「在做什么」与「停止」（一处说、一处停，不三份）。没有这样的消息（评审页、没有对话流的布局）
 * 回合栏照旧自己带「停止」。
 */
import { useCallback, useSyncExternalStore } from "react";

export const TURN_STATUS_ATTR = "data-band-turn-status";

const read = (id: string) =>
  typeof document !== "undefined" &&
  [...document.querySelectorAll(`[${TURN_STATUS_ATTR}]`)].some(
    (el) =>
      el.getAttribute(TURN_STATUS_ATTR) === id &&
      !el.closest("[hidden], [inert]") &&
      // 没有 checkVisibility 的环境（旧浏览器、jsdom）当看得见
      (typeof el.checkVisibility !== "function" || el.checkVisibility()),
  );

/** 页面上现在有没有这个回合的、看得见的带「停止」的状态消息。订阅期间随文档变化更新。 */
export function useTurnStatusOnPage(changeRequestId: string): boolean {
  const subscribe = useCallback(
    (fn: () => void) => {
      if (typeof MutationObserver === "undefined") return () => {};
      let last = read(changeRequestId);
      const recheck = () => {
        const next = read(changeRequestId);
        if (next === last) return;
        last = next;
        fn();
      };
      const observer = new MutationObserver(recheck);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["hidden", "inert", "class", "style", "data-mpane", TURN_STATUS_ATTR],
      });
      // 窗口宽度变了，样式可能让某一栏不显示（没有属性变化）
      window.addEventListener("resize", recheck);
      return () => {
        window.removeEventListener("resize", recheck);
        observer.disconnect();
      };
    },
    [changeRequestId],
  );
  return useSyncExternalStore(
    subscribe,
    () => read(changeRequestId),
    () => false,
  );
}
