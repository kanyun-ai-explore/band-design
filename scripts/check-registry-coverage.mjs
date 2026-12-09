#!/usr/bin/env node
// check:registry：防止 band-design 新增组件导出却漏登设计站（site/src/registry.ts + components/<slug>.md）。
//
// 做法：用 TypeScript 编译器 API 读取 band-design 根入口（dist/index.d.ts）所有大写开头的函数组件导出，
// 与 site/src/registry.ts 的 exports 和 site/src/registry-ignored.json（exempt + backlog）核对：
// - 新增了不在 registry.ts、exempt、backlog 里的组件导出 -> 退出 1（补文档页，或在 exempt 说明豁免理由）；
// - backlog 里的条目已登记到 registry.ts 或已不再导出 -> 退出 1（跑 --update 收窄 backlog）；
// - exempt 里的条目已登记到 registry.ts 或已不再导出 -> 退出 1（保持名单干净）。
//
// 用法：node scripts/check-registry-coverage.mjs [--update]
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ENTRIES, IMPORT_FROM } from "../site/src/registry.ts";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const IGNORED_PATH = resolve(root, "site/src/registry-ignored.json");

/** 从 band-design 根入口的 .d.ts 抽出所有大写开头的函数组件导出名（排纯类型与非函数常量）。 */
export function extractComponentExports(dtsPath) {
  const program = ts.createProgram([dtsPath], {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
  });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(dtsPath);
  if (!source) throw new Error(`读不到入口声明：${dtsPath}`);
  const moduleSymbol = checker.getSymbolAtLocation(source);
  if (!moduleSymbol) throw new Error(`入口声明不是模块：${dtsPath}`);

  const components = [];
  for (const exp of checker.getExportsOfModule(moduleSymbol)) {
    const name = exp.getName();
    if (!/^[A-Z]/.test(name)) continue;
    const sym = exp.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp;
    if (!(sym.flags & (ts.SymbolFlags.Function | ts.SymbolFlags.Variable))) continue;
    const type = checker.getTypeOfSymbolAtLocation(sym, source);
    if (!type.getCallSignatures().length) continue;
    components.push(name);
  }
  return components.sort();
}

/** 纯检查函数，返回错误列表。 */
export function checkCoverage({ exportedComponents, registered, ignored }) {
  const exportedSet = new Set(exportedComponents);
  const registeredSet = new Set(registered);
  const exempt = ignored?.exempt ?? {};
  const backlog = ignored?.backlog ?? [];
  const exemptSet = new Set(Object.keys(exempt));
  const backlogSet = new Set(backlog);
  const errors = [];

  for (const name of exportedComponents) {
    if (!registeredSet.has(name) && !exemptSet.has(name) && !backlogSet.has(name)) {
      errors.push(
        `新增组件导出 ${name} 未登记：请补写 components/<slug>.md 并登记到 site/src/registry.ts，或在 site/src/registry-ignored.json 的 exempt 说明豁免理由`,
      );
    }
  }

  for (const [name, reason] of Object.entries(exempt)) {
    if (typeof reason !== "string" || !reason.trim()) {
      errors.push(`registry-ignored.json exempt["${name}"] 必须写明豁免理由`);
    }
    if (registeredSet.has(name)) {
      errors.push(`${name} 已在 site/src/registry.ts 登记，请从 exempt 移除`);
    } else if (!exportedSet.has(name)) {
      errors.push(`exempt 中的 ${name} 已不再由 ${IMPORT_FROM} 导出，请移除`);
    }
  }

  for (const name of backlog) {
    if (exemptSet.has(name)) {
      errors.push(`${name} 同时出现在 exempt 与 backlog 中，请去重`);
    } else if (registeredSet.has(name)) {
      errors.push(
        `${name} 已在 site/src/registry.ts 登记，请运行 node scripts/check-registry-coverage.mjs --update 收窄 backlog`,
      );
    } else if (!exportedSet.has(name)) {
      errors.push(
        `backlog 中的 ${name} 已不再由 ${IMPORT_FROM} 导出，请运行 node scripts/check-registry-coverage.mjs --update 清理`,
      );
    }
  }

  const sortedBacklog = [...backlogSet].sort();
  if (backlog.length !== sortedBacklog.length || backlog.some((v, i) => v !== sortedBacklog[i])) {
    errors.push(
      "registry-ignored.json 的 backlog 未按字母序去重排列，请运行 node scripts/check-registry-coverage.mjs --update",
    );
  }

  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dtsPath = fileURLToPath(import.meta.resolve(IMPORT_FROM)).replace(/\.js$/, ".d.ts");
  const exportedComponents = extractComponentExports(dtsPath);
  const registered = ENTRIES.flatMap((e) => e.exports ?? []);
  const ignored = JSON.parse(readFileSync(IGNORED_PATH, "utf8"));

  if (process.argv.includes("--update")) {
    const exportedSet = new Set(exportedComponents);
    const registeredSet = new Set(registered);
    const exempt = ignored.exempt ?? {};
    const exemptSet = new Set(Object.keys(exempt));
    // --update 只收窄已登记或已删除的 backlog 项，不自动把新组件塞进 backlog
    const nextBacklog = [...new Set(ignored.backlog ?? [])]
      .filter((name) => exportedSet.has(name) && !registeredSet.has(name) && !exemptSet.has(name))
      .sort();
    const next = { exempt, backlog: nextBacklog };
    writeFileSync(IGNORED_PATH, `${JSON.stringify(next, null, 2)}\n`);
    console.log(
      `check:registry：已更新 site/src/registry-ignored.json（exempt ${Object.keys(exempt).length}，backlog ${nextBacklog.length}）`,
    );
  }

  const freshIgnored = JSON.parse(readFileSync(IGNORED_PATH, "utf8"));
  const errors = checkCoverage({ exportedComponents, registered, ignored: freshIgnored });
  if (errors.length > 0) {
    console.error(`check:registry：${errors.length} 处问题：`);
    for (const e of errors) console.error(`  ✗ ${e}`);
    process.exit(1);
  }
  const covered = exportedComponents.filter((n) => registered.includes(n)).length;
  console.log(
    `✓ check:registry：${exportedComponents.length} 个组件导出（已登记 ${covered}，豁免 ${Object.keys(freshIgnored.exempt ?? {}).length}，待补文档 ${freshIgnored.backlog?.length ?? 0}）`,
  );
}
