/**
 * 错误怎么写给人看。不依赖 React：宿主的数据层也从子路径 `band-design/display` 引，
 * 和插件用同一个出口、同一句话。
 */

export function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/**
 * 请求根本没到服务端（断网、DNS、被代理拦下）：宿主抛的错误带这个 `code`，插件按它认，不看各家浏览器的报错原文。
 * 全站对这类失败只有这一个出口、这一句话：
 * 原因写 `NETWORK_LOST`，后面跟这一处能做的下一步，见 `failedBecause`。
 */
export const NETWORK_LOST_CODE = "NETWORK";
export const NETWORK_LOST = "网络断了";

export function isNetworkLost(e: unknown): boolean {
  return (
    typeof e === "object" && e !== null && (e as { code?: unknown }).code === NETWORK_LOST_CODE
  );
}

/**
 * 写在「…没传上去：」「…没撤成：」后面的原因。网络断了写「网络断了，<下一步>」，下一步写这一处界面上真有的按钮名
 * （附件旁有「重试」写「点重试」，队列行上只有「撤回」写「再点一次撤回」，没有按钮写「稍后再试」），
 * 其余照错误原文：宿主的话已经写清上限、配额还剩多少这类能照着做的事。
 */
export function failedBecause(e: unknown, next: string): string {
  return isNetworkLost(e) ? `${NETWORK_LOST}，${next}` : errorText(e);
}

/**
 * 服务端回了 403（没有权限）：宿主抛的错误带服务端的错误码 `code` = `FORBIDDEN_CODE`，插件按它认。
 * 读接口的 403 不是「没读出来」，重试也不会好：画「没有权限」说明（谁能看、去找谁），不放「重试」。
 * 写接口的 403 照旧写原因（服务端的话已经说清为什么不让做）。
 */
export const FORBIDDEN_CODE = "FORBIDDEN";

export function isForbidden(e: unknown): boolean {
  return typeof e === "object" && e !== null && (e as { code?: unknown }).code === FORBIDDEN_CODE;
}
