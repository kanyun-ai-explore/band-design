import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

/** npm 上 `@kanyun-ai-infra/band-tokens` 发布的 tokens.css（发布时已去掉注释，下面仍按有注释处理）。 */
export const TOKENS_FILE = createRequire(import.meta.url).resolve(
  "@kanyun-ai-infra/band-tokens/tokens.css",
);

/** tokens.css 里顶层 `:root {…}` 是浅色，`:root[data-theme="dark"] {…}` 是深色；各抄到预览台上。 */
export function stageThemeCss(): string {
  const css = readFileSync(TOKENS_FILE, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const light: string[] = [];
  const dark: string[] = [];
  let depth = 0;
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open < 0) break;
    const selector = css.slice(i, open).trim();
    if (selector.startsWith("@")) {
      // @media 整块跳过：深色的媒体查询版与 data-theme 版值相同，取后者即可
      depth = 1;
      let j = open + 1;
      while (j < css.length && depth > 0) {
        if (css[j] === "{") depth++;
        else if (css[j] === "}") depth--;
        j++;
      }
      i = j;
      continue;
    }
    const close = css.indexOf("}", open);
    const body = css.slice(open + 1, close).trim();
    if (selector === ":root") light.push(body);
    else if (selector === ':root[data-theme="dark"]') dark.push(body);
    i = close + 1;
  }
  // 值里引用别的令牌的组合令牌（--focus-ring、--faint 等）只写在基础 :root 块里：深色块不重写它们时，
  // 台子取到的是祖先 :root 在页面主题下算好的值，台子单独切深色就错。深色块没声明的这类令牌补进深色台，
  // 让 var() 在台子自己的 --panel / --accent 上重新替换。
  const declared = (body: string) =>
    new Set([...body.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
  const darkDeclared = declared(dark.join("\n"));
  const composites = [...light.join("\n").matchAll(/(--[\w-]+)\s*:\s*([^;]*var\([^;]*);/g)]
    .filter((m) => !darkDeclared.has(m[1] as string))
    .map((m) => `${m[1]}: ${m[2]};`);
  return `.ds-stage[data-theme="light"] {\n${light.join("\n")}\n}\n.ds-stage[data-theme="dark"] {\n${dark.join("\n")}\n${composites.join("\n")}\n}\n`;
}

/**
 * tokens.css 里定义过的全部令牌名，按首次出现的顺序去重（主题页列表用）。
 * 构建时在这里解析、只把名字交给页面：tokens.css 的注释含内部称呼，不能随 `?raw` 内联进公开产物。
 * `doc-plugin.ts` 的 `tokenValues` 另有一份解析（取值，不取名），改令牌写法时两处都要跟着改。
 */
export function tokenNames(): string[] {
  const css = readFileSync(TOKENS_FILE, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const seen = new Set<string>();
  for (const m of css.matchAll(/(?:^|[;{\s])--([a-z0-9-]+)\s*:/g)) {
    if (m[1]) seen.add(m[1]);
  }
  return [...seen];
}

/** 虚拟模块 `virtual:token-names` 的源码：只有名字数组。 */
export function tokenNamesModule(): string {
  return `export default ${JSON.stringify(tokenNames())};`;
}
