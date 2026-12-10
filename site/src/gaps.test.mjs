import assert from "node:assert/strict";
// node --test 直接跑（经 Node 的类型擦除加载 .ts，同 section-plan.test.mjs）。
// gaps.ts 是覆盖缺口表的单一来源（数据只在 gaps.ts 维护）。
// 核名字不重复、分组合法，以及 `page` 认领与 registry 一致。
import { describe, it } from "node:test";
import { GAPS, GAP_GROUPS } from "./gaps.ts";
import { GROUPS as REGISTRY, SLUGS } from "./registry.ts";

describe("gaps.ts 自身", () => {
  it("名字不重复", () => {
    const names = GAPS.map((g) => g.name);
    assert.equal(new Set(names).size, names.length);
  });

  it("每行的分组都在 GAP_GROUPS 里", () => {
    const ids = new Set(GAP_GROUPS.map((g) => g.id));
    for (const g of GAPS)
      assert.ok(ids.has(g.group), `${g.name} 的分组 ${g.group} 不在 GAP_GROUPS`);
  });
});

describe("page 认领与 registry 一致", () => {
  it("每个 page 都指到 registry 里真有的 slug", () => {
    const slugs = new Set(SLUGS);
    for (const g of GAPS)
      if (g.page !== undefined)
        assert.ok(slugs.has(g.page), `${g.name} 认领的页面 ${g.page} 不在 registry.ts`);
  });

  it("认领了的行至少有一条（认领全删了这组核对就空转）", () => {
    assert.ok(
      GAPS.some((g) => g.page !== undefined),
      "没有任何行认领页面，核对空转",
    );
  });

  // 反向：registry 里有页面的组件都要么被某行认领、要么是 Band 自有（「Band 有、别家没有的」）。
  // 新组件照 registry 头注释加了页面但忘了在 gaps.ts 补 page：这里红，而不是页面上
  // 同名组件同时出现「计划」和「有页面」两行（gap-table 只把未认领的当 Band 自有行加进去）。
  it("registry 的 slug 要么被认领、要么属于 Band 自有的那几个", () => {
    const claimed = new Set(GAPS.filter((g) => g.page).map((g) => g.page));
    const bandOnly = [
      "thread",
      "pin",
      "queue",
      "agent-run",
      "agent-trace",
      "tag-input",
      "person-picker",
      "error-note",
      "notice-stack",
      "model-config",
      "wait-game",
      "external-document",
      "workshop-emblem",
    ];
    for (const slug of bandOnly) assert.ok(SLUGS.includes(slug), `Band 自有名单里的 ${slug} 不在 registry.ts`);
    assert.ok(REGISTRY.length > 1, "registry 没有分组");
    for (const slug of SLUGS)
      assert.ok(
        claimed.has(slug) || bandOnly.includes(slug),
        `${slug} 在 registry 有页面，但 gaps.ts 没认领、也不在 Band 自有名单——新页面落地要给对应行补 page`,
      );
  });
});

describe("registry 分组与覆盖表十五类一致", () => {
  it("每个分组的 id 和中文名都在 GAP_GROUPS 里且成对，不空", () => {
    const byId = new Map(GAP_GROUPS.map((g) => [g.id, g.zh]));
    for (const g of REGISTRY) {
      assert.equal(byId.get(g.id), g.zh, `${g.id} 的中文名与 GAP_GROUPS 不一致`);
      assert.ok(g.items.length > 0, `${g.id} 是空组，不该列出`);
    }
  });
});
