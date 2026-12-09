import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import * as B from "./band-icons";
import { BAND_ICON_PATHS as P } from "./band-icons";

const require = createRequire(import.meta.url);
const css = readFileSync(require.resolve("@kanyun-ai-infra/band-tokens/components.css"), "utf8");
const svg = (name: string) =>
  readFileSync(
    require.resolve(`@kanyun-ai-infra/band-tokens/assets/instruments/${name}.svg`),
    "utf8",
  );
/** `.glyph.<kind>` 那一行的遮罩原文。 */
function mask(kind: string): string {
  const line = css.split("\n").find((l) => l.startsWith(`.glyph.${kind} {`));
  if (!line) throw new Error(`components.css 里没有 .glyph.${kind}`);
  return line;
}

describe("Band 自画图标", () => {
  it.each(Object.entries(B).filter(([k]) => k !== "BAND_ICON_PATHS"))(
    "%s 是 24 网格、跟随 currentColor 的 LucideIcon",
    (_, Icon) => {
      const html = renderToStaticMarkup(createElement(Icon as typeof B.Meter));
      expect(html).toContain('viewBox="0 0 24 24"');
      expect(html).toContain('stroke="currentColor"');
      expect(html).not.toMatch(/#[0-9a-f]{3,6}/i);
    },
  );

  it("状态符号的遮罩和组件用同一组路径", () => {
    expect(mask("needs")).toContain(P.fermata);
    expect(mask("needs")).toContain(`r='${P.fermataDot.r}'`);
    expect(mask("new")).toContain(`r='${P.newDot.r}'`);
    expect(mask("done")).toContain(P.doneCheck);
    expect(mask("failed")).toContain(P.failedMark);
    expect(mask("waiting")).toContain(`r='${P.waitingDot.r}'`);
  });

  it("乐器 SVG 和组件用同一组路径", () => {
    for (const d of P.saxophone) expect(svg("sax")).toContain(d);
    for (const d of P.trumpet) expect(svg("trumpet")).toContain(d);
    for (const d of P.violin) expect(svg("violin")).toContain(d);
    expect(svg("violin")).toContain(P.violinTransform);
  });

  it.each(["sax", "keys", "guitar", "drum", "trumpet", "violin"])(
    "乐器 %s 是 24 网格线稿，线宽 2.1、圆头",
    (name) => {
      const s = svg(name);
      expect(s).toContain('viewBox="0 0 24 24"');
      expect(s).toContain('stroke-width="2.1"');
      expect(s).toContain('stroke-linecap="round"');
    },
  );
});
