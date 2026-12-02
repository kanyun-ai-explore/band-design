import assert from "node:assert/strict";
import { test } from "node:test";
import { compare, count, declHits } from "./check-style-literals.mjs";

test("颜色：十六进制与 rgb/hsl 字面值都算，var() 不算", () => {
  assert.equal(declHits("color", "#fff").color, 1);
  assert.equal(declHits("box-shadow", "0 1px 2px rgba(22, 28, 45, 0.12)").color, 1);
  assert.equal(declHits("background", "hsl(210 20% 50%)").color, 1);
  assert.equal(declHits("color", "var(--ink)").color, 0);
  assert.equal(declHits("--sheet-shadow", "rgba(0, 0, 0, 0.035)").color, 1);
});

test("字号：font-size 与 font 简写里的 px/rem 算，令牌不算", () => {
  assert.equal(declHits("font-size", "13px").font, 1);
  assert.equal(declHits("font", "600 12px/18px var(--font)").font, 2);
  assert.equal(declHits("font-size", "var(--fs-ui)").font, 0);
  assert.equal(declHits("font-size", ".92em").font, 0);
});

test("间距与圆角：px 数值算，0 不算，令牌不算", () => {
  assert.equal(declHits("padding", "0 12px").space, 1);
  assert.equal(declHits("margin", "0").space, 0);
  assert.equal(declHits("gap", "var(--space-3)").space, 0);
  assert.equal(declHits("top", "10px").space, 1);
  assert.equal(declHits("border-radius", "999px").radius, 1);
  assert.equal(declHits("border-radius", "var(--r-lg)").radius, 0);
  assert.equal(declHits("border-top-left-radius", "4px").radius, 1);
  // 宽高不在这四类里
  assert.equal(declHits("width", "12px").space, 0);
});

test("注释和选择器里的冒号不算；跨行的值照样数", () => {
  const css = `/* color: #fff; padding: 4px */
.a:hover { color: #000; }
@media (max-width: 600px) {
  .b { box-shadow:
    0 0 0 1px #111,
    0 2px 4px rgba(0, 0, 0, 0.1); }
}`;
  const { totals, where } = count(css);
  assert.deepEqual(totals, { color: 3, font: 0, space: 0, radius: 0 });
  assert.equal(where[0].line, 2);
  assert.equal(where[1].line, 4);
});

test("对照基线：多了判红，少了也要更新基线", () => {
  const base = { "a.css": { color: 2, font: 0, space: 0, radius: 0 } };
  assert.deepEqual(compare({ "a.css": { color: 2, font: 0, space: 0, radius: 0 } }, base), []);
  const up = compare({ "a.css": { color: 3, font: 0, space: 0, radius: 0 } }, base);
  assert.equal(up.length, 1);
  assert.equal(up[0].up, true);
  const down = compare({}, base);
  assert.equal(down[0].up, false);
  const added = compare({ "b.css": { color: 0, font: 1, space: 0, radius: 0 } }, {});
  assert.equal(added[0].up, true);
});

test("负数也算：-8px 是间距字面值，标识符里的数字不算", () => {
  assert.equal(declHits("margin-left", "-8px").space, 1);
  assert.equal(declHits("top", "-2px").space, 1);
  assert.equal(declHits("margin", "0 -0px").space, 0);
  assert.equal(declHits("padding", "var(--a-8px)").space, 0);
});

test("选择器不是声明：@media 里紧跟 { 的 a:has(#abc) 不算颜色", () => {
  const css = `@media (min-width: 600px) { a:has(#abc) { color: var(--ink); } }
a:hover{color:#fff}`;
  assert.deepEqual(count(css).totals, { color: 1, font: 0, space: 0, radius: 0 });
  assert.equal(count(css).where[0].line, 2);
});

test("值里带花括号的自定义属性仍是一条声明，里面的颜色照算", () => {
  const css = `.a { --theme: #fff { nested: var(--ink) }; color: var(--ink); }`;
  assert.equal(count(css).totals.color, 1);
});
