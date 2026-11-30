/**
 * props 表缺省值的显示判断：只有代码字面量（数字、字符串字面量、true/false/null/undefined、
 * 数组与对象字面量、标识符及其成员访问）套 `<code>`；说明性文字（中文、带空格的句子）照普通文字显示。
 */
const LITERAL =
  /^(?:-?\d+(?:\.\d+)?|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`|\[[^\]]*\]|\{[^}]*\}|[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*(?:\(\))?)$/;

export function isCodeLiteral(value: string): boolean {
  return LITERAL.test(value.trim());
}
