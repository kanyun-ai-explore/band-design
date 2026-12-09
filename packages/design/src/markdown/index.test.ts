/**
 * 公开面：`./markdown` 子路径导出的四个名字，类型里不带 mdast / micromark 的名字（它们是实现，名字进 d.ts 就成了协议面）。
 * 用 TypeScript 编译器按导出逐个取类型文字，不依赖先 build；阳性对照用 `parse.ts` 的 `parseMarkdown`（返回 mdast 的 Root）
 * 证明这个探针真的认得出 mdast。
 */
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = resolve(HERE, "../..");

function exportedTypeTexts(entry: string): Map<string, string> {
  const cfg = ts.readConfigFile(resolve(PKG, "tsconfig.json"), ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(cfg.config, ts.sys, PKG);
  const program = ts.createProgram([entry], { ...parsed.options, noEmit: true });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(entry);
  if (!source) throw new Error(`读不到 ${entry}`);
  const mod = checker.getSymbolAtLocation(source);
  if (!mod) throw new Error("入口不是模块");
  const out = new Map<string, string>();
  const flags = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseFullyQualifiedType;
  for (const exp of checker.getExportsOfModule(mod)) {
    const sym = exp.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp;
    const type =
      sym.flags & ts.SymbolFlags.Type && !(sym.flags & ts.SymbolFlags.Value)
        ? checker.getDeclaredTypeOfSymbol(sym)
        : checker.getTypeOfSymbolAtLocation(sym, source);
    // 签名的参数与返回类型一并展开：函数类型的文字里已经含它们；接口类型再把每个属性展开一层
    let text = checker.typeToString(type, undefined, flags);
    for (const p of checker.getPropertiesOfType(type))
      text += ` ${checker.typeToString(checker.getTypeOfSymbolAtLocation(p, source), undefined, flags)}`;
    for (const sig of type.getCallSignatures()) {
      text += ` ${checker.signatureToString(sig, undefined, flags)}`;
      for (const param of sig.getParameters())
        text += ` ${checker.typeToString(checker.getTypeOfSymbolAtLocation(param, source), undefined, flags)}`;
    }
    out.set(exp.getName(), text);
  }
  return out;
}

const LEAK = /mdast|micromark|\bRoot\b|\bNodes\b|unist/;

describe("./markdown 的公开面", () => {
  const exports = exportedTypeTexts(resolve(HERE, "index.ts"));

  it("导出四个名字（加上宿主要用的类型），不多不少", () => {
    expect([...exports.keys()].sort()).toEqual([
      "Markdown",
      "MarkdownInput",
      "MarkdownPreview",
      "UseMarkdownPreviewOptions",
      "markdownPlainText",
      "useMarkdownPreview",
    ]);
  });

  it("所有导出的类型文字里没有 mdast / micromark 的名字", () => {
    for (const [name, text] of exports)
      expect({ name, leak: LEAK.test(text) }).toEqual({ name, leak: false });
  });

  it("探针认得出泄漏：对照 parse.ts 的 parseMarkdown（返回 mdast 的 Root）一定命中", () => {
    const control = exportedTypeTexts(resolve(HERE, "parse.ts")).get("parseMarkdown") ?? "";
    expect(control).toMatch(LEAK);
  });
});
