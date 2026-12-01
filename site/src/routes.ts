/** 客户端路由：表在 route-table.ts（构建配置也读它）。 */
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

import { newPathOf } from "./content-pages";
import { LEGACY_ROUTES, ROUTES } from "./route-table";

export type Route = (typeof ROUTES)[number] | `/preview/${string}` | "404";

/** 地址去掉 base 和末尾斜杠后对表；`/preview/<demo>` 是给 iframe 用的裸 demo 页。 */
export function routeOf(pathname: string): Route {
  const rest = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname;
  const path =
    rest
      .replace(/\/index\.html$/, "")
      .replace(/\.html$/, "")
      .replace(/\/$/, "") || "/";
  if (path.startsWith("/preview/")) return path as Route;
  if ((ROUTES as readonly string[]).includes(path)) return path as Route;
  // 旧 VitePress 地址（/foundations/color、/views/、/identity 等）→ 新路由；/components/<slug>.html 上面已去掉 .html
  const moved = (LEGACY_ROUTES[path] ?? newPathOf(path)).split("#")[0] as string;
  return (ROUTES as readonly string[]).includes(moved) ? (moved as Route) : "404";
}

/** 单文件预览（给评审看的稿）：路由放在 #/ 后面，整站在一个文件里也能点来点去。 */
export const HASH_ROUTES = import.meta.env.VITE_HASH_ROUTES === "1";

/** 单文件预览里的地址：`/pages/app-walk` 写成 `#pages--app-walk`（宿主只认字母、数字、连字符的 #名字）。 */
export const hashOf = (path: string) => `#${path.replace(/^\//, "").split("/").join("--")}`;
export const pathOfHash = (hash: string) => `/${hash.replace(/^#/, "").split("--").join("/")}`;

export const href = (path: string) => (HASH_ROUTES ? hashOf(path) : `${BASE}${path}`);

/** 旧地址的目标带的锚点（`/blocks` → `#locked-blocks`）；没有就是空串。 */
export function legacyHash(pathname: string): string {
  const rest = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname;
  const path = rest.replace(/\/index\.html$/, "").replace(/\.html$/, "").replace(/\/$/, "") || "/";
  const to = LEGACY_ROUTES[path];
  return to?.includes("#") ? `#${to.split("#")[1]}` : "";
}
