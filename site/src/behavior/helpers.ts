import { SPECIMENS, type SpecimenName } from "../specimens";

/**
 * 变异自测：`BEHAVIOR_MUTANT=div pnpm test:behavior` 把示例里的原生 `<button>`、`<input>`、`<select>`、`<textarea>`
 * 全换成 `<div>`（类名与属性不动），模拟「有人为了好看把按钮改成 div」。换了以后每个页面的行为用例都该变红。
 */
function mutate(html: string): string {
  if (process.env.BEHAVIOR_MUTANT !== "div") return html;
  return html
    .replace(/<(button|input|select|textarea)\b([^>]*?)\/?>/g, "<div$2>")
    .replace(/<\/(button|select|textarea)>/g, "</div>");
}

/** 取组件页上某一行示例的 HTML（就是页面上渲染的那一份）。 */
export function specimenHtml(set: SpecimenName, row: string): string {
  const hit = SPECIMENS[set].rows.find((r) => r.name === row);
  if (!hit) throw new Error(`${set} 没有「${row}」这一行示例`);
  return mutate(hit.html);
}

/** 挂到 document.body 上并返回容器；每个用例结束由 `cleanup` 清掉。 */
const mounted: HTMLElement[] = [];
export function mount(html: string): HTMLElement {
  const box = document.createElement("div");
  box.innerHTML = html;
  document.body.append(box);
  mounted.push(box);
  return box;
}
export function cleanup(): void {
  for (const b of mounted.splice(0)) b.remove();
  document.body.innerHTML = "";
}

/** 取数组第 i 项，没有就报错（开着 noUncheckedIndexedAccess 时省得到处断言）。 */
export function nth<T>(xs: readonly T[], i: number): T {
  const x = xs[i];
  if (x === undefined) throw new Error(`第 ${i} 项不存在`);
  return x;
}
