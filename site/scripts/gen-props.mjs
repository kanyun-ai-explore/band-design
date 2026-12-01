/**
 * 生成设计站组件详情页的 props 表：读 npm 上 `band-design` 发布的类型声明，根入口（站点与文档只从它引，不写子路径）
 * 里每个大写开头的函数组件导出，用 TypeScript 编译器 API 取 props 参数类型的各属性，写入
 * `site/src/props.generated.json`：{ 组件名: [{ name, type, optional, default, description }] }。
 *
 * 缺省值取自 JSDoc `@default`，没有则取组件函数参数解构里的初始值（.d.ts 里一般不带，所以多半只剩 `@default`），
 * 都没有写 null；说明取自属性的 JSDoc 正文。
 * 输出按名排序、保持稳定，重跑无 diff（类型列里相邻的字符串字面量联合按字母序打印，不代表推荐顺序，见 union-order.mjs）。组件的 props 或注释变了就重跑并提交产物。
 *
 * registry 里每个条目的 `exports` 都要在 `band-design` 根入口里导出，缺了直接报错。
 *
 * 跑法：`pnpm site:props`，或 `node site/scripts/gen-props.mjs`。升级 band-design 后重跑。
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ENTRIES, IMPORT_FROM } from "../src/registry.ts";
import { sortLiteralUnions } from "./union-order.mjs";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const here = dirname(fileURLToPath(import.meta.url));
// 包只给 import 条件，用 import.meta.resolve 取到 dist/index.js，再换成旁边的 .d.ts。
const entries = [fileURLToPath(import.meta.resolve(IMPORT_FROM)).replace(/\.js$/, ".d.ts")];
const out = resolve(here, "../src/props.generated.json");

const program = ts.createProgram(entries, {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  strict: true,
  skipLibCheck: true,
  noEmit: true,
});
const checker = program.getTypeChecker();
const sources = entries.map((entry) => {
  const source = program.getSourceFile(entry);
  if (!source) throw new Error(`读不到入口：${entry}`);
  const moduleSymbol = checker.getSymbolAtLocation(source);
  if (!moduleSymbol) throw new Error(`入口不是模块：${entry}`);
  return { source, moduleSymbol };
});

const MAX_TYPE = 80;
const clip = (s) => (s.length > MAX_TYPE ? `${s.slice(0, MAX_TYPE - 1)}…` : s);

function resolveAlias(sym) {
  return sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
}

/** 组件函数的第一个参数节点（函数声明、箭头函数、函数表达式） */
function firstParamNode(sym) {
  for (const d of sym.declarations ?? []) {
    let fn = null;
    if (ts.isFunctionLike(d)) fn = d;
    else if (ts.isVariableDeclaration(d) && d.initializer) {
      let init = d.initializer;
      // memo(fn) / forwardRef(fn) 之类包一层的取其第一个函数实参
      if (ts.isCallExpression(init))
        init = init.arguments.find((a) => ts.isFunctionLike(a)) ?? init;
      if (ts.isFunctionLike(init)) fn = init;
    }
    if (fn) return fn.parameters[0] ?? null;
  }
  return null;
}

/** 参数解构里的缺省值：{ a = 1, b: c = 2 } -> { a: "1", b: "2" } */
function destructuredDefaults(param) {
  const map = new Map();
  if (!param || !ts.isObjectBindingPattern(param.name)) return map;
  for (const el of param.name.elements) {
    if (!el.initializer) continue;
    const key = el.propertyName ?? el.name;
    if (ts.isIdentifier(key) || ts.isStringLiteral(key))
      map.set(key.text, el.initializer.getText());
  }
  return map;
}

const clean = (s) => s.replace(/\s+/g, " ").trim();

/**
 * 说明里的审批署名（「，<署名> 2026-11-27 批」这类）是源码里的内部记录，不进公开站点：生成时去掉。
 * band 仓已在源头删，这里兜住 npm 上还带着署名的旧版本；去掉后还剩「日期 + 批」或稿链接就直接报错，
 * 让新的署名在生成时被拦下，而不是等 Pages 的公开内容检查。
 */
const APPROVAL_NOTE = /[，,]\s*[A-Za-z][\w-]*\s+\d{4}-\d{2}-\d{2}(?:\s+[\dx:]+)?\s*批?(?=[）)])/g;
const LEFTOVER = /\d{4}-\d{2}-\d{2}(?:\s+[\dx:]+)?\s*批|claude\.ai\/artifact\//;
function describe(s, where) {
  const text = clean(s).replace(APPROVAL_NOTE, "");
  if (LEFTOVER.test(text)) throw new Error(`${where} 的说明里有审批署名或稿链接，先在 band 仓源头删：${text}`);
  return text;
}

const result = {};
/** 根入口导出的全部名字（含小写的函数与 hook），registry 核对用 */
const exported = new Set();
for (const { source, moduleSymbol } of sources)
  for (const exp of checker.getExportsOfModule(moduleSymbol)) {
    const name = exp.getName();
    exported.add(name);
    if (!/^[A-Z]/.test(name)) continue;
    const sym = resolveAlias(exp);
    // 纯类型导出（ToastItem、ComboboxItem 等）与常量（INSTRUMENTS）不是组件
    if (!(sym.flags & (ts.SymbolFlags.Function | ts.SymbolFlags.Variable))) continue;
    const type = checker.getTypeOfSymbolAtLocation(sym, source);
    const sig = type.getCallSignatures()[0];
    if (!sig) continue;
    const paramSym = sig.getParameters()[0];
    const defaults = destructuredDefaults(firstParamNode(sym));
    const rows = [];
    if (paramSym) {
      const propsType = checker.getTypeOfSymbolAtLocation(paramSym, source);
      for (const p of checker.getPropertiesOfType(propsType)) {
        // 继承来的原生 DOM / SVG 属性（声明在 @types/react 里，如 Icon 的 SVGProps）不进表，页面上一句「其余原生属性透传」交代
        if (p.declarations?.every((d) => /[\\/]@types[\\/]react[\\/]/.test(d.getSourceFile().fileName))) continue;
        const optional = (p.flags & ts.SymbolFlags.Optional) !== 0;
        const pType = checker.getTypeOfSymbolAtLocation(p, source);
        // 可选属性的类型里 checker 会补 `| undefined`，表里已有「可选」列，去掉免噪
        // 纯字符串字面量联合的成员顺序归一（TS 按类型 id 打印，随构建状态漂；见 union-order.mjs）
        const typeText = sortLiteralUnions(
          checker
            .typeToString(pType, undefined, ts.TypeFormatFlags.NoTruncation)
            .replace(/ \| undefined$/, ""),
        );
        const tag = p.getJsDocTags(checker).find((t) => t.name === "default");
        const tagText = tag ? clean(ts.displayPartsToString(tag.text)) : "";
        rows.push({
          name: p.getName(),
          type: clip(
            optional
              ? typeText
              : sortLiteralUnions(
                  checker.typeToString(pType, undefined, ts.TypeFormatFlags.NoTruncation),
                ),
          ),
          optional,
          default: tagText || defaults.get(p.getName()) || null,
          description: describe(ts.displayPartsToString(p.getDocumentationComment(checker)), `${name}.${p.getName()}`),
        });
      }
    }
    result[name] = rows;
  }

const wrong = ENTRIES.flatMap((e) =>
  (e.exports ?? []).filter((n) => !exported.has(n)).map((n) => `${e.slug}: ${IMPORT_FROM} 没有导出 ${n}`),
);
if (wrong.length) {
  console.error(`registry 的 exports 在 ${IMPORT_FROM} 根入口里找不到：\n${wrong.join("\n")}`);
  process.exit(1);
}

const sorted = Object.fromEntries(
  Object.keys(result)
    .sort()
    .map((k) => [k, result[k]]),
);
const text = `${JSON.stringify(sorted, null, 2)}\n`;
// --check：只比对不写（package.json 的 check 跑它），组件包改了 props 却没重跑生成就判红
if (process.argv.includes("--check")) {
  const now = existsSync(out) ? readFileSync(out, "utf8") : "";
  if (now !== text) {
    console.error(
      "props.generated.json 过期：band-design 的组件 props 变了，跑 pnpm site:props 重新生成并提交",
    );
    process.exit(1);
  }
  console.log(`props.generated.json 与源码一致（${Object.keys(sorted).length} 个组件）`);
  process.exit(0);
}
writeFileSync(out, text);
console.log(`props.generated.json：${Object.keys(sorted).length} 个组件`);
for (const [k, v] of Object.entries(sorted)) console.log(`  ${k}: ${v.length}`);
