/** file-card.css 的几条不变量：与稿一致的几何、只用节拍表的时长、减少动态。 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("./file-card.css", import.meta.url), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);

describe("file-card.css", () => {
  it("纸 5:6、文件夹 168 × 214.5，与稿同几何", () => {
    expect(css).toMatch(/\.band-fc-file \{[^}]*aspect-ratio: 5 \/ 6/);
    expect(css).toMatch(/\.band-fc-folder \{[^}]*aspect-ratio: 168 \/ 214\.5/);
  });

  it("只给卡片自己的骨架设块级，调用方塞进来的行内元素不动", () => {
    expect(css).not.toMatch(/\.band-fc span\s*[,{]/);
    expect(css).toMatch(/\.band-fc span\[class\*="band-fc-"\] \{[^}]*display: block/);
  });

  it("悬停效果只在能悬停的设备上：:hover 规则都在 (hover: hover) 里", () => {
    const outside = css.replace(/@media \(hover: hover\) \{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g, "");
    expect(outside).not.toMatch(/:hover/);
  });

  it("选中且拿到键盘焦点时，焦点圈不被选中圈盖掉；暗色不写死十六进制", () => {
    expect(css).toMatch(
      /\.band-fc\.is-picked:focus-visible \.band-fc-ring \{[^}]*var\(--focus-ring\)/,
    );
    // 压暗带上的白字不随主题变，可以写死；面的颜色要跟 token 走
    expect(css).not.toMatch(/--band-fc-[a-z-]+:\s*#/);
  });

  it("细线走 --hairline（1 倍屏 1px、高分屏 .5px），不写死 .5px；静态预览不像能点", () => {
    expect(css).not.toMatch(/\s\.5px (?:solid|var)/);
    expect(css).toMatch(/\.band-fc\[role="img"\] \{[^}]*cursor: default/);
    expect(css).not.toMatch(/\.band-fc:active/);
  });

  it("状态签太长时截断，不压住纸顶标题", () => {
    expect(css).toMatch(/\.band-fc-state \{[^}]*max-width:[^}]*text-overflow: ellipsis/);
  });

  it("文件夹里纸顶的标题是块级才收得住省略号（<b> 默认行内，text-overflow 不生效）", () => {
    expect(css).toMatch(/\.band-fc-fpaper-t \{[^}]*display: block[^}]*text-overflow: ellipsis/);
  });

  it("前片不用 backdrop-filter", () => {
    expect(css).not.toMatch(/backdrop-filter/);
  });

  it("时长只用节拍表，减少动态下全部立即切换", () => {
    const timing = css.match(/(?:transition|animation)[a-z-]*:[^;]*/g) ?? [];
    expect(timing.length).toBeGreaterThan(0);
    for (const decl of timing) expect(decl).not.toMatch(/\d(?:ms|s)\b/);
    expect(css).toMatch(/prefers-reduced-motion: reduce/);
  });
});
