/**
 * gen-props 的类型串里，纯字符串字面量联合（`"a" | "b"`）的成员顺序是 TypeScript 按类型 id 打印的，id 随程序加载顺序变，
 * 同一份源码在不同构建状态下会出两种顺序，`--check` 时红时绿。这里只把**相邻的字符串字面量 run** 按文本排序：
 * run 以外的成员（类型名、`undefined`、对象类型）原样不动，被它们隔开的字面量（`"x" | Foo | "y"`）各成一段、不跨段重排，
 * 所以只保证相邻字面量的顺序稳定。注意：结果是字母序，不代表推荐顺序。
 */
const LITERAL = String.raw`"(?:[^"\\]|\\.)*"`;
const RUN = new RegExp(`${LITERAL}(?: \\| ${LITERAL})+`, "g");

export function sortLiteralUnions(text) {
  return text.replace(RUN, (run) => {
    const members = run.match(new RegExp(LITERAL, "g")) ?? [];
    return [...members].sort().join(" | ");
  });
}
