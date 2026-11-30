// node --test 直接跑：section-plan.ts 经 Node 的类型擦除加载（Node ≥ 22.18，仓库要求 ≥ 22.19）
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { planSection, usageProblem } from "./section-plan.ts";

/** @returns {import("../doc-plugin.ts").Chunk} */
const html = (t) => ({ kind: "html", html: `<p>${t}</p>` });
/** @returns {import("../doc-plugin.ts").Chunk} */
const spec = (set) => ({ kind: "specimen", set, label: "" });
/** @returns {import("../doc-plugin.ts").Chunk} */
const demo = (d, narrow = false) => ({ kind: "demo", demo: d, label: "", narrow });
const kinds = (xs) => xs.map((x) => (x.kind === "pointer" ? "→" : x.chunk.kind));

describe("planSection：一节里预览台已画着的演示", () => {
  it("同一节两块同源演示（宽 + 390）只出一行指回预览台", () => {
    const plan = planSection(
      [html("三种："), demo("toasts"), demo("toasts", true)],
      new Set(["d:toasts"]),
    );
    assert.deepEqual(kinds(plan), ["html", "→"]);
  });

  it("同一节两组不同的、都在预览台上的 Specimen：仍只一行", () => {
    const plan = planSection(
      [spec("button"), html("说明"), spec("iconbtn")],
      new Set(["s:button", "s:iconbtn"]),
    );
    assert.deepEqual(kinds(plan), ["→", "html"]);
  });

  it("不在预览台上的演示就地画，文字照画", () => {
    const plan = planSection([html("a"), spec("iconbtn"), demo("glyphs")], new Set(["s:button"]));
    assert.deepEqual(kinds(plan), ["html", "specimen", "demo"]);
  });

  it("只有 390 的同源演示：不画也不出指针", () => {
    assert.deepEqual(kinds(planSection([demo("toasts", true)], new Set(["d:toasts"]))), []);
  });
});

describe("usageProblem：每页要有「何时用 / 何时不用」", () => {
  const ok =
    "# 按钮\n\n## 何时用 / 何时不用\n\n- 用：点下去马上发生一件事。\n- 不用：切视图（用 [标签页](./tabs.md)）。\n\n## 代码\n";
  it("合格返回 null", () => assert.equal(usageProblem(ok), null));
  it("缺节报错", () => assert.match(usageProblem("# x\n\n## 代码\n"), /缺/));
  it("旧标题不算", () =>
    assert.match(usageProblem(ok.replace("何时用 / 何时不用", "什么时候用")), /缺/));
  it("没有「不用」一条报错", () =>
    assert.match(usageProblem(ok.replace("- 不用：", "- 注意：")), /不用：/));
  it("「不用」不指向邻近页（空话）报错", () =>
    assert.match(usageProblem(ok.replace("[标签页](./tabs.md)", "别的组件")), /具体/));
  it("链接在别的节里不算", () =>
    assert.match(
      usageProblem("## 何时用 / 何时不用\n\n- 不用：别处。\n\n## 代码\n\n- 不用：[x](./a.md)\n"),
      /具体/,
    ));
  it("代码块里的 ## 不截断本节", () =>
    assert.equal(
      usageProblem("## 何时用 / 何时不用\n\n```md\n## 例\n```\n\n- 不用：[x](./a.md)\n"),
      null,
    ));
});
