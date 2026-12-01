/**
 * 内容页：基础（含身份四页）→ `/theme/**`，原「视图」的规则页 → 「页面」一节的 `/pages/**`（与工坊整页、设置页同一节）。
 * 正文留在仓根 `foundations/*.md`、`views/*.md`，构建期由 `doc-plugin.ts` 解析。
 *
 * 纯数据：构建配置（Node）与客户端都读它；构建时与磁盘上的 md 对账（多一页、少一页都报错）。
 * 分组与顺序同 `site/llms/sidebar.ts`（llms.txt 的分节）。
 */
export interface ContentEntry {
  /** 本站路由（相对 base） */
  route: string;
  /** md 文件，相对仓根，不带 `.md` */
  src: string;
  /** 侧栏上的名字 */
  zh: string;
  section: "theme" | "guide";
  /** 侧栏分组 */
  group: string;
}

const t = (src: string, zh: string, group: string): ContentEntry => ({
  route: src === "foundations/index" ? "/theme" : `/theme/${src.slice("foundations/".length)}`,
  src,
  zh,
  section: "theme",
  group,
});
/** 规则页挂在「页面」一节下：`views/index`（项目页的构成）→ `/pages/project`，其余同名。 */
const g = (src: string, zh: string, group: string): ContentEntry => ({
  route: src === "views/index" ? "/pages/project" : `/pages/${src.slice("views/".length)}`,
  src,
  zh,
  section: "guide",
  group,
});

export const CONTENT_PAGES: readonly ContentEntry[] = [
  t("foundations/index", "总览", "基础"),
  t("foundations/color", "颜色", "基础"),
  t("foundations/type", "字", "基础"),
  t("foundations/spacing", "间距", "基础"),
  t("foundations/shape", "边界与圆角", "基础"),
  t("foundations/motion", "动效", "基础"),
  t("foundations/glyphs", "状态符号", "约定"),
  t("foundations/copy", "文案", "约定"),
  t("foundations/theme", "主题", "约定"),
  t("foundations/logo", "标志", "身份"),
  t("foundations/genres", "工坊 icon", "身份"),
  t("foundations/avatars", "头像", "身份"),
  t("foundations/narrative", "叙事", "身份"),
  g("views/index", "项目页的构成", "项目页"),
  g("views/layouts", "四种布局", "项目页"),
  g("views/responsive", "屏幕适配", "项目页"),
  g("views/gutter", "栏缝", "项目页"),
  // 设置的规则与「设置页」模板并成一页（/pages/settings）：页面由模板页画，规则正文仍从这份 md 来
  g("views/settings", "设置页", "常用页面"),
  g("views/panels", "面板", "写插件"),
  g("views/viewers", "查看器", "写插件"),
  g("views/layers", "浮层与层级", "写插件"),
  g("views/selection", "选中与焦点", "写插件"),
  g("views/annotation", "一条意见的来回", "写插件"),
  g("views/checklist", "插件设计清单", "写插件"),
];

export const CONTENT_ROUTES = CONTENT_PAGES.map((p) => p.route);

/**
 * 改过名、撤掉的地址 → 现在的路由。客户端 `routeOf` 按它把地址栏换成新路由，构建按它在旧地址发同一份页
 * （`<旧地址>/index.html` 与 `<旧地址>.html` 都发，verify-dist 核），书签和外链不 404。
 * - 「视图」并进「页面」：`/guide/**` → `/pages/**`；「模板」「区块」也并进「页面」：`/templates/**`、`/blocks` → `/pages/**`；
 * - 身份拆成基础的四页：`/guide/identity` 与旧 VitePress 的 `/identity` → 基础总览的「身份」组（`#identity`，四页的卡都在这里）；
 * - `/blocks` → 评审型的「这一页里的锁定区块」节（`#locked-blocks`，四块里它用到三块，状态最全）；
 *   `/templates`（原模板总览）→ 页面总览的「工坊整页」组（`#workshop`）。
 * 目标可以带 `#锚点`：路由取 `#` 前面，客户端换地址栏时带上锚点并滚过去。
 * 纯函数、只收模板 id：构建脚本（Node 直接跑，不经打包）和客户端都调它。
 */
/**
 * 旧地址落点用到的页内锚点：表（legacyRoutes）和页面上的 id 都从这里取，只写一份，改名不会两边对不上。
 * identity：基础总览的「身份」组；workshop：页面总览的「工坊整页」组；lockedBlocks：工坊整页里「这一页里的锁定区块」节。
 */
export const ANCHORS = {
  identity: "identity",
  workshop: "workshop",
  lockedBlocks: "locked-blocks",
} as const;

export function legacyRoutes(templateIds: readonly string[]): Readonly<Record<string, string>> {
  return Object.fromEntries([
    ["/identity", `/theme#${ANCHORS.identity}`],
    ["/guide/identity", `/theme#${ANCHORS.identity}`],
    ["/blocks", `/pages/review#${ANCHORS.lockedBlocks}`],
    ["/templates", `/pages#${ANCHORS.workshop}`],
    ["/templates/settings", "/pages/settings"],
    // 「页面模式」「演示」并进「页面」：原则与三种骨架各成一页，项目页头并进「项目页的构成」
    ["/patterns", "/pages/skeletons"],
    ["/patterns/project-header", "/pages/project"],
    ["/demo", "/pages/skeletons"],
    ["/context", "/pages/skeletons"],
    ...templateIds.map((id) => [`/templates/${id}`, `/pages/${id}`]),
    ...CONTENT_PAGES.filter((p) => p.route.startsWith("/pages/")).map((p) => [
      p.src === "views/index" ? "/guide" : `/guide/${p.src.slice("views/".length)}`,
      p.route,
    ]),
  ]);
}

/** 旧 VitePress 地址（不带 base）→ 新路由；`/components/**` 等不在迁移范围内的原样返回。 */
export function newPathOf(oldPath: string): string {
  const path = oldPath.replace(/\.html$/, "").replace(/\/index$/, "/");
  const hit = CONTENT_PAGES.find((p) => {
    const old = `/${p.src}`.replace(/\/index$/, "/");
    return old === path || old === `${path}/`;
  });
  return hit ? hit.route : oldPath;
}
