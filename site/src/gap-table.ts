import { GAPS, GAP_GROUPS, type GapBatch, type GapRow } from "./gaps";
/**
 * 缺口表的数据怎么拼：gaps.ts 的行（对照清单里的计划 / 不做）加上 registry.ts 里没被对照行认领的组件
 * （Band 自有，直接「有页面」）。「有页面」一档不手写：对照行的 `page` 指到 registry 的 slug，slug 在表里
 * 就是「有页面」（gaps.test.mjs 钉着一致性）；registry 里没被认领的行自己就是「有页面」。
 * 总览页的缺口表（卡片墙下面那一块）读这一份。
 */
import { ENTRIES } from "./registry";

export type RowStatus = "page" | "planned" | "skip";

export interface GapTableRow {
  name: string;
  /** 分组 id，筛选用它（分组的中文名只有 GAP_GROUPS 一处）。 */
  groupId: string;
  status: RowStatus;
  batch?: GapBatch;
  uiSdk?: string;
  /** 有页面的行链到组件页。 */
  href?: string;
}

const registrySlugs = new Set(ENTRIES.map((e) => e.slug));

/** 对照行：`page` 指到的 slug 在 registry 里 ⇒ 有页面（并保留批次，表示按规划还要补什么）。 */
function rowOf(g: GapRow): GapTableRow {
  const hasPage = g.page !== undefined && registrySlugs.has(g.page);
  return {
    name: g.name,
    groupId: g.group,
    status: hasPage ? "page" : g.status,
    batch: g.batch,
    uiSdk: g.uiSdk,
    href: hasPage ? `/components/${g.page}` : undefined,
  };
}

/** registry 里没被对照行认领的组件：Band 自有，registry 的分组 id 就是覆盖表的分组 id，直接归组进表。 */
export function gapTable(): readonly GapTableRow[] {
  const claimed = new Set(GAPS.filter((g) => g.page).map((g) => g.page));
  const bandOnly = ENTRIES.filter((e) => !claimed.has(e.slug)).map((e) => ({
    name: e.name,
    groupId: e.group.id,
    status: "page" as const,
    href: `/components/${e.slug}`,
  }));
  return [...GAPS.map(rowOf), ...bandOnly];
}
