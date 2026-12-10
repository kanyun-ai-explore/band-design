/**
 * 路由表与可在 iframe 里打开的示例名单，纯数据：`vite.config.ts` 按它给每个路由发 HTML，客户端按它选页面。
 * 不读 `import.meta.env`，构建配置在 Node 里也能直接引。
 */
import type { DemoName } from "./demos/demos";
import { CONTENT_ROUTES, legacyRoutes } from "./content-pages";
import { SLUGS } from "./registry";
import { TEMPLATE_IDS } from "./templates";

/** 组件详情页：每个注册表里的组件一页。 */
export const COMPONENT_ROUTES: readonly `/components/${string}`[] = SLUGS.map(
  (s) => `/components/${s}` as const,
);

/** 工坊整页模板：每种一页，挂在「页面」一节下。 */
export const TEMPLATE_ROUTES: readonly `/pages/${string}`[] = TEMPLATE_IDS.map(
  (id) => `/pages/${id}` as const,
);

export const ROUTES = [
  "/",
  "/start",
  "/components",
  ...COMPONENT_ROUTES,
  "/pages",
  ...TEMPLATE_ROUTES,
  "/theme/tokens",
  ...CONTENT_ROUTES,
  "/demo",
  "/patterns",
  "/patterns/project-header",
  "/context",
  "/preview",
] as const;

/** 改过名、撤掉的地址 → 现在的路由（规则见 content-pages 的 legacyRoutes）。 */
export const LEGACY_ROUTES = legacyRoutes(TEMPLATE_IDS);

/** 能在 390 iframe 里打开的示例；`Example` 的 `demo` 只收这里的名字，漏登记就是类型错误，不会到运行时才 404。 */
export const PREVIEW_DEMOS = [
  "comboboxes",
  "settings-list",
  "settings-detail",
  "settings-new",
  "agent-traces",
  "activity-logs",
  "inline-diffs",
  "decision-cards",
  "approval-inboxes",
  "action-ledgers",
  "away-summaries",
  "citations",
  "copy-buttons",
  "file-references",
  "tool-calls",
  "command-blocks",
  "connection-banners",
  "code-blocks",
  "prompt-suggestions",
  "selection-bars",
  "property-lists",
  "stat-tiles",
  "bar-lists",
  "json-trees",
  "file-icons",
  "image-previews",
  "memory-chips",
  "selection-bubbles",
  "agent-cards",
  "editable-texts",
  "accordions",
  "timers",
  "trees",
  "outlines",
  "overflow-lists",
  "toggles",
  "number-fields",
  "sliders",
  "display-options",
  "usage-forecasts",
  "blockquotes",
  "async-states",
  "command-palettes",
  "date-pickers",
  "scroll-areas",
  "listboxes",
  "empty-values",
  "date-time-inputs",
  "toolbars",
  "nav-menus",
  "questionnaires",
  "data-tables",
] as const satisfies readonly DemoName[];

export type PreviewDemo = (typeof PREVIEW_DEMOS)[number];
