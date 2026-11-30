// node --test 直接跑（类型擦除加载 .ts）
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isCodeLiteral } from "./default-literal.ts";

describe("isCodeLiteral", () => {
  it("代码字面量套 code", () => {
    for (const v of [
      "false",
      "true",
      "20",
      "-1",
      "0.5",
      '"md"',
      "'sm'",
      "[]",
      "{}",
      "null",
      "undefined",
      "size",
      "Foo.bar",
    ]) {
      assert.equal(isCodeLiteral(v), true, v);
    }
  });
  it("说明性文字不套 code", () => {
    for (const v of [
      "传了 `actions` 时「取消」，没传时「关闭」",
      "取决于父级",
      "same as parent",
      "自动",
    ]) {
      assert.equal(isCodeLiteral(v), false, v);
    }
  });
});
