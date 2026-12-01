/**
 * Band Design 组件站（React）：结构照参考组件站（顶栏 组件 / 指南 / 模板 / 主题，组件页 = 示例的预览与代码、用法、API、
 * 行为与无障碍）。组件在页面里原生渲染，不经 shadow DOM；窄屏预览走 iframe，让媒体查询按 390 生效。
 *
 * 路由：构建时每个路由各发一份同样的 HTML（`vite.config.ts`），客户端按 `location.pathname` 去掉 base 后选页面。
 */
import "@kanyun-ai-infra/band-tokens/tokens.css";
import "@kanyun-ai-infra/band-tokens/components.css";
import "./demos/demos.css";
import "virtual:stage-theme.css";
import "./site.css";
import "./page-system.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HASH_ROUTES, href, legacyHash, pathOfHash, routeOf } from "./routes";
import { Shell } from "./shell";

const root = document.getElementById("root");
if (!root) throw new Error("页面里没有 #root");
const reactRoot = createRoot(root);
if (HASH_ROUTES) {
  // 单文件预览：#/pages/project 这样的地址选页面，换页回到顶上
  const draw = () => {
    const path = pathOfHash(location.hash);
    reactRoot.render(
      <StrictMode>
        <Shell key={path} route={routeOf(path)} />
      </StrictMode>,
    );
    window.scrollTo(0, 0);
  };
  window.addEventListener("hashchange", draw);
  draw();
} else {
  const route = routeOf(location.pathname);
  // 旧 VitePress 地址（/foundations/color.html、/views/、/identity 等）发的是同一份页面：把地址栏换成新路由，书签与分享出去的是新地址
  const bare = (p: string) => p.replace(/\/index\.html$/, "").replace(/\.html$/, "").replace(/\/$/, "");
  if (route !== "404" && !route.startsWith("/preview") && bare(location.pathname) !== bare(href(route)))
    history.replaceState(
      null,
      "",
      href(route) + location.search + (location.hash || legacyHash(location.pathname)),
    );
  reactRoot.render(
    <StrictMode>
      <Shell route={route} />
    </StrictMode>,
  );
}
// 页面由脚本画出来，浏览器载入时按 #锚点 滚动的那一刻元素还不在：画完再滚一次（旧地址带过来的锚点也走这里）
if (!HASH_ROUTES && location.hash) {
  const id = decodeURIComponent(location.hash.slice(1));
  let tries = 0;
  const go = () => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView();
    else if (++tries < 20) setTimeout(go, 50);
  };
  requestAnimationFrame(go);
}
