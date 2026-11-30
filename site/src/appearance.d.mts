export declare const VP_KEY: "vitepress-theme-appearance";
export declare const REACT_KEY: "band-design-theme";
export declare function chooseAppearance(
  storage: Pick<Storage, "setItem">,
  theme: "light" | "dark",
): void;
export declare function mirrorFromVitePress(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
): void;
export declare function resolveReactTheme(
  storage: Pick<Storage, "getItem">,
  systemDark: boolean,
): "light" | "dark";
