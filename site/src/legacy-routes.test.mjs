// 改过名、撤掉的地址（content-pages 的 legacyRoutes）不能悄悄少一条：表是从页面表推出来的，删一行、
// 改一处推导都会让某个旧地址 404，而构建（verify-dist）只核「表里有的都落盘」，查不出「表里少了」。
// 这里把 2026-11-17 改名前站上真实存在过的地址冻结成一份清单，逐条要求在表里、且指向现在的路由。
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { describe, it } from "node:test";
import { CONTENT_PAGES, legacyRoutes } from "./content-pages.ts";

/** 改名前（band-design#22 之前）的地址 → 现在的路由（可带 #锚点）。只增不删：旧书签和外链一直有效。 */
const FROZEN = {
  "/identity": "/theme#identity",
  "/guide/identity": "/theme#identity",
  "/blocks": "/pages/review#locked-blocks",
  "/templates": "/pages#workshop",
  "/templates/settings": "/pages/settings",
  "/templates/review": "/pages/review",
  "/templates/chat": "/pages/chat",
  "/templates/staged": "/pages/staged",
  "/templates/storyboard": "/pages/storyboard",
  "/templates/app-walk": "/pages/app-walk",
  "/guide": "/pages/project",
  "/guide/layouts": "/pages/layouts",
  "/guide/responsive": "/pages/responsive",
  "/guide/settings": "/pages/settings",
  "/guide/panels": "/pages/panels",
  "/guide/viewers": "/pages/viewers",
  "/guide/layers": "/pages/layers",
  "/guide/selection": "/pages/selection",
  "/guide/annotation": "/pages/annotation",
  "/guide/checklist": "/pages/checklist",
  // 2026-12 站点改版撤掉的手写页
  "/patterns": "/pages/skeletons",
  "/patterns/project-header": "/pages/project",
  "/demo": "/pages/skeletons",
  "/context": "/pages/skeletons",
};

/** 「页面」下手写 TSX 的页（没有 md，不在 CONTENT_PAGES 里）。 */
const HAND_PAGES = ["/pages/principles", "/pages/skeletons"];

/** 模板 id 取 templates/ 下的数据文件名（同 verify-dist 的 templateIdsOf），不经打包也能跑。 */
const TEMPLATE_IDS = readdirSync(new URL("./templates/", import.meta.url))
  .filter(
    (f) =>
      f.endsWith(".ts") &&
      !["index.ts", "types.ts", "skeleton.ts", "flow-default.ts", "agent-markdown.ts"].includes(f),
  )
  .map((f) => f.slice(0, -3));

describe("legacyRoutes", () => {
  const table = legacyRoutes(TEMPLATE_IDS);
  const routes = new Set([
    ...CONTENT_PAGES.map((p) => p.route),
    "/pages",
    ...HAND_PAGES,
    ...TEMPLATE_IDS.map((id) => `/pages/${id}`),
  ]);

  it("改名前的每个地址都还在表里，指向同一个新路由", () => {
    for (const [from, to] of Object.entries(FROZEN)) assert.equal(table[from], to, from);
  });

  it("表里每一条都指向现在存在的路由", () => {
    for (const [from, to] of Object.entries(table))
      assert.ok(routes.has(to.split("#")[0]), `${from} → ${to}`);
  });

  it("旧地址不和现在的路由重名（重名的话新页会被旧地址那份覆盖）", () => {
    for (const from of Object.keys(table)) assert.ok(!routes.has(from), from);
  });
});
