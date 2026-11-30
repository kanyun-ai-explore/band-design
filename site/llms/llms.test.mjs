// node --test 直接跑：llms 生成器是纯 TS，经 Node 的类型擦除加载（Node ≥ 22.18）。
// 前半核生成器的几条规则（去掉组件标签行、摘要、绝对化链接）；后半用仓里真实的 md 跑一遍，核输出的形状：
// llms.txt 的每个链接都有文件、侧栏的每一页都在、每页 .md 就是去标签后的原文。
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { absolutizeLinks, fileOfLink, sanitizeMarkdown, summaryOf, titleOf } from "./llms-gen.ts";
import { componentsAudience, generateDesignLlms } from "./llms.ts";
import { foundations, views } from "./sidebar.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

describe("llms 生成器", () => {
  it("去掉单独成行的组件标签与闭合标签，围栏内的不动，一行正文都不少", () => {
    const md = [
      "---",
      "title: x",
      "---",
      "# 标题",
      "",
      '<Specimen set="button" />',
      "正文一行",
      "<DesignStage>",
      "舞台里的字",
      "</DesignStage>",
      "```html",
      "<Specimen />",
      "```",
    ].join("\n");
    assert.equal(
      sanitizeMarkdown(md),
      ["# 标题", "", "正文一行", "舞台里的字", "```html", "<Specimen />", "```", ""].join("\n"),
    );
  });

  it("链接换成文件名、标题与摘要从正文取", () => {
    assert.equal(fileOfLink("/views/"), "views/index.md");
    assert.equal(fileOfLink("/views/panels"), "views/panels.md");
    assert.equal(titleOf("# 面板\n\n正文", "x"), "面板");
    assert.equal(summaryOf("# 面板\n\n[链接](a.md) 是`代码`。第二句。"), "链接 是代码。");
  });

  it("拼接文件里的站内相对链接绝对化，只改 public 的模式下其余不动", () => {
    assert.equal(
      absolutizeLinks("[a](../views/x.md) [b](#h) [c](/abs) [d](https://e.com)", "components/a.md"),
      "[a](/design/views/x.md) [b](#h) [c](/abs) [d](https://e.com)",
    );
    assert.equal(
      absolutizeLinks("[a](../views/x.md) [p](../public/y.png)", "components/a.md", "/design/", true),
      "[a](../views/x.md) [p](/design/y.png)",
    );
  });
});

describe("用仓里的 md 生成", () => {
  const out = mkdtempSync(join(tmpdir(), "llms-"));
  after(() => rmSync(out, { recursive: true, force: true }));
  const { pages } = generateDesignLlms(root, out, "/design/");
  const links = [foundations, componentsAudience(root), views].flatMap((a) =>
    a.groups.flatMap((g) => g.items.map((i) => i.link)),
  );

  it("侧栏的每一页都生成了 .md，数目对得上", () => {
    assert.equal(pages, links.length);
    for (const l of links) assert.ok(existsSync(join(out, fileOfLink(l))), l);
  });

  it("llms.txt 与 llms-full.txt 列出每一页，链接都指向生成的文件", () => {
    const txt = readFileSync(join(out, "llms.txt"), "utf8");
    assert.match(txt, /^# Band Design\n/);
    const hrefs = [...txt.matchAll(/\]\(([^)]+\.md)\)/g)].map((m) => m[1]);
    assert.ok(hrefs.length >= links.length - 1, "总览页重复时只列一次");
    // intro 里的 rules.md 是 site/public 里的静态文件，构建时由 vite 拷进 dist
    for (const h of hrefs) assert.ok(existsSync(join(out, h)) || existsSync(join(root, "site/public", h)), h);
    const full = readFileSync(join(out, "llms-full.txt"), "utf8");
    for (const l of links) assert.ok(full.includes(`<!-- 页面：${fileOfLink(l)} -->`), l);
  });

  it("components/ 下的每个 md 都有 .md 原文，components.json 的 markdown 链接不会 404", () => {
    for (const f of readdirSync(join(root, "components")).filter((x) => x.endsWith(".md")))
      assert.ok(existsSync(join(out, "components", f)), f);
  });

  it("每页 .md 不带组件标签行", () => {
    for (const l of links) {
      const body = readFileSync(join(out, fileOfLink(l)), "utf8");
      assert.ok(!/^\s*<(?:Specimen|ReactStage|DesignDemo)\b/m.test(body), l);
    }
  });
});
