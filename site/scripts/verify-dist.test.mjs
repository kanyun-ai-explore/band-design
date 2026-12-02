import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import { legacyHrefs, llmsLinks, missingFromContract, oldAddresses, verifyDist } from "./verify-dist.mjs";

const write = (root, rel, text = "") => {
  const p = join(root, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text);
};
const pages = [
  { route: "/theme", src: "foundations/index" },
  { route: "/theme/color", src: "foundations/color" },
  { route: "/pages/project", src: "views/index" },
];
/** 改过名的地址：测试只放两条，规则本身由 content-pages 的 legacyRoutes 给 */
const legacy = { "/guide": "/pages/project", "/blocks": "/pages" };
const slugs = ["button", "field"];

/** 按契约写满一份 dist；返回写过的路径，测试逐个删了看报错。 */
function fill(dist) {
  const paths = [
    "index.html",
    "404.html",
    "start/index.html",
    "components/index.html",
    "pages/index.html",
    "pages/review/index.html",
    "preview/index.html",
    "theme/tokens/index.html",
    "components/button/index.html",
    "components/field/index.html",
    "components/button.html",
    "components/field.html",
    "components/button.md",
    "components/field.md",
    "components/index.md",
    "theme/index.html",
    "theme/color/index.html",
    "pages/project/index.html",
    "foundations/index.html",
    "foundations/color.html",
    "views/index.html",
    "guide/index.html",
    "guide.html",
    "blocks/index.html",
    "blocks.html",
    "foundations/index.md",
    "foundations/color.md",
    "views/index.md",
    "llms-full.txt",
    "components.json",
    "rules.md",
    "assets/app-123.js",
  ];
  for (const p of paths) write(dist, p, "x");
  write(dist, "llms.txt", "# t\n- [按钮](components/button.md)：x\n- [构成](views/index.md)\n");
  return paths;
}

describe("verifyDist", () => {
  let tmp;
  let dist;
  const check = () =>
    missingFromContract(dist, { slugs, templateIds: ["review"], pages, legacy });
  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), "verify-dist-"));
    dist = join(tmp, "dist");
  });
  afterEach(() => rmSync(tmp, { recursive: true, force: true }));

  it("契约齐全时没有缺的", () => {
    fill(dist);
    assert.deepEqual(check(), []);
  });

  it("每个文件缺了都报出来：新路由页、旧地址、md 原文、llms、assets", () => {
    for (const rel of fill(dist)) {
      rmSync(join(dist, rel));
      assert.ok(
        check().some((m) => m.startsWith(rel.split("/")[0] === "assets" ? "assets" : rel)),
        rel,
      );
      write(dist, rel, "x");
    }
    rmSync(join(dist, "llms.txt"));
    assert.ok(check().includes("llms.txt"));
  });

  it("llms.txt 里的链接指向的 md 不在 dist 就报错", () => {
    fill(dist);
    write(dist, "llms.txt", "- [x](views/gone.md)\n");
    assert.deepEqual(check(), ["views/gone.md（llms.txt 的链接）"]);
  });

  it("assets 为空也算缺", () => {
    fill(dist);
    rmSync(join(dist, "assets"), { recursive: true });
    mkdirSync(join(dist, "assets"));
    assert.deepEqual(check(), ["assets/（空或不存在）"]);
  });

  it("旧地址 = 内容页的 <src>.html、组件页的 <slug>.html，加改过名的地址（<x>/index.html 与 <x>.html）", () => {
    assert.deepEqual(oldAddresses(slugs, pages, legacy), [
      "foundations/index.html",
      "foundations/color.html",
      "views/index.html",
      "components/button.html",
      "components/field.html",
      "guide/index.html",
      "guide.html",
      "blocks/index.html",
      "blocks.html",
    ]);
  });

  it("llmsLinks 只取 .md 链接", () => {
    assert.deepEqual(llmsLinks("- [a](x/y.md)：说明\n- [b](https://e.com)\n- [c](z.md)"), [
      "x/y.md",
      "z.md",
    ]);
  });

  it("dist 不存在、组件 md 为空时报错", () => {
    assert.throws(() => verifyDist({ dist: join(tmp, "nope") }), /vite build/);
    mkdirSync(dist);
    mkdirSync(join(tmp, "c"));
    assert.throws(() => verifyDist({ dist, componentsSrc: join(tmp, "c") }), /slug/);
  });
});

describe("legacyHrefs", () => {
  it("报出指向规则页旧路径的链接（产物 js 里引号带反斜杠的也算）", () => {
    assert.deepEqual(legacyHrefs('<a href="/band-design/foundations/color">'), ['href="/band-design/foundations/color']);
    assert.deepEqual(legacyHrefs('x=\'<a href=\\"/band-design/views/layers#a\\">\''), ['href=\\"/band-design/views/layers#a']);
  });
  it("现在的路由不算", () => {
    assert.deepEqual(legacyHrefs('<a href="/band-design/theme/color"><a href="/band-design/pages/layers">'), []);
  });
});
