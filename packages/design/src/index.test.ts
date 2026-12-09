import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CSS_ENTRIES } from "../tsup.entries";
import * as design from "./index";

describe("band-design 入口", () => {
  it("BandMark 可用（React 组件函数）", () => {
    expect(typeof design.BandMark).toBe("function");
  });

  it("Markdown 的显示、输入、摘要与预览都能从根入口取得", () => {
    for (const name of ["Markdown", "MarkdownInput", "markdownPlainText", "useMarkdownPreview"])
      expect(typeof design[name as keyof typeof design], name).toBe("function");
  });

  it("包依赖不指向 Band 内部/协议包，可独立发布与复用", () => {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
      dependencies: Record<string, string>;
      peerDependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    const allRuntimeAndDev = [
      ...Object.keys(pkg.dependencies),
      ...Object.keys(pkg.devDependencies),
    ];
    expect(allRuntimeAndDev).not.toContain("@kanyun-ai-infra/band-plugin-react");
    expect(allRuntimeAndDev).not.toContain("@kanyun-ai-infra/band-plugin-sdk");
    expect(allRuntimeAndDev).not.toContain("@kanyun-ai-infra/band-contracts");
    expect(allRuntimeAndDev).not.toContain("@kanyun-ai-infra/band-kernel");
    // 阳性：读的是真依赖表，tokens 通过 peerDependencies 声明。
    expect(pkg.dependencies).toHaveProperty("@ui-sdk/react");
    expect(pkg.peerDependencies).toHaveProperty("@kanyun-ai-infra/band-tokens");
  });

  it("sideEffects 只列注入样式的入口 JS（CSS_ENTRIES，tsup 与此共用），共享 chunk 可摇掉", () => {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
      sideEffects: string[];
    };
    const entries = CSS_ENTRIES.map((e) => `./dist/${e}.js`);
    // 阳性：入口清单非空；样式注入在入口文件顶层，列漏了会被消费方摇掉样式。
    expect(entries.length).toBeGreaterThan(0);
    expect([...pkg.sideEffects].sort()).toEqual([...entries].sort());
  });
});
