import { describe, expect, it } from "vitest";
import { markdownPlainText } from "./plain-text";

describe("markdownPlainText：一行摘要", () => {
  it("去掉标题、强调、行内代码、删除线的标记，只留字", () => {
    expect(markdownPlainText("# 标题\n\n**粗** *斜* `码` ~~删~~")).toBe("标题 粗 斜 码 删");
  });

  it("列表：每项一个空格隔开，不留项目符号与序号", () => {
    expect(markdownPlainText("- 甲\n- 乙\n\n1. 丙\n2. 丁")).toBe("甲 乙 丙 丁");
  });

  it("链接只留链接文字，图片取替代文字；原始 HTML 按原文字面保留（不吞内容）", () => {
    expect(
      markdownPlainText("看 [文档](https://example.com) 与 ![图说](https://example.com/a.png)"),
    ).toBe("看 文档 与 图说");
    // html 节点不渲染，但源码按字面进摘要，一个字不丢
    expect(markdownPlainText("前<b onclick=x>粗</b>后")).toBe("前<b onclick=x>粗</b>后");
    expect(markdownPlainText("<div>块</div>\n\n正文")).toBe("<div>块</div> 正文");
  });

  it("代码块留代码正文；引用与表格各块之间补一个空格", () => {
    expect(markdownPlainText("```js\nlet a = 1;\n```")).toBe("let a = 1;");
    expect(markdownPlainText("> 引一\n\n| a | b |\n|---|---|\n| 1 | 2 |")).toBe("引一 a b 1 2");
  });

  it("折叠空白（含换行、制表符）并去首尾空白；空串还是空串", () => {
    expect(markdownPlainText("  甲 \n\n\n 乙\t\t丙  ")).toBe("甲 乙 丙");
    expect(markdownPlainText("")).toBe("");
    expect(markdownPlainText("   \n  ")).toBe("");
    expect(markdownPlainText("---")).toBe("");
  });
});
