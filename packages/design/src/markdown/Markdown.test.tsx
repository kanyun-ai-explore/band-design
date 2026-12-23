import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
// @vitest-environment jsdom
/**
 * 显示：现有行为（breaks 缺省、代码块照原文）与安全边界逐条一个用例。
 * 设计站「Markdown」页的行为表每一行对应这里的一个 `it`（用例名里写着那一行的说法）。
 */
import { cleanup, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Markdown } from "./Markdown";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const WRAP = /^<div class="band-plugin-react-markdown" data-density="[a-z]+">|<\/div>$/g;
/** 去掉外层（疏密挂点），只比正文。 */
const inner = (html: string) => html.replace(WRAP, "");
const html = (el: React.ReactElement) => inner(renderToStaticMarkup(el));

function dom(text: string, props: Partial<Parameters<typeof Markdown>[0]> = {}): HTMLElement {
  const { container } = render(<Markdown text={text} {...props} />);
  return container.firstElementChild as HTMLElement;
}

describe("显示：正文的写法", () => {
  it("默认保留 README 的软换行规则，可选 breaks 把单换行变成换行", () => {
    expect(html(<Markdown text={"甲\n乙"} />)).toBe("<p>甲\n乙</p>");
    expect(html(<Markdown text={"甲\n乙"} breaks />)).toBe("<p>甲<br/>乙</p>");
    expect(html(<Markdown text={"```\n甲\n乙\n```"} breaks />)).toBe(
      "<pre><code>甲\n乙</code></pre>",
    );
  });

  it("breaks 缺省与显式 false 相同，显式 true 才换行", () => {
    const text = "一\n二";
    expect(html(<Markdown text={text} />)).toBe(html(<Markdown text={text} breaks={false} />));
    expect(html(<Markdown text={text} breaks />)).not.toBe(html(<Markdown text={text} />));
  });

  it("标题降级：缺省降 2 级，headingOffset 可改，最深到 h6", () => {
    expect(html(<Markdown text="# 一\n\n## 二" />)).toContain("<h3>");
    expect(html(<Markdown text={"# 一"} />)).toBe("<h3>一</h3>");
    expect(html(<Markdown text={"# 一"} headingOffset={0} />)).toBe("<h1>一</h1>");
    expect(html(<Markdown text={"###### 六"} headingOffset={3} />)).toBe("<h6>六</h6>");
  });

  it("疏密：缺省 comment，document 写在外层的 data-density 上，正文不变", () => {
    expect(dom("x").getAttribute("data-density")).toBe("comment");
    cleanup();
    expect(dom("x", { density: "document" }).getAttribute("data-density")).toBe("document");
    expect(html(<Markdown text="x" density="document" />)).toBe(html(<Markdown text="x" />));
  });

  it("列表、引用、表格、行内样式照常画", () => {
    const out = html(
      <Markdown text={"- 甲\n- **乙**\n\n> 引\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n`c` ~~d~~"} />,
    );
    expect(out).toMatch(/<ul><li>.*甲.*<\/li>/);
    expect(out).toContain("<strong>乙</strong>");
    expect(out).toContain("<blockquote>");
    expect(out).toContain('<div class="band-plugin-react-markdown-table"><table>');
    expect(out).toContain("<code>c</code>");
    expect(out).toContain("<del>d</del>");
  });

  it("中文标点紧邻粗体（cjk-friendly-strong）正常加粗，不露裸星号", () => {
    expect(html(<Markdown text="**注意：**后面接字" />)).toBe("<p><strong>注意：</strong>后面接字</p>");
    expect(html(<Markdown text="中文**「关键词」**正文" />)).toBe(
      "<p>中文<strong>「关键词」</strong>正文</p>",
    );
    expect(html(<Markdown text="这是**（说明）**继续" />)).toBe(
      "<p>这是<strong>（说明）</strong>继续</p>",
    );
  });

  it("表格首行是表头（th），列对齐按 GFM 的写法落到每个格子", () => {
    const root = dom("| 名称 | 数量 | 说明 |\n| - | - | :-: |\n| 甲 | 12 | 乙 |");
    const th = [...root.querySelectorAll<HTMLElement>("thead th")];
    expect(th.map((c) => c.textContent)).toEqual(["名称", "数量", "说明"]);
    expect(th[2]?.style.textAlign).toBe("center");
    expect(th[0]?.style.textAlign).toBe("");
    const td = [...root.querySelectorAll<HTMLElement>("tbody td")];
    expect(td).toHaveLength(3);
    expect(td[2]?.style.textAlign).toBe("center");
    expect(root.querySelectorAll("tbody tr")).toHaveLength(1);
  });
});

describe("显示的安全边界", () => {
  it("1. 原始 HTML 不渲染、不执行：按原文字面显示为文本，不出 script / img / div 元素、不带 on* 属性", () => {
    const text = [
      "<script>alert(1)</script>",
      "",
      '<img src="x" onerror="alert(1)">',
      "",
      '<div onclick="alert(1)">块</div>',
      "",
      '行内 <b onmouseover="alert(1)">粗</b> 与 <img src=x onerror=alert(1)> 与 <script>alert(2)</script>',
    ].join("\n");
    const root = dom(text);
    expect(
      root.querySelector("script, img, div:not(.band-plugin-react-markdown-table), b"),
    ).toBeNull();
    for (const el of root.querySelectorAll("*"))
      for (const attr of el.getAttributeNames()) expect(attr.startsWith("on")).toBe(false);
    // html 按原文字面显示：innerHTML 里是转义后的 &lt;…&gt; 文本，
    // 真元素不会出现——未转义的裸标签必须一个都没有
    expect(root.innerHTML).not.toMatch(/<(script|img|div|b)\b/);
    expect(root.textContent).toContain("行内");
    expect(root.textContent).toContain("<script>alert(2)</script>");
  });

  const UNSAFE: readonly [string, string][] = [
    ["javascript:", "[链](javascript:alert(1))"],
    ["JavaScript: 大小写混写", "[链](JaVaScRiPt:alert(1))"],
    ["javascript: 前导空白", "[链](   javascript:alert(1))"],
    ["javascript: 十进制实体", "[链](&#106;avascript:alert(1))"],
    ["javascript: 十六进制实体", "[链](&#x6A;avascript:alert(1))"],
    ["data:", "[链](data:text/html;base64,PHNjcmlwdD4=)"],
    ["mailto:", "[链](mailto:a@example.com)"],
    ["相对路径 ./a", "[链](./a.md)"],
    ["相对路径 /a", "[链](/a)"],
    ["相对路径 a.md", "[链](a.md)"],
    ["协议相对 //x", "[链](//example.com/a)"],
    ["缺斜杠 http:x", "[链](http:example.com)"],
    ["引用式指向 javascript:", "[链][r]\n\n[r]: javascript:alert(1)"],
    ["引用式指向 data:", "[链][r]\n\n[r]: data:text/plain,hi"],
    ["引用式指向 mailto:", "[链][r]\n\n[r]: mailto:a@example.com"],
    ["引用式指向相对路径", "[链][r]\n\n[r]: ./a.md"],
    ["引用式指向协议相对", "[链][r]\n\n[r]: //example.com"],
    ["引用式没有定义", "[链][没有定义]"],
    ["自动链接 <javascript:…>", "<javascript:alert(1)>"],
    ["自动链接 <mailto:…>", "<mailto:a@example.com>"],
    ["自动链接 邮箱", "<a@example.com>"],
  ];
  it.each(UNSAFE)(
    "2. 链接只认 http(s) 绝对地址：%s 只留文字，没有 a 元素与 href",
    (_name, text) => {
      const root = dom(text);
      expect(root.querySelector("a, [href]")).toBeNull();
      expect(root.textContent?.trim()).not.toBe("");
      // 地址只作为文字出现，不进任何属性
      for (const el of root.querySelectorAll("*"))
        for (const attr of el.getAttributeNames())
          expect(el.getAttribute(attr)).not.toMatch(/javascript:|mailto:|data:/i);
    },
  );

  it("2. 协议大小写不敏感：HTTPS://、Http:// 的合法链接照常放行", () => {
    const root = dom("[大写](HTTPS://example.com/a) [混写](Http://example.com/b)");
    expect([...root.querySelectorAll("a")].map((x) => x.getAttribute("href"))).toEqual([
      "https://example.com/a",
      "http://example.com/b",
    ]);
  });

  it("2. 放行的 http / https 链接带 target=_blank 与 rel=noreferrer noopener（行内、引用式、自动链接）", () => {
    const root = dom(
      "[甲](https://example.com/a?b=1) [乙](http://example.com) [丙][r] <https://example.com/z>\n\n[r]: https://example.com/r",
    );
    const links = [...root.querySelectorAll("a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "https://example.com/a?b=1",
      "http://example.com/",
      "https://example.com/r",
      "https://example.com/z",
    ]);
    for (const a of links) {
      expect(a.getAttribute("target")).toBe("_blank");
      expect(a.getAttribute("rel")).toBe("noreferrer noopener");
    }
  });

  it("2. 裸网址在中文标点前终止（M-13）：链接止于网址，句号起是正文", () => {
    const root = dom("https://example.com。假设不对的地方，直接在那一处提意见交给我就行。");
    const links = [...root.querySelectorAll("a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["https://example.com/"]);
    expect(links[0]?.textContent).toBe("https://example.com");
    // 句号起的整句在链接外，逐字保留
    expect(
      root.textContent?.slice(-"。假设不对的地方，直接在那一处提意见交给我就行。".length),
    ).toBe("。假设不对的地方，直接在那一处提意见交给我就行。");
  });

  it("3. 图片（行内与引用式）只留替代文字：没有 img 等媒体元素，不发请求", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const ImageSpy = vi.fn();
    vi.stubGlobal("Image", ImageSpy);
    const root = dom(
      "![行内图](https://example.com/a.png) 与 ![引用图][r] 与 ![](https://example.com/空.png)\n\n[r]: https://example.com/b.png",
    );
    expect(
      root.querySelector("img, picture, source, video, audio, svg, object, embed, iframe"),
    ).toBeNull();
    expect(root.textContent).toContain("行内图");
    expect(root.textContent).toContain("引用图");
    expect(root.innerHTML).not.toMatch(/example\.com\/[ab空]/);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(ImageSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("超长代码块与表格在自己的框里横向滚，不撑破宿主（样式断言）", () => {
    const css = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "markdown.css"),
      "utf8",
    );
    const rule = (selector: string) => {
      const start = css.indexOf(`${selector} {`);
      expect(start).toBeGreaterThanOrEqual(0);
      return css.slice(start, css.indexOf("}", start));
    };
    for (const s of [
      ".band-plugin-react-markdown :where(pre)",
      ".band-plugin-react-markdown-table",
    ]) {
      expect(rule(s)).toMatch(/overflow-x:\s*auto/);
      expect(rule(s)).toMatch(/max-width:\s*100%/);
    }
    const root = dom(
      `\`\`\`\n${"长".repeat(500)}\n\`\`\`\n\n| a |\n|---|\n| ${"宽".repeat(300)} |`,
    );
    expect(root.querySelector("pre > code")).not.toBeNull();
    expect(root.querySelector(".band-plugin-react-markdown-table > table")).not.toBeNull();
  });
});
