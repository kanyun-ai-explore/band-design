// 预览台单独切深色时，组合令牌（值里带 var()）要在台子自己的 --panel / --accent 上重新替换。
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { describe, it } from "node:test";
import { stageThemeCss, tokenNames, tokenNamesModule } from "../stage-theme.ts";

const darkBlock = () => {
  const css = stageThemeCss();
  const at = css.indexOf('.ds-stage[data-theme="dark"]');
  assert.ok(at >= 0);
  return css.slice(at);
};

describe("stageThemeCss：深色台补组合令牌", () => {
  it("--focus-ring 出现在深色台里，值仍是 var() 引用", () => {
    assert.match(
      darkBlock(),
      /--focus-ring:\s*0 0 0 2px var\(--panel\), 0 0 0 3\.5px var\(--accent\);/,
    );
  });
  it("深色块自己重写的 --shadow-float 不被基础块的值盖掉", () => {
    const dark = darkBlock();
    assert.equal((dark.match(/--shadow-float:/g) ?? []).length, 1);
    assert.match(dark, /--shadow-float:[^;]*rgba\(0, 0, 0, \.35\)/);
  });
});

describe("tokenNames：主题页的名单", () => {
  it("覆盖全部令牌（含新补的），都是裸名字", () => {
    const names = tokenNames();
    assert.ok(names.length >= 105);
    for (const n of ["space-1", "focus-ring", "layer-toast", "ease-exit", "control-h-md"]) {
      assert.ok(names.includes(n), n);
    }
    assert.ok(names.every((n) => /^[a-z0-9-]+$/.test(n)));
  });
  it("交给页面的模块源码里没有 tokens.css 的注释（含内部称呼）", () => {
    const src = tokenNamesModule();
    assert.ok(!src.includes("/*") && !src.includes("*/"));
    // 内部称呼按片段写、运行时拼：本文件随仓公开
    for (const w of ["card-", ["band", "/lead"].join(""), ["docs", "/design"].join(""), "packages/"]) {
      assert.ok(!src.includes(w), w);
    }
  });
  it("site/src 下没有任何源码 ?raw 导入 tokens.css（原文会随打包进公开产物）", () => {
    const dir = new URL("./", import.meta.url);
    const files = readdirSync(dir, { recursive: true, withFileTypes: false })
      .map(String)
      .filter((f) => /\.(tsx?|jsx?|mjs|css)$/.test(f) && !f.endsWith(".test.mjs"));
    assert.ok(files.length > 10);
    for (const f of files) {
      const src = readFileSync(new URL(f, dir), "utf8");
      assert.ok(!/tokens\.css\?raw/.test(src), f);
    }
    assert.ok(
      readFileSync(new URL("./pages/theme.tsx", dir), "utf8").includes("virtual:token-names"),
    );
  });
});
