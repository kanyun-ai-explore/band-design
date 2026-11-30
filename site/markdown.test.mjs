// node --test 直接跑：markdown.ts 经 Node 的类型擦除加载。核页面样式与 copy.tsx 依赖的几处输出形态；
// 这份渲染器从 VitePress 移来（删站时），当时用仓里全部 md 的渲染结果逐字节对过旧输出，这里留形态守卫。
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createMarkdown } from "./markdown.ts";

const md = await createMarkdown("/design/");
const render = (s) => md.render(s, {});

describe("markdown 渲染", () => {
  it("标题带 id 与锚点，中文 id 原样", () => {
    assert.equal(
      render("## 状态色"),
      '<h2 id="状态色" tabindex="-1">状态色 <a class="header-anchor" href="#状态色" aria-label="Permalink to &quot;状态色&quot;">&ZeroWidthSpace;</a></h2>\n',
    );
  });

  it("表格带 tabindex", () => {
    assert.match(render("| a |\n|---|\n| b |"), /^<table tabindex="0">\n/);
  });

  it("代码块：外包 language-x、复制按钮、shiki 双主题的 pre", () => {
    const html = render("```tsx\nconst a = <B />;\n```");
    assert.match(html, /^<div class="language-tsx vp-adaptive-theme"><button title="Copy Code" class="copy"><\/button><span class="lang">tsx<\/span>/);
    assert.match(html, /<pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0" v-pre="">/);
    assert.match(html, /--shiki-light:#[0-9A-F]{6};--shiki-dark:#[0-9A-F]{6}/);
    assert.ok(!html.includes("<pre class=\"shiki shiki-themes github-light github-dark vp-code\" style"));
    assert.ok(html.includes("&#x3C;"), "尖括号转义成 shiki 的写法");
  });

  it("没写语言的围栏照样出块", () => {
    assert.match(render("```\nplain\n```"), /^<div class="language- vp-adaptive-theme">/);
  });

  it("站内 .md 链接渲染成 .html，外链新窗口，绝对路径加 base", () => {
    assert.match(render("[a](./x.md)"), /href="\.\/x\.html"/);
    assert.match(render("[a](../views/index.md#h)"), /href="\.\/\.\.\/views\/#h"/);
    assert.match(render("[a](https://e.com)"), /href="https:\/\/e\.com" target="_blank" rel="noreferrer"/);
    assert.match(render("[a](/components/)"), /href="\/design\/components\/"/);
    assert.match(render("[a](#h)"), /href="#h"/);
  });

  it("文本里已写的实体不二次转义", () => {
    assert.equal(render("a &lt;b&gt; &amp; c"), "<p>a &lt;b&gt; &amp; c</p>\n");
  });
});
