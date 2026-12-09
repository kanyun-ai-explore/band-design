import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

// 控件尺寸档：按钮的档高写成 min-height。
// 写成 height 时，插件里靠单类 `height: auto` 撑开的多行按钮（回执里的选项、长名字的依据）会输给 `.btn.sm` 的双类，
// 内容画到按钮框外。jsdom 量不了版面，这里守住规则本身。
const css = readFileSync(
  createRequire(import.meta.url).resolve("@kanyun-ai-infra/band-tokens/components.css"),
  "utf8",
);

function rule(selector: string): string {
  const at = css.indexOf(`\n${selector} {`);
  expect(at, `${selector} 规则不在 components.css 里`).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf("}", at));
}

describe("按钮的档高", () => {
  for (const [selector, size] of [
    [".btn", "md"],
    [".btn.sm", "sm"],
    [".btn.lg", "lg"],
  ] as const) {
    it(`${selector} 用 min-height 定 ${size} 档，不写死 height`, () => {
      const body = rule(selector);
      expect(body).toContain(`min-height: var(--control-h-${size})`);
      expect(body).not.toMatch(/[^-]height:/);
    });
  }
});
