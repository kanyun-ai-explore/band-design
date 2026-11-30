import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { ReactElement } from "react";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const roots: { root: Root; box: HTMLElement }[] = [];

/** 把真组件渲染进 document.body，返回容器；`unmountAll` 在每个用例后清掉。 */
export function render(el: ReactElement): HTMLElement {
  const box = document.createElement("div");
  document.body.append(box);
  const root = createRoot(box);
  act(() => root.render(el));
  roots.push({ root, box });
  return box;
}

export function rerender(box: HTMLElement, el: ReactElement): void {
  const hit = roots.find((r) => r.box === box);
  if (!hit) throw new Error("没有这个容器");
  act(() => hit.root.render(el));
}

export function unmountAll(): void {
  for (const { root, box } of roots.splice(0)) {
    act(() => root.unmount());
    box.remove();
  }
}
