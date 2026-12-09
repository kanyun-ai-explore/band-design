/**
 * 键盘：这一下按键归输入法还是归页面。处理回车、Esc、上下键、快捷键的地方先问它，
 * 免得打中文时把输入法确认选字的回车当成「发送」，把组字中的 Esc 当成「关掉」。
 */

/** `imeOwns` 和 `withImeGuard` 收的键盘事件：React 的键盘事件或原生 `KeyboardEvent`。 */
export type ImeKeyEvent = {
  key: string;
  keyCode: number;
  /** `withImeGuard` 看这两个放行组合键；React 的和原生的键盘事件都带。 */
  metaKey?: boolean;
  ctrlKey?: boolean;
  preventDefault(): void;
} & ({ nativeEvent: { isComposing: boolean } } | { isComposing: boolean });

/**
 * 这个按键归输入法吗。是就别当回车、Esc、上下键处理。
 * 带 Cmd / Ctrl 的组合键放行给页面是 `withImeGuard` 那一层做的，直接调 `imeOwns` 的不享受；键盘处理用 `withImeGuard` 包。
 * React 的键盘事件（`nativeEvent.isComposing`）和原生 `KeyboardEvent`（`isComposing`）都收：
 * - 组字中（`isComposing`）的键：原样放过，不拦默认动作，免得干扰输入法；
 * - Safari 选完字补发的回车（`isComposing` 已是 false、`keyCode` 229）：拦掉默认动作，输入框在表单里时
 *   不拦会隐式提交（比如把草稿当成表单提交出去）；
 * - 组字的第一个键（Chrome 里是 `key` 为 Process、`keyCode` 229、`isComposing` 为 false）：放过，拦了字进不了组字窗。
 */
export function imeOwns(e: ImeKeyEvent): boolean {
  if ("nativeEvent" in e ? e.nativeEvent.isComposing : e.isComposing) return true;
  if (e.keyCode !== 229) return false;
  if (e.key === "Enter") e.preventDefault();
  return true;
}

/**
 * 文字输入框的键盘处理一律这样包：`onKeyDown={withImeGuard((e) => …)}`、
 * `input.addEventListener("keydown", withImeGuard((e) => …))`。归输入法的键（`imeOwns` 为 true：组字中的回车、Esc、
 * 方向键等，组字的第一个键，Safari 选完字补发的回车）不交给 handler，handler 里不用再问 `imeOwns`。
 * 补发的回车靠 `keyCode` 229 认，不看它和 compositionend 谁先谁后。
 * 带 Cmd / Ctrl 的组合键照样交给 handler：组字中按 ⌘S、⌘K，要的就是快捷键，不是输入法的键。回车和 Esc 除外：
 * 组字中的 ⌘回车 / Ctrl+回车交出去，发送框会把没上屏的拼音发出去。
 */
export function withImeGuard<E extends ImeKeyEvent>(handler: (e: E) => void): (e: E) => void {
  return (e) => {
    if ((commandKey(e) && e.key !== "Enter" && e.key !== "Escape") || !imeOwns(e)) handler(e);
  };
}

/** 按着 Cmd 或 Ctrl：React 的键盘事件和原生 `KeyboardEvent` 都直接带 `metaKey` / `ctrlKey`。 */
function commandKey(e: ImeKeyEvent): boolean {
  return e.metaKey === true || e.ctrlKey === true;
}
