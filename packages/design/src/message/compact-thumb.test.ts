import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// jsdom 不排版，没法量缩略图实际画多大：这里直接读规则，守住「意见卡上的紧凑缩略图不是固定正方形」。
// 圈元素的截图是很扁的长条（实测 674×49），固定 32×32 加 object-fit: cover 会居中裁成一块空白。
const css = readFileSync(new URL("./message.css", import.meta.url), "utf8");

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function ruleOf(selector: string): string {
  const at = [...css.matchAll(new RegExp(`${escapeRe(selector)} \\{`, "g"))].map((m) => m.index);
  const start = at[0];
  if (start === undefined) throw new Error(`message.css 里没有 ${selector}`);
  // 只取第一条会让文件末尾追加的同选择器旧值（后写的赢）溜过去，所以多条直接报错
  if (at.length > 1) throw new Error(`message.css 里 ${selector} 有 ${at.length} 条规则，只许一条`);
  return css.slice(start, css.indexOf("}", start));
}

describe("意见卡紧凑缩略图", () => {
  const rule = ruleOf(".band-plugin-react-atts:where([data-compact]) .band-plugin-react-atts-img");

  it("高固定、宽随图，不写死成正方形", () => {
    expect(rule).toMatch(/height:\s*32px/);
    expect(rule).toMatch(/width:\s*auto/);
  });

  it("长条图有宽度上限，裁剪从左上起算", () => {
    expect(rule).toMatch(/max-width:\s*\d+px/);
    expect(rule).toMatch(/object-position:\s*left top/);
  });
});
