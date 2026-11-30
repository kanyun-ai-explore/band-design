// 守卫：各页都要有「## 行为」节；表里每个「测试」列的用例名（可以是标题的一段）都要在 <页>.test.tsx 的 it("…") 标题里找到，
// 且每条用例都被表里某一行引到。删掉一节、改了用例标题而不改表，这里变红。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const PAGES = [
  "button",
  "field",
  "seg",
  "tabs",
  "checkbox",
  "radio",
  "switch",
  "popover",
  "thread",
  "select",
  "chip",
  "pin",
  "queue",
  "rows",
  "composer",
  "person-picker",
  "error-note",
  "workshop-emblem",
];
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

for (const slug of PAGES) {
  test(`${slug}：行为节与测试一一对应`, () => {
    const md = read(`../../../components/${slug}.md`);
    assert.ok(md.includes("\n## 行为\n"), `${slug}.md 缺「## 行为」`);
    const section = md.split("\n## 行为\n")[1].split("\n## ")[0];
    const names = [...section.matchAll(/\|\s*「(.*)」\s*\|\s*$/gm)].map((m) => m[1]);
    const titles = [...read(`./${slug}.test.tsx`).matchAll(/\bit\("([^"]+)"/g)].map((m) => m[1]);
    assert.ok(names.length > 0, "行为表里没有用例名");
    for (const n of names) assert.ok(titles.some((t) => t.includes(n)), `表里的「${n}」在测试里找不到`);
    for (const t of titles) assert.ok(names.some((n) => t.includes(n)), `用例「${t}」没有表里的行引它`);
  });
}
