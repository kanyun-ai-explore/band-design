import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sortLiteralUnions } from "./union-order.mjs";

describe("sortLiteralUnions", () => {
  it("两种打印顺序归一到同一串", () => {
    const a = '{ kind: "skill" | "command"; id: string }';
    const b = '{ kind: "command" | "skill"; id: string }';
    assert.equal(sortLiteralUnions(a), sortLiteralUnions(b));
    assert.equal(sortLiteralUnions(a), '{ kind: "command" | "skill"; id: string }');
  });
  it("只排相邻的字面量 run：run 以外的成员（undefined、类型名）不动", () => {
    const s = '"b" | "a" | undefined';
    assert.equal(sortLiteralUnions(s), '"a" | "b" | undefined');
    assert.equal(sortLiteralUnions("Foo | Bar"), "Foo | Bar");
    assert.equal(sortLiteralUnions("string | number"), "string | number");
  });
  it("被类型名隔开的字面量不跨段重排（边界：只保证相邻 run 稳定）", () => {
    assert.equal(sortLiteralUnions('"y" | Foo | "x"'), '"y" | Foo | "x"');
    assert.equal(sortLiteralUnions('"b" | "a" | Foo | "d" | "c"'), '"a" | "b" | Foo | "c" | "d"');
  });
  it("同一串里多处联合各排各的；转义引号不拆开", () => {
    assert.equal(
      sortLiteralUnions('{ a: "y" | "x"; b: "q\\"r" | "p" }'),
      '{ a: "x" | "y"; b: "p" | "q\\"r" }',
    );
  });
  it("单个字面量与无联合的串原样", () => {
    assert.equal(sortLiteralUnions('"only"'), '"only"');
    assert.equal(sortLiteralUnions("no literals here"), "no literals here");
  });
});
