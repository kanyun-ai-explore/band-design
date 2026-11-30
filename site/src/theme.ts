/**
 * 浅色 / 深色：写在 `<html data-theme>` 上，Band Design token 按它切。缺省跟系统；iframe 预览从地址的 `?theme=` 取。
 */
import { useEffect, useState } from "react";
import { chooseAppearance, resolveReactTheme } from "./appearance.mjs";

export type Theme = "light" | "dark";

const systemDark = matchMedia("(prefers-color-scheme: dark)");

/** 有没有明确选过（任一边）：没选过就跟系统，系统换主题时这一页当场跟着换 */
function followsSystem(): boolean {
  if (new URLSearchParams(location.search).get("theme")) return false;
  try {
    return resolveReactTheme(localStorage, false) !== resolveReactTheme(localStorage, true);
  } catch {
    return true;
  }
}

function initial(): Theme {
  const q = new URLSearchParams(location.search).get("theme");
  if (q === "light" || q === "dark") return q;
  try {
    // 规则在 appearance.mjs（与 VitePress 页共用）：自己的键 → VitePress 的 light / dark → 跟系统
    return resolveReactTheme(localStorage, systemDark.matches);
  } catch {
    // 存不了就跟系统
    return systemDark.matches ? "dark" : "light";
  }
}

let current: Theme = initial();
const listeners = new Set<(t: Theme) => void>();
document.documentElement.dataset.theme = current;

systemDark.addEventListener("change", () => {
  if (!followsSystem()) return;
  current = systemDark.matches ? "dark" : "light";
  document.documentElement.dataset.theme = current;
  for (const fn of listeners) fn(current);
});

export function setTheme(t: Theme) {
  current = t;
  document.documentElement.dataset.theme = t;
  try {
    // 两个键一起写：回到 VitePress 页（基础、视图、身份）颜色不变
    chooseAppearance(localStorage, t);
  } catch {
    // 只影响下次打开
  }
  for (const fn of listeners) fn(t);
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const [t, set] = useState(current);
  useEffect(() => {
    listeners.add(set);
    return () => {
      listeners.delete(set);
    };
  }, []);
  return [t, setTheme];
}
