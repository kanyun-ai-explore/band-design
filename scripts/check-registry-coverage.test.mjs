import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkCoverage } from "./check-registry-coverage.mjs";

describe("check-registry-coverage", () => {
  it("全部组件导出均已登记、豁免或列入 backlog 时通过", () => {
    const errors = checkCoverage({
      exportedComponents: ["Alpha", "Beta", "Gamma"],
      registered: ["Alpha"],
      ignored: { exempt: { Beta: "图标或内部原语" }, backlog: ["Gamma"] },
    });
    assert.deepEqual(errors, []);
  });

  it("新增未登记的组件导出时报错", () => {
    const errors = checkCoverage({
      exportedComponents: ["Alpha", "NewWidget"],
      registered: ["Alpha"],
      ignored: { exempt: {}, backlog: [] },
    });
    assert.equal(errors.length, 1);
    assert.match(errors[0], /NewWidget/);
  });

  it("backlog 中已登记到 registry 的条目要求收窄", () => {
    const errors = checkCoverage({
      exportedComponents: ["Alpha"],
      registered: ["Alpha"],
      ignored: { exempt: {}, backlog: ["Alpha"] },
    });
    assert.equal(errors.length, 1);
    assert.match(errors[0], /收窄 backlog/);
  });

  it("exempt 缺少理由或已不再导出时报错", () => {
    const errors = checkCoverage({
      exportedComponents: ["Alpha"],
      registered: [],
      ignored: { exempt: { Alpha: "  ", Ghost: "旧导出" }, backlog: [] },
    });
    assert.equal(errors.length, 2);
  });
});
