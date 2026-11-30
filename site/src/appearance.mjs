// （旧 VitePress 页已随站删除：下面的 VitePress 键只剩给老访客的一次性迁移，进站时读一次。）
// 设计站两半（VitePress 页与 React 组件站）同域，深浅色各存一个键：VitePress 用 `vitepress-theme-appearance`
// （'dark' / 'light' / 'auto'，没写过 = auto），React 站用 `band-design-theme`（'dark' / 'light'，没有 = 跟系统）。
// 纯函数，两边与测试共用（appearance.test.mjs）。
//
// 不变量：任何时候两半看到的外观一样——VitePress 显示什么，React 站就显示什么，系统外观变了两边一起变。
//
// ① 在 React 站选（chooseAppearance）：两个键都写成所选值。
// ② VitePress 页进站或切换后（mirrorFromVitePress）按下表改 React 站的键：
//
//   VitePress 的键 \ React 站的键 | light  | dark   | 没有
//   ------------------------------|--------|--------|------
//   light                         | light  | light  | light
//   dark                          | dark   | dark   | dark
//   auto                          | 删掉   | 删掉   | 没有
//   没写过                         | 删掉   | 删掉   | 没有
//
//   VitePress 是 auto / 没写过就是「跟系统」：React 站也删掉自己的键回到跟系统，不存当刻的快照
//   （存快照的话系统一换主题，VitePress 跟着变、React 站钉住不动）。
// ③ React 站开页时（resolveReactTheme）：自己的键 → 没有就看 VitePress 的 light / dark → 都没有跟系统。
//
// 用例逐格覆盖：VitePress 四种 × React 三种 × 系统浅 / 深，断言经 ② ③ 之后 React 站显示的 = VitePress 显示的。

export const VP_KEY = "vitepress-theme-appearance";
export const REACT_KEY = "band-design-theme";

/**
 * ① 在 React 站选了外观：两个键都写成这个值。
 * @param {Pick<Storage, "setItem">} storage
 * @param {"light" | "dark"} theme
 */
export function chooseAppearance(storage, theme) {
  storage.setItem(REACT_KEY, theme);
  storage.setItem(VP_KEY, theme);
}

/**
 * ② VitePress 页的外观变了（或进站时）：按头注释的表改 React 站的键。
 * @param {Pick<Storage, "getItem" | "setItem" | "removeItem">} storage
 */
export function mirrorFromVitePress(storage) {
  const pref = storage.getItem(VP_KEY);
  if (pref === "dark" || pref === "light") storage.setItem(REACT_KEY, pref);
  else storage.removeItem(REACT_KEY);
}

/**
 * ③ React 站开页时用哪个外观。
 * @param {Pick<Storage, "getItem">} storage
 * @param {boolean} systemDark 系统此刻是不是深色
 * @returns {"light" | "dark"}
 */
export function resolveReactTheme(storage, systemDark) {
  const own = storage.getItem(REACT_KEY);
  if (own === "dark" || own === "light") return own;
  const vp = storage.getItem(VP_KEY);
  if (vp === "dark" || vp === "light") return vp;
  return systemDark ? "dark" : "light";
}
