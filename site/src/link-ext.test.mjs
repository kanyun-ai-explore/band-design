// `.link.ext` 的 ↗ 是装饰：伪元素 content 带空替代文本，不进可访问名称。
// 无浏览器的静态判据；读屏名的实测读数（Accessibility.getFullAXTree：「打开文档」，去掉替代文本则变「打开文档 ↗」）写在 PR 里。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, it } from "node:test";

// 读 npm 上 band-tokens 发布的 components.css（拆仓后不再读 Band 仓源码）
const css = readFileSync(
  createRequire(import.meta.url).resolve("@kanyun-ai-infra/band-tokens/components.css"),
  "utf8",
);
const doc = readFileSync(new URL("../../components/link.md", import.meta.url), "utf8");

/**
 * 顺序读出所有作用在 `.link.ext::after` 上的 content 声明（含后面再追加的同选择器覆盖规则，注释先去掉）。
 * 承重项是顺序：最后生效的一条必须带空替代文本，前面有一条不带替代文本的回退。
 */
function extContentDecls(source) {
  const decls = [];
  for (const m of source.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const hit = m[1].split(",").some((sel) => /::after\s*$/.test(sel.trim()) && /\.ext\b/.test(sel));
    if (!hit) continue;
    for (const d of m[2].matchAll(/(?:^|;)\s*content\s*:\s*([^;]+)/g)) decls.push(d[1].trim());
  }
  return decls;
}
const FALLBACK = '"↗"';
const ALT_EMPTY = '"↗" / ""';
/** 合格返回 null，否则返回原因。 */
function extProblem(source) {
  const decls = extContentDecls(source);
  if (decls.length === 0) return "找不到 .link.ext::after 的 content";
  if (decls[decls.length - 1] !== ALT_EMPTY) return `最后生效的 content 是 ${decls[decls.length - 1]}，不带空替代文本`;
  if (!decls.slice(0, -1).includes(FALLBACK)) return "缺不带替代文本的回退声明（旧引擎会整个丢掉箭头）";
  return null;
}

describe(".link.ext 的箭头不进可访问名称", () => {
  it('发布的 components.css：回退声明在前，最后生效的是 content: "↗" / ""', () => {
    assert.equal(extProblem(css), null);
  });
  // 变异自测：每种坏样子都必须被判红
  it("变异：顺序反转要红", () => {
    const bad = '.link.ext::after { content: "↗" / ""; content: "↗"; margin-left: 2px; }';
    assert.match(extProblem(bad) ?? "", /不带空替代文本/);
  });
  it("变异：后面再追加一条同选择器覆盖规则要红", () => {
    assert.match(extProblem(css + '\n.link.ext::after { content: "↗"; }\n') ?? "", /不带空替代文本/);
    assert.match(extProblem(css + '\n.link.ext::after { content: "→"; }\n') ?? "", /不带空替代文本/);
  });
  it('变异：去掉 / "" 只留普通 content 要红', () => {
    assert.match(extProblem('.link.ext::after { content: "↗"; }') ?? "", /不带空替代文本/);
  });
  it("变异：去掉回退声明只留 / \"\" 要红", () => {
    assert.match(extProblem('.link.ext::after { content: "↗" / ""; }') ?? "", /缺不带替代文本的回退/);
  });
  it("样子不变时不误伤：写在注释里的覆盖、别的选择器的 content 不算", () => {
    assert.equal(extProblem(css + '\n/* .link.ext::after { content: "↗"; } */\n.link::after { content: "x"; }\n'), null);
  });
  it("link.md 的说法与 CSS 一致：箭头读屏念不到", () => {
    assert.match(doc, /content: "↗" \/ ""/);
    assert.ok(!doc.includes("箭头是伪元素，读屏念不到"));
  });
});
