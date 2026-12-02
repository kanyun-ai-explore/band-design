import { BandMark, Icon } from "band-design";
import { Menu, Pause, Play, Search } from "lucide-react";
/**
 * 站点外框：顶栏（与 /design 其余部分同一组入口、⌘K、外观切换）、左侧组件目录（可筛）、正文。
 * 类名一律 `ds-` 前缀：Band Design 的 components.css 已经用了 `.shell` `.side` `.main` `.pop`，外框不能撞上。
 *
 * 线上 /design 整站由本站出：首页、基础（/theme，含身份四页）、组件、页面（/pages：项目页、工坊整页、设置页、写插件规则）。
 * 旧地址（VitePress 的 /foundations/**、/views/**、/identity，改名前的 /guide/**、/templates/**、/blocks）发同一份页，
 * `main.tsx` 把地址栏换成新路由（表在 route-table 的 LEGACY_ROUTES）。
 */
import { type ReactNode, useEffect, useState } from "react";
import { DEMOS, type DemoName } from "./demos/demos";
import { LISTED, docOf, matches } from "./docs";
import { setPaused, usePaused, useReduced } from "./embeds/motion";
import { Live } from "./live";
import { DemoPage } from "./demo/demo";
import { ContextDemoPage } from "./context/context";
import { PatternsPage } from "./patterns/patterns";
import { ProjectHeaderPage } from "./patterns/project-header";
import { ComponentPage } from "./pages/component";
import { ContentNav, ContentPageView, isContentRoute } from "./pages/content";
import { GuidePage } from "./pages/guide";
import { HomePage } from "./pages/home";
import { ComponentsOverview } from "./pages/overview";
import {
  LayoutTemplatePage,
  SettingsTemplate,
  TemplatesNav,
  TemplatesOverview,
} from "./pages/templates";
import { ThemePage } from "./pages/theme";
import { Palette, usePalette } from "./palette";
import { ENTRIES, GROUPS } from "./registry";
import { type Route, href } from "./routes";
import { LAYOUT_TEMPLATES } from "./templates";
import { useTheme } from "./theme";

const TOP = [
  { path: "/theme", zh: "基础" },
  { path: "/components", zh: "组件" },
  { path: "/pages", zh: "页面" },
] as const;

/** 草案页（页面模式、项目页头、整体演示、项目 Context）不进顶栏，挂在「页面」侧栏的「草案」一组里。 */
const DRAFTS = ["/patterns", "/patterns/project-header", "/demo", "/context"] as const;

/** 顶栏哪一项亮着：基础 = /theme/**（含身份几页），页面 = /pages/** 与草案页。 */
function topCurrent(path: string, route: Route): boolean {
  if (path === "/pages" && (DRAFTS as readonly string[]).includes(route)) return true;
  return route === path || route.startsWith(`${path}/`);
}

export function Shell({ route }: { route: Route }) {
  if (route === "/preview") return <ComponentPreview />;
  if (route.startsWith("/preview/")) return <Preview name={route.slice("/preview/".length)} />;
  return <Site route={route} />;
}

function Site({ route }: { route: Route }) {
  const [open, setOpen] = usePalette();
  const [navOpen, setNavOpen] = useState(false);
  const home = route === "/";
  // 整体演示要整列宽度，和首页一样不画左侧目录
  const bare =
    home || route === "/demo" || route === "/patterns" || route === "/patterns/project-header" || route === "/context";
  return (
    <div className="ds-app">
      <header className="ds-top">
        <button
          type="button"
          className="iconbtn md ds-navtoggle"
          aria-label="目录"
          aria-expanded={navOpen}
          onClick={() => setNavOpen((v) => !v)}
        >
          <Icon icon={Menu} />
        </button>
        <a className="ds-brand" href={href("/")}>
          <BandMark size={22} />
          <span>Band Design</span>
        </a>
        <nav className="ds-topnav" aria-label="站点">
          {TOP.map((t) => (
            <a
              key={t.path}
              href={href(t.path)}
              aria-current={topCurrent(t.path, route) ? "page" : undefined}
            >
              {t.zh}
            </a>
          ))}
          <a href={BAND_HOME}>Band 官网</a>
        </nav>
        <button type="button" className="btn ds-searchbtn" aria-label="搜索组件" onClick={() => setOpen(true)}>
          <Icon icon={Search} />
          <span>搜索组件</span>
          <kbd className="kbd">⌘K</kbd>
        </button>
        <MotionToggle />
        <ThemeToggle />
        <a className="iconbtn md ds-github" href={GITHUB} aria-label="GitHub 上的源码" title="GitHub">
          <GithubMark />
        </a>
      </header>
      <div className={bare ? "ds-body ds-body-home" : "ds-body"}>
        <aside className={navOpen ? "ds-aside ds-aside-open" : "ds-aside"} aria-label="目录">
          <DrawerTop route={route} />
          {bare ? null : route === "/pages" || route.startsWith("/pages/") ? (
            <TemplatesNav route={route} />
          ) : route === "/theme" || route.startsWith("/theme/") ? (
            <ContentNav route={route} />
          ) : (
            <SideNav route={route} />
          )}
        </aside>
        <main className="ds-content">{page(route)}</main>
      </div>
      {open ? <Palette onClose={() => setOpen(false)} /> : null}
    </div>
  );
}

function page(route: Route): ReactNode {
  if (route.startsWith("/components/")) {
    const slug = route.slice("/components/".length);
    const entry = ENTRIES.find((e) => e.slug === slug);
    const doc = docOf(slug);
    if (entry && doc) return <ComponentPage entry={entry} doc={doc} />;
  }
  const t = LAYOUT_TEMPLATES.find((x) => route === `/pages/${x.id}`);
  if (t) return <LayoutTemplatePage t={t} />;
  if (route === "/pages/settings") return <SettingsTemplate />;
  if (isContentRoute(route)) return <ContentPageView route={route} />;
  switch (route) {
    case "/":
      return <HomePage />;
    case "/start":
      return <GuidePage />;
    case "/components":
      return <ComponentsOverview />;
    case "/pages":
      return <TemplatesOverview />;
    case "/theme/tokens":
      return <ThemePage />;
    case "/demo":
      return <DemoPage />;
    case "/patterns":
      return <PatternsPage />;
    case "/patterns/project-header":
      return <ProjectHeaderPage />;
    case "/context":
      return <ContextDemoPage />;
    default:
      return (
        <article className="ds-article">
          <h1>没有这一页</h1>
          <p>
            回到 <a href={href("/components")}>组件</a>，或按 ⌘K 找。
          </p>
        </article>
      );
  }
}

function SideNav({ route }: { route: Route }) {
  const [q, setQ] = useState("");
  return (
    <>
      <input
        className="field ds-sidefilter"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="筛选组件"
        aria-label="筛选组件"
      />
      <div className="ds-navgroup">
        <a href={href("/components")} aria-current={route === "/components" ? "page" : undefined}>
          总览
        </a>
      </div>
      {GROUPS.map((g) => {
        const items = LISTED.filter((x) => x.entry.group.id === g.id && matches(x.entry, x.doc, q));
        if (items.length === 0) return null;
        return (
          <div className="ds-navgroup" key={g.id}>
            <span>{g.zh}</span>
            {items.map(({ entry, doc }) => {
              const path = `/components/${entry.slug}`;
              return (
                <a
                  key={entry.slug}
                  href={href(path)}
                  aria-current={route === path ? "page" : undefined}
                >
                  {doc.title}
                </a>
              );
            })}
          </div>
        );
      })}
    </>
  );
}

/** 顶栏上的「暂停动效」：全站循环动画停在当前一帧。系统开了「减少动态效果」时本来就不动，不显示。 */
function MotionToggle() {
  const paused = usePaused();
  const reduced = useReduced();
  if (reduced) return null;
  return (
    <button
      type="button"
      className="btn ghost ds-motiontoggle"
      aria-pressed={paused}
      title={paused ? "继续动效" : "暂停动效"}
      onClick={() => setPaused(!paused)}
    >
      <Icon icon={paused ? Play : Pause} />
      <span>{paused ? "继续动效" : "暂停动效"}</span>
    </button>
  );
}

const BAND_HOME = "https://kanyun-ai-explore.github.io/band/";
/** 本站源码（公开仓）。 */
const GITHUB = "https://github.com/kanyun-ai-explore/band-design";

/**
 * GitHub 的标志：lucide 不收品牌标志，照 GitHub 官方 mark 画（品牌资产，和 Band 标志一样不走 Icon 的线构规则），
 * 16 档、颜色跟文字走。
 */
function GithubMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

/**
 * 窄屏（≤600）抽屉顶上：顶栏的分区入口与浅深切换收进来（窄屏顶栏只留汉堡、搜索、暂停）。
 * 宽屏不显示，顶栏照常有这些。首页窄屏也有汉堡，抽屉里只有这一块。
 */
function DrawerTop({ route }: { route: Route }) {
  return (
    <div className="ds-drawertop">
      <nav className="ds-navgroup" aria-label="站点">
        {TOP.map((t) => (
          <a
            key={t.path}
            href={href(t.path)}
            aria-current={topCurrent(t.path, route) ? "page" : undefined}
          >
            {t.zh}
          </a>
        ))}
        <a href={BAND_HOME}>Band 官网</a>
        <a href={GITHUB}>GitHub</a>
      </nav>
      <ThemeToggle />
    </div>
  );
}

function ThemeToggle() {
  const [t, set] = useTheme();
  return (
    // biome-ignore lint/a11y/useSemanticElements: 两个切换按钮，不是表单，fieldset 会带默认边框与表单语义
    <div className="seg ds-themetoggle" role="group" aria-label="外观">
      <button type="button" aria-pressed={t === "light"} onClick={() => set("light")}>
        浅色
      </button>
      <button type="button" aria-pressed={t === "dark"} onClick={() => set("dark")}>
        深色
      </button>
    </div>
  );
}

/** 详情页 390 预览的 iframe 页：`?c=<slug>&e=<示例序号>&theme=`，只画那一个示例，并把高度报给外层。 */
function ComponentPreview() {
  const qs = new URLSearchParams(location.search);
  const doc = docOf(qs.get("c") ?? "");
  const ex = doc?.examples[Number(qs.get("e") ?? 0)] ?? doc?.examples[0];
  useEffect(() => {
    const report = () =>
      parent.postMessage(
        { bandPreviewHeight: document.documentElement.scrollHeight },
        location.origin,
      );
    report();
    const ro = new ResizeObserver(report);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);
  return <div className="ds-bare">{ex ? <Live example={ex} /> : <p>没有这个示例</p>}</div>;
}

/** iframe 里的裸 demo（模板页用）：只画组件本身，宽度由 iframe 决定。 */
function Preview({ name }: { name: string }) {
  const Demo = (DEMOS as Record<string, (() => ReactNode) | undefined>)[name as DemoName];
  return <div className="ds-bare">{Demo ? <Demo /> : <p>没有名为「{name}」的示例</p>}</div>;
}
