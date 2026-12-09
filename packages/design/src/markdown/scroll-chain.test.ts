import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * 正文里的代码块、表格只横向滚。写成 `overscroll-behavior: contain` 会连纵向的滚动链一起截：
 * 这个框纵向没东西可滚，Chrome 照样把滚轮停在它上面，指针落在对话里的长表格上时整栏滚不动
 * （「讨论」工坊对话栏实测，打包的 Chromium 158 同样复现）。只截横向，纵向交给外面的对话栏。
 * 真浏览器里的滚轮由 tests/e2e/src/chat-wheel.e2e.ts 量；jsdom 不排版，这里钉样式规则本身。
 */
const css = readFileSync(new URL("./markdown.css", import.meta.url), "utf8");
const block = (selector: string) => {
  const at = css.indexOf(`\n${selector} {`);
  expect(at, selector).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf("}", at));
};

describe("正文横向滚动框不截纵向滚动链", () => {
  for (const selector of [
    ".band-plugin-react-markdown :where(pre)",
    ".band-plugin-react-markdown-table",
  ]) {
    it(selector, () => {
      const rule = block(selector);
      expect(rule).toMatch(/overflow-x:\s*auto/);
      expect(rule).not.toMatch(/overscroll-behavior\s*:/);
      expect(rule).toMatch(/overscroll-behavior-x:\s*contain/);
    });
  }
});
