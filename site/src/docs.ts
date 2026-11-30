/** 组件页数据：构建期从 md 解析（doc-plugin），按注册表的顺序与分组取用。 */
import docs from "virtual:component-docs";
import type { ComponentDoc } from "../doc-plugin";
import { ENTRIES, type Listed } from "./registry";

const bySlug = new Map(docs.map((d) => [d.slug, d]));

export function docOf(slug: string): ComponentDoc | undefined {
  return bySlug.get(slug);
}

/** 注册表里有、md 也有的组件，按注册表顺序。两边对不上在构建期就报（vite.config 的 closeBundle）。 */
export const LISTED = ENTRIES.flatMap((e) => {
  const doc = bySlug.get(e.slug);
  return doc ? [{ entry: e, doc }] : [];
});

/** 总览搜索、侧栏筛选、⌘K 共用的匹配：中文名、英文名、类名、一句话，不分大小写；空查询全中。 */
export function matches(entry: Listed, doc: ComponentDoc, q: string): boolean {
  const k = q.trim().toLowerCase();
  if (!k) return true;
  return [doc.title, entry.name, entry.classes ?? "", doc.summary].some((x) =>
    x.toLowerCase().includes(k),
  );
}
