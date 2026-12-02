/**
 * 页头的面包屑：直接用 Band Design 的 `.crumbs`（见组件页「面包屑」）。最后一项是当前页，不可点；
 * 中间没有自己页面的一层（组件的分组、模板的分类）写成纯文字。
 */
import { href } from "./routes";

export interface Crumb {
  label: string;
  /** 站内路由（不带挂载点）；不给就是纯文字。 */
  to?: string;
}

export function Crumbs({ items, current }: { items: Crumb[]; current: string }) {
  return (
    <nav className="crumbs ds-pagecrumbs" aria-label="面包屑">
      <ol>
        {items.map((c) => (
          <li key={c.label}>{c.to ? <a href={href(c.to)}>{c.label}</a> : c.label}</li>
        ))}
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}
