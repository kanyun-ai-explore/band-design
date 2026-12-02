/**
 * 页面模式（/patterns，草案）：Band Design 在 token、类、组件之上的一层——页面怎么搭。
 * 设计原则、交互原则，加上三种页面骨架（集合页、阅读页、工作台）在四档宽度下怎么排、动作放哪里。
 * 可交互稿：窗口按真宽度画（1440 / 1024 / 768 / 390），放不下就整体缩小，所以每一档的重排都是真排出来的。
 * 卡片、文件夹、分段滑块直接用整体演示里那一套（demo.tsx），不另画。
 */
import { type PrincipleFig, PrincipleFigure } from "../embeds/principle-figs";
import { Crumbs } from "../crumbs";
import { Avatar, WorkshopIcon } from "band-design";
import {
  Bell,
  Check,
  ChevronLeft,
  Ellipsis,
  FileText,
  Files,
  History,
  Image as ImageIcon,
  Layers,
  House,
  LayoutGrid,
  List,
  MessageSquarePlus,
  PanelLeft,
  Search,
  Settings,
  Shapes,
  SlidersHorizontal,
  Table2,
  Upload,
  Workflow,
  X,
} from "lucide-react";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ARTS, type Art, FOLDERS, FileCard, FolderCard, Segmented, WORKSHOPS } from "../demo/demo";
import { usePaused } from "../embeds/motion";
import { href } from "../routes";
import "../demo/next.css";
import "./patterns.css";

export type Pattern = "collection" | "reading" | "workbench";
export type Width = 1440 | 1024 | 720 | 390;
type View = "grid" | "list";
type Scope = "all" | "review" | "star";

export const WIDTHS: { value: `${Width}`; label: string }[] = [
  { value: "1440", label: "1440" },
  { value: "1024", label: "1024" },
  { value: "720", label: "720" },
  { value: "390", label: "390" },
];

/** 窗口宽 → 主区宽（侧栏 248 + 主区外边距；≤860 侧栏变抽屉）→ 落在哪一档。只为控制条上的读数，排版靠容器查询。 */
export function tierOf(w: number) {
  const main = w > 860 ? w - 248 - 12 : w - 16;
  if (main >= 960) return { main, tier: "宽", pad: 40 };
  if (main >= 720) return { main, tier: "中", pad: 32 };
  if (main >= 600) return { main, tier: "窄", pad: 24 };
  return { main, tier: "手机", pad: 16 };
}

/* ---------- 原则 ---------- */

export type Rule = { t: string; fig: PrincipleFig; img: string; look: string; feel: string; check: string };

/**
 * 一套原则，骨架是 Band 的叙事：一支乐队围着同一份乐谱排练。
 * 每条先是叙事里的那个画面（只给设计找思路，不进界面文字），再分「看起来」「用起来」两句，最后是自查办法。
 * 首页的四条（一种颜色一种含义、最多一圈、踩同一个节拍、一切皆插件）原样收在里面。
 */
export const RULES: Rule[] = [
  {
    t: "作品是主角",
    fig: "stage",
    img: "乐谱摊在中间，大家围着它",
    look: "产物和正文拿最大的面积和最高的对比；页头、工具栏、侧栏小字、浅色、透明底，往后退。主区是一张白纸，每种页面都一样。",
    feel: "常用的露在外面，次要的收进「⋯」；条目上的动作悬停或聚焦才出现，触屏一直在。",
    check: "截图眯眼看，最先看到的是作品，不是按钮。",
  },
  {
    t: "意见写在作品上，提意见永远在同一个地方",
    fig: "spot",
    img: "排练号写在谱面上，谁都知道去哪找",
    look: "一页只有一个墨色主动作。项目页是「提意见」：全局交互，固定在项目页头的当前产物区，任何宽度都不收、不挪。",
    feel: "在原地做完：意见落在正文上，弹层贴着触发它的按钮，看旧版本就在正文里看，小事不跳页。",
    check: "一屏墨色实心按钮至多一个；换到哪个项目，「提意见」都在同一个位置。",
  },
  {
    t: "一种颜色，一种含义",
    fig: "color",
    img: "谱面上的记号各有所指",
    look: "蓝是 Agent 与焦点，琥珀只表示「需要你」，紫、绿、红是待确认、完成、失败；颜色不拿来装饰。",
    feel: "状态说人话、给下一步：空、加载、出错写清是什么、为什么、能做什么。",
    check: "遮住文字只看颜色，也知道哪里在等你。",
  },
  {
    t: "最多一圈，远近分层",
    fig: "ring",
    img: "谱纸上不画多余的线",
    look: "桌、纸、浮、罩四层，各一种阴影；区与区靠留白和表面分开，从背景往里最多穿过一圈边框。",
    feel: "浮起来的东西（菜单、抽屉、滑出的栏）才有阴影，点外面或按 Esc 就收。",
    check: "页面里找不到一条为了「分开」而画的线。",
  },
  {
    t: "踩同一个节拍",
    fig: "beat",
    img: "♩ = 120，全队一个速度",
    look: "时长只用节拍档：按下 125ms，弹框 250ms，呼吸一拍 500ms，循环一小节 2s。",
    feel: "进快出慢；元素换位置、换尺寸时从旧位置移过去，不用淡入淡出顶替；减少动态时全部立即切换。",
    check: "关掉动效，界面照样完整可用。",
  },
  {
    t: "一切皆插件，只用已有的件",
    fig: "plugin",
    img: "各声部拿同一份谱，看自己那一份",
    look: "平台自己的面板也只用公开接口和 Band Design 的 token、类、组件；缺什么先补进 Band Design 再用。",
    feel: "先骨架后样式：每个页面先选三种骨架之一，定好四档宽度怎么排、动作放哪。",
    check: "新页面样式里没有新的颜色、字号、阴影值；说得出它是哪种骨架。",
  },
  {
    t: "多端适配",
    fig: "devices",
    img: "大谱台、小谱架，同一份谱都读得清",
    look: "版式按主区宽度分四档（宽、中、窄、手机）；控件高 28 / 32 / 40 三档，触屏换成 30 / 36 / 44，点击区补到 44；对比度过 WCAG AA。",
    feel: "鼠标、触屏、键盘、读屏同等：每个动作键盘可达，快捷键写在提示和菜单里；能撤的不确认、给「撤销」，不可撤的先确认、写清后果。",
    check: "390 宽不横向滚动；只用 Tab、回车和 Esc 能走完这一页。",
  },
];

function Rules() {
  return (
    <section className="ds-pm-rules">
      <ol>
        {RULES.map((r, i) => (
          <li key={r.t}>
            <span className="ds-pm-n">{i + 1}</span>
            <div>
              <PrincipleFigure kind={r.fig} />
              <b>{r.t}</b>
              <em>{r.img}</em>
              <p>
                <span>看起来</span>
                {r.look}
              </p>
              <p>
                <span>用起来</span>
                {r.feel}
              </p>
              <small>
                <Check size={12} aria-hidden="true" />
                {r.check}
              </small>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const PATTERN_OPTIONS: readonly { value: Pattern; label: string }[] = [
  { value: "collection", label: "集合页" },
  { value: "reading", label: "阅读页" },
  { value: "workbench", label: "工作台" },
];

/* ---------- 窗口：真宽度 + 缩放 ---------- */

export function Stage({ width, children }: { width: Width; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(1080);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const set = () => setAvail(el.clientWidth);
    set();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 760;
  const scale = Math.min(1, avail / width);
  return (
    <div ref={box} className="ds-pm-stage" style={{ height: H * scale }}>
      <div
        className="ds-pm-scaler"
        style={{ width, height: H, transform: `scale(${scale})`, left: Math.max(0, (avail - width * scale) / 2) }}
      >
        {children}
      </div>
    </div>
  );
}

/* ---------- 外壳：侧栏 248；≤860 侧栏变抽屉 ---------- */

export function Shell({
  width,
  pattern,
  setPattern,
  children,
  drawer,
  setDrawer,
}: {
  width: Width;
  pattern: Pattern;
  setPattern: (p: Pattern) => void;
  children: ReactNode;
  drawer: boolean;
  setDrawer: (v: boolean) => void;
}) {
  const compact = width <= 860;
  const nav: { id: Pattern | "home"; label: string; icon: ReactNode }[] = [
    { id: "home", label: "首页", icon: <House aria-hidden="true" /> },
    { id: "workbench", label: "工坊", icon: <Shapes aria-hidden="true" /> },
    { id: "collection", label: "产物", icon: <Files aria-hidden="true" /> },
    { id: "reading", label: "设置", icon: <Settings aria-hidden="true" /> },
  ];
  const side = (
    <nav className="ds-n-side ds-pm-side" aria-label="侧栏" data-skel="侧栏 248">
      <div className="ds-n-brand">
        <WorkshopIcon icon="band:custom" size={20} tile />
        Band
        {compact ? (
          <button type="button" className="iconbtn ds-pm-side-x" aria-label="收起侧栏" onClick={() => setDrawer(false)}>
            <X size={16} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {nav.map((n) => (
        <button
          key={n.id}
          type="button"
          className="ds-n-nav"
          aria-current={n.id === pattern && n.id !== "workbench" ? "page" : undefined}
          onClick={() => {
            if (n.id !== "home" && n.id !== "workbench") setPattern(n.id);
            setDrawer(false);
          }}
        >
          {n.icon}
          {n.label}
        </button>
      ))}
      <div className="ds-n-sidegroup">项目</div>
      {FOLDERS.map((f) => (
        <button
          key={f.id}
          type="button"
          className="ds-n-nav"
          aria-current={pattern === "workbench" && f.id === "p1" ? "page" : undefined}
          onClick={() => {
            if (f.id === "p1") setPattern("workbench");
            setDrawer(false);
          }}
        >
          <WorkshopIcon icon={f.icon} size={16} tile />
          <span className="ds-pm-ell">{f.name}</span>
        </button>
      ))}
    </nav>
  );
  return (
    <div className={`ds-demo-app ds-pm-win${compact ? " is-compact" : ""}`} role="region" aria-label="Band 窗口">
      {compact ? null : side}
      <div className="ds-pm-main" data-skel="主区 · 纸">
        {children}
      </div>
      {compact && drawer ? (
        <>
          <button type="button" className="ds-pm-scrim" aria-label="收起侧栏" onClick={() => setDrawer(false)} />
          <div className="ds-pm-drawer">{side}</div>
        </>
      ) : null}
    </div>
  );
}

/** ≤860 时页头最左边的侧栏按钮（应用页、阅读页、工作台共用）。 */
export function MenuBtn({ show, onClick }: { show: boolean; onClick: () => void }) {
  if (!show) return null;
  return (
    <button type="button" className="iconbtn ds-pm-menubtn" aria-label="打开侧栏" onClick={onClick}>
      <PanelLeft aria-hidden="true" />
    </button>
  );
}

/* ---------- 页头骨架：面包屑（深度 ≥2 才有）/ 标题行（标题 + 动作）/ 一行说明 ---------- */

export function PageHead({
  crumbs,
  title,
  desc,
  actions,
  menu,
}: {
  crumbs?: { label: string; onClick?: () => void }[];
  title: string;
  desc?: string;
  actions?: ReactNode;
  menu?: ReactNode;
}) {
  const parent = crumbs?.[crumbs.length - 1];
  return (
    <header className="ds-pm-head" data-skel="页头">
      {crumbs?.length ? (
        <div className="ds-pm-crumbrow" data-skel="面包屑 20">
          {menu}
          {/* 手机：只留「‹ 上一层」 */}
          <button type="button" className="ds-pm-back" onClick={parent?.onClick}>
            <ChevronLeft aria-hidden="true" />
            {parent?.label}
          </button>
          <nav className="crumbs ds-pm-crumb" aria-label="位置">
            <ol>
              {crumbs.map((c) => (
                <li key={c.label}>
                  {/* 没有去处的一层只写字，不做成点了没反应的链接 */}
                  {c.onClick ? (
                    <a
                      href="#crumb"
                      onClick={(e) => {
                        e.preventDefault();
                        c.onClick?.();
                      }}
                    >
                      {c.label}
                    </a>
                  ) : (
                    <span>{c.label}</span>
                  )}
                </li>
              ))}
              <li>
                <span aria-current="page">{title}</span>
              </li>
            </ol>
          </nav>
        </div>
      ) : null}
      <div className="ds-pm-titlerow" data-skel="标题行 40">
        {crumbs?.length ? null : menu}
        <h1>{title}</h1>
        {actions ? <div className="ds-pm-acts">{actions}</div> : null}
      </div>
      {desc ? <p className="ds-pm-desc">{desc}</p> : null}
    </header>
  );
}

/* ---------- 集合页（产物）：页头 / 工具栏 / 网格或列表 ---------- */

function KindIcon({ a }: { a: Art }) {
  if (a.kind === "image") return <ImageIcon aria-hidden="true" />;
  if (a.kind === "sheet") return <Table2 aria-hidden="true" />;
  return <FileText aria-hidden="true" />;
}
const whereOf = (a: Art) => FOLDERS.find((f) => f.id === a.folder)?.name ?? "我的资料";

function Menu({
  items,
  onClose,
}: {
  items: { label: string; kbd?: string; danger?: boolean; run?: () => void }[];
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!ref.current?.parentElement?.contains(e.target as Node)) onClose();
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [onClose]);
  return (
    <div ref={ref} className="ds-n-menu" role="menu" data-skel="浮">
      {items.map((it, i) =>
        it.label === "—" ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: 菜单项顺序固定
          <hr key={`hr-${i}`} />
        ) : (
          <button
            key={it.label}
            type="button"
            role="menuitem"
            className={it.danger ? "danger" : undefined}
            onClick={() => {
              it.run?.();
              onClose();
            }}
          >
            {it.label}
            {it.kbd ? <span className="kbd">{it.kbd}</span> : null}
          </button>
        ),
      )}
    </div>
  );
}

function ItemActions({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <label className={selected ? "ds-pm-pick is-on" : "ds-pm-pick"}>
        <input type="checkbox" className="checkbox" checked={selected} onChange={onSelect} aria-label={`选择 ${label}`} />
      </label>
      <span className="ds-pm-more">
        <button
          type="button"
          className="iconbtn sm"
          aria-label={`${label} 的更多操作`}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <Ellipsis aria-hidden="true" />
        </button>
        {open ? (
          <Menu
            onClose={() => setOpen(false)}
            items={[
              // 触屏没有悬停，选择框不出来，从这里进选择
              { label: selected ? "取消选择" : "选择", run: onSelect },
              { label: "—" },
              { label: "打开" },
              { label: "复制链接" },
              { label: "移到项目…" },
              { label: "收藏", kbd: "S" },
              { label: "—" },
              { label: "移到废纸篓", danger: true },
            ]}
          />
        ) : null}
      </span>
    </>
  );
}

function CollectionPage({ compact, openDrawer }: { compact: boolean; openDrawer: () => void }) {
  const [scope, setScope] = useState<Scope>("all");
  const [view, setView] = useState<View>("grid");
  const [folder, setFolder] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  // 点了搜索才把焦点放进去；变窄时自动展开的搜索条不抢焦点
  const [searchFocus, setSearchFocus] = useState(false);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [more, setMore] = useState(false);
  const moreWrap = useRef<HTMLSpanElement>(null);
  const wideSearch = useRef<HTMLLabelElement>(null);
  // 手机档的「⋯」：点别处或 Esc 关，和条目上的菜单一样
  useEffect(() => {
    if (!more) return;
    const close = (e: MouseEvent) => {
      if (!moreWrap.current?.contains(e.target as Node)) setMore(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMore(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [more]);
  // 宽档输入了搜索词再变窄：搜索框收成图标后词还在筛，就展开搜索条把词亮出来，不暗中筛
  useEffect(() => {
    const el = wideSearch.current;
    const bar = el?.parentElement;
    if (!el || !bar || !q || searching || typeof ResizeObserver === "undefined") return;
    const check = () => {
      if (el.offsetWidth === 0) {
        setSearchFocus(false);
        setSearching(true);
      }
    };
    const ro = new ResizeObserver(check);
    ro.observe(bar);
    return () => ro.disconnect();
  }, [q, searching, picked.length > 0]);
  // 换了文件夹或范围，看不见的就不该还选着
  const goFolder = (id: string | null) => {
    setFolder(id);
    setPicked([]);
  };
  const goScope = (v: Scope) => {
    setScope(v);
    setPicked([]);
  };
  const open = FOLDERS.find((f) => f.id === folder);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const match = (a: Art) => !q || a.name.includes(q);
  const files = open
    ? ARTS.filter((a) => a.folder === open.id)
    : scope === "all"
      ? ARTS.filter((a) => !a.folder)
      : ARTS.filter((a) => (scope === "review" ? a.review : a.star));
  const shown = files.filter(match);
  const folders = !open && scope === "all" ? FOLDERS.filter((f) => !q || f.name.includes(q)) : [];
  const menu = <MenuBtn show={compact} onClick={openDrawer} />;

  const card = (a: Art) => (
    <div key={a.id} className={picked.includes(a.id) ? "ds-pm-card is-picked" : "ds-pm-card"}>
      <FileCard a={a} onOpen={() => {}} />
      <ItemActions label={a.name} selected={picked.includes(a.id)} onSelect={() => toggle(a.id)} />
    </div>
  );

  const row = (a: Art) => (
    <div key={a.id} className={picked.includes(a.id) ? "ds-pm-row is-picked" : "ds-pm-row"} role="row">
      <span className="ds-pm-c-name" role="cell">
        <span className="ds-pm-kind">
          <KindIcon a={a} />
        </span>
        <span className="ds-pm-row-t">
          <b>{a.name}</b>
          <small>
            {whereOf(a)} · {a.meta}
          </small>
        </span>
      </span>
      <span className="ds-pm-c-where" role="cell">
        {whereOf(a)}
      </span>
      <span className="ds-pm-c-when" role="cell">
        {a.meta}
      </span>
      <span className="ds-pm-c-state" role="cell">
        {a.state ? <span className={`ds-n-state ${a.state.tone}`}>{a.state.text}</span> : null}
      </span>
      <span className="ds-pm-c-act" role="cell">
        <ItemActions label={a.name} selected={picked.includes(a.id)} onSelect={() => toggle(a.id)} />
      </span>
    </div>
  );

  return (
    <div className="ds-pm-page" data-pattern="collection">
      <div className="ds-pm-col" data-skel="内容列 ≤1080">
        <PageHead
          menu={menu}
          crumbs={open ? [{ label: "产物", onClick: () => goFolder(null) }] : undefined}
          title={open ? open.name : "产物"}
          desc={open ? `${open.ws} · ${open.meta}` : "工坊交出的产物和你自己的资料，都在这里。"}
          actions={
            <button type="button" className="btn primary ds-pm-primary">
              <Upload size={16} aria-hidden="true" />
              <span className="ds-pm-primary-t">添加文件</span>
            </button>
          }
        />

        {picked.length ? (
          <div className="ds-pm-tools is-bulk" data-skel="批量条（替换工具栏）">
            <b>已选 {picked.length} 份</b>
            {q ? <span className="ds-pm-bulk-q">在「{q}」的搜索结果里</span> : null}
            <button type="button" className="btn ghost">
              移到项目…
            </button>
            <button type="button" className="btn ghost">
              下载
            </button>
            <span className="ds-pm-grow" />
            <button type="button" className="btn ghost" onClick={() => setPicked([])}>
              取消
            </button>
          </div>
        ) : searching ? (
          <div className="ds-pm-tools is-search" data-skel="工具栏 · 搜索展开">
            <label className="ds-pm-search is-wide">
              <Search aria-hidden="true" />
              <input
                // biome-ignore lint/a11y/noAutofocus: 点了搜索就是要输入；变窄自动展开时不抢焦点
                autoFocus={searchFocus}
                className="field"
                placeholder="搜索产物"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setSearching(false);
                    setQ("");
                  }
                }}
              />
            </label>
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setSearching(false);
                setQ("");
              }}
            >
              取消
            </button>
          </div>
        ) : (
          <div className="ds-pm-tools" data-skel="工具栏 40">
            {open ? null : (
              <Segmented
                label="范围"
                value={scope}
                options={[
                  { value: "all", label: "全部" },
                  { value: "review", label: "等我评审" },
                  { value: "star", label: "收藏" },
                ]}
                onChange={goScope}
              />
            )}
            <span className="ds-pm-grow" />
            <label ref={wideSearch} className="ds-pm-search ds-pm-only-wide">
              <Search aria-hidden="true" />
              <input className="field" placeholder="搜索产物" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <button
              type="button"
              className="iconbtn ds-pm-below-wide"
              aria-label="搜索"
              onClick={() => {
                setSearchFocus(true);
                setSearching(true);
              }}
            >
              <Search aria-hidden="true" />
            </button>
            <button type="button" className="btn ghost ds-pm-above-phone">
              <SlidersHorizontal aria-hidden="true" />
              <span className="ds-pm-above-narrow">筛选</span>
              <span className="badge">1</span>
            </button>
            <div className="ds-pm-view ds-pm-above-phone" role="group" aria-label="视图">
              <button
                type="button"
                className="iconbtn"
                aria-pressed={view === "grid"}
                aria-label="网格"
                onClick={() => setView("grid")}
              >
                <LayoutGrid aria-hidden="true" />
              </button>
              <button
                type="button"
                className="iconbtn"
                aria-pressed={view === "list"}
                aria-label="列表"
                onClick={() => setView("list")}
              >
                <List aria-hidden="true" />
              </button>
            </div>
            <span ref={moreWrap} className="ds-pm-more ds-pm-only-phone">
              <button
                type="button"
                className="iconbtn"
                aria-label="筛选与视图"
                aria-haspopup="menu"
                aria-expanded={more}
                onClick={() => setMore((v) => !v)}
              >
                <Ellipsis aria-hidden="true" />
              </button>
              {more ? (
                <div className="ds-n-menu" role="menu">
                  <button type="button" role="menuitem" onClick={() => setMore(false)}>
                    筛选
                    <span className="badge">1</span>
                  </button>
                  <hr />
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={view === "grid"}
                    onClick={() => {
                      setView("grid");
                      setMore(false);
                    }}
                  >
                    网格 {view === "grid" ? <Check size={14} aria-hidden="true" /> : null}
                  </button>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={view === "list"}
                    onClick={() => {
                      setView("list");
                      setMore(false);
                    }}
                  >
                    列表 {view === "list" ? <Check size={14} aria-hidden="true" /> : null}
                  </button>
                </div>
              ) : null}
            </span>
          </div>
        )}

        {folders.length ? (
          <section className="ds-pm-sec">
            <div className="ds-pm-sechead">
              <h2>工坊产物</h2>
              <div className="ds-n-wschips ds-pm-above-phone">
                {WORKSHOPS.map((w) => (
                  <span key={w.name} className="ds-n-wschip">
                    <WorkshopIcon icon={w.icon} size={18} tile />
                    {w.name}
                    <em>{w.n}</em>
                  </span>
                ))}
              </div>
            </div>
            {view === "grid" ? (
              <div className="ds-pm-grid" data-skel="网格 · 定宽 168，间距 24">
                {folders.map((f) => (
                  <div key={f.id} className="ds-pm-card">
                    <FolderCard f={f} onOpen={() => goFolder(f.id)} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="ds-pm-list" role="group" aria-label="工坊产物">
                {folders.map((f) => (
                  <button key={f.id} type="button" className="ds-pm-row is-folder" onClick={() => goFolder(f.id)}>
                    <span className="ds-pm-c-name">
                      <WorkshopIcon icon={f.icon} size={20} tile />
                      <span className="ds-pm-row-t">
                        <b>{f.name}</b>
                        <small>
                          {f.ws} · {f.meta}
                        </small>
                      </span>
                    </span>
                    <span className="ds-pm-c-where">{f.ws}</span>
                    <span className="ds-pm-c-when">{ARTS.filter((a) => a.folder === f.id).length} 份</span>
                    <span className="ds-pm-c-state" />
                    <span className="ds-pm-c-act" />
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : null}

        <section className="ds-pm-sec">
          <div className="ds-pm-sechead">
            <h2>{open ? "文件" : scope === "all" ? "我的资料" : scope === "review" ? "等我评审" : "收藏"}</h2>
            <span>{shown.length} 份</span>
          </div>
          {shown.length === 0 ? (
            <div className="ds-pm-empty">
              {q ? (
                <>
                  <b>{folders.length ? `文件里没有叫「${q}」的` : `没有叫「${q}」的产物`}</b>
                  <span>换个词试试，或者清空搜索看全部。</span>
                  <button type="button" className="btn sm" onClick={() => setQ("")}>
                    清空搜索
                  </button>
                </>
              ) : (
                <>
                  <b>这里还没有产物</b>
                  <span>工坊交付的产物和你添加的文件会出现在这里。</span>
                </>
              )}
            </div>
          ) : view === "grid" ? (
            <div className="ds-pm-grid">{shown.map(card)}</div>
          ) : (
            <div className="ds-pm-list" role="table" aria-label="产物列表" data-skel="列表行 40">
              <div className="ds-pm-row is-head" role="row">
                <span className="ds-pm-c-name" role="columnheader">
                  名称
                </span>
                <span className="ds-pm-c-where" role="columnheader">
                  位置
                </span>
                <span className="ds-pm-c-when" role="columnheader">
                  更新
                </span>
                <span className="ds-pm-c-state" role="columnheader">
                  状态
                </span>
                <span className="ds-pm-c-act" role="columnheader">
                  <span className="sr-only">操作</span>
                </span>
              </div>
              {shown.map(row)}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ---------- 阅读页（设置）：分区导航 + 阅读列 760 ---------- */

const SECTIONS = ["基本信息", "成员", "通知", "连接", "危险操作"];

function ReadingPage({ compact, openDrawer }: { compact: boolean; openDrawer: () => void }) {
  const [sec, setSec] = useState("通知");
  const [mail, setMail] = useState(true);
  const [digest, setDigest] = useState(false);
  const [when, setWhen] = useState<"now" | "daily">("now");
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2000);
    return () => clearTimeout(t);
  }, [saved]);
  const changed = (fn: () => void) => {
    fn();
    setSaved(true);
  };
  return (
    <div className="ds-pm-page" data-pattern="reading">
      <div className="ds-pm-col">
        <PageHead
          menu={<MenuBtn show={compact} onClick={openDrawer} />}
          crumbs={[{ label: "海报工坊" }]}
          title="设置"
          desc="工坊的成员、通知和连接。改了就生效。"
        />
        <div className="ds-pm-split">
          <nav className="ds-pm-secnav" aria-label="分区" data-skel="分区导航 200">
            {SECTIONS.map((s) => (
              <button key={s} type="button" aria-current={s === sec ? "page" : undefined} onClick={() => setSec(s)}>
                {s}
              </button>
            ))}
          </nav>
          <label className="ds-pm-secselect">
            <span className="sr-only">分区</span>
            <select className="select" value={sec} onChange={(e) => setSec(e.target.value)}>
              {SECTIONS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <div className="ds-pm-read" data-skel="阅读列 ≤760">
            <h2>{sec}</h2>
            <p className="ds-pm-secdesc">谁在什么时候收到工坊的消息。每个人还能在自己的设置里关掉。</p>
            <div className="ds-pm-rows">
              <label className="ds-pm-setrow">
                <span>
                  <b>有产物等人评审时发邮件</b>
                  <small>发给这一阶段的评审人</small>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  className="switch"
                  checked={mail}
                  onChange={(e) => changed(() => setMail(e.target.checked))}
                />
              </label>
              <label className="ds-pm-setrow">
                <span>
                  <b>每周一发一封周报</b>
                  <small>上周交了什么、批了什么、还卡在哪</small>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  className="switch"
                  checked={digest}
                  onChange={(e) => changed(() => setDigest(e.target.checked))}
                />
              </label>
              <fieldset className="ds-pm-setrow is-col">
                <legend>
                  <b>意见提醒</b>
                  <small>别人在你的产物上提意见时</small>
                </legend>
                <div className="ds-n-picks">
                  {(
                    [
                      ["now", "马上提醒", "每条意见都提醒一次"],
                      ["daily", "每天汇总", "下午六点合成一条"],
                    ] as const
                  ).map(([v, t, d]) => (
                    <label key={v} className={when === v ? "ds-n-pick is-on" : "ds-n-pick"}>
                      <input
                        type="radio"
                        className="radio"
                        name="when"
                        checked={when === v}
                        onChange={() => changed(() => setWhen(v))}
                      />
                      <span>
                        <b>{t}</b>
                        <small>{d}</small>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="ds-pm-setrow is-col">
                <label htmlFor="ds-pm-hook">
                  <b>转发到群</b>
                  <small>填群机器人的地址，留空就不转发</small>
                </label>
                <input id="ds-pm-hook" className="field" placeholder="例如 https://open.example.com/hook/…" />
              </div>
            </div>
          </div>
        </div>
      </div>
      {saved ? (
        <div className="ds-n-toast ds-pm-toast" role="status">
          已保存
        </div>
      ) : null}
    </div>
  );
}

/* ---------- 工作台（项目页）：只定骨架，细节归项目页头 ---------- */

export function WorkbenchPage({
  compact,
  openDrawer,
  onContext,
}: {
  compact: boolean;
  openDrawer: () => void;
  /** Context 入口；不传时按钮只是摆着（页面模式页里只看骨架）。 */
  onContext?: () => void;
}) {
  const [side, setSide] = useState<"none" | "flow" | "right">("none");
  const [tab, setTab] = useState<"doc" | "flow" | "right">("doc");
  return (
    <div className="ds-pm-wb" data-pattern="workbench">
      <header className="ds-pm-wbhead" data-skel="项目页头 48 · 三区（已定稿）">
        <div className="ds-pm-z id" data-skel="身份">
          <MenuBtn show={compact} onClick={openDrawer} />
          <nav className="crumbs ds-pm-wbcrumb" aria-label="位置">
            <ol>
              <li className="ws">
                <a href="#ws" onClick={(e) => e.preventDefault()}>
                  <WorkshopIcon icon="genre:jazz" size={20} tile />
                  <span className="ds-pm-wsname">海报工坊</span>
                </a>
              </li>
              <li>
                <span aria-current="page" className="ds-pm-pname">
                  春季读书会海报
                </span>
              </li>
            </ol>
          </nav>
          <span className="ds-pm-avs">
            <Avatar id="u-lin" name="林夏" size="md" />
            <Avatar id="u-zhou" name="周屿" size="md" />
            <Avatar id="rondo" name="Rondo" agent size="md" />
            <span className="more">+2</span>
          </span>
        </div>
        <div className="ds-pm-z art" data-skel="当前产物">
          <button type="button" className="btn ghost ds-pm-ver" title="变更历史">
            <History aria-hidden="true" />
            <span className="t1">海报文案</span>
            <span className="t1">·</span>
            <span>第 3 版</span>
          </button>
          <button type="button" className="chip s-open ds-pm-approve" onClick={() => setSide(side === "right" ? "none" : "right")}>
            等你批准
          </button>
          <button type="button" className="btn primary ds-pm-primary" title="提意见（C）">
            <MessageSquarePlus aria-hidden="true" />
            <span className="ds-pm-primary-t">提意见</span>
            <span className="badge warn">2</span>
          </button>
        </div>
        <div className="ds-pm-z proj" data-skel="项目">
          <button type="button" className="btn ghost ds-pm-ctx" title="Context：产物、文件、记忆" onClick={onContext}>
            <Layers aria-hidden="true" />
            <span className="t">Context</span>
          </button>
          <button
            type="button"
            className="iconbtn ds-pm-flowbtn"
            aria-label="流程"
            aria-pressed={side === "flow"}
            onClick={() => setSide(side === "flow" ? "none" : "flow")}
          >
            <Workflow aria-hidden="true" />
          </button>
          <button type="button" className="iconbtn" aria-label="更多">
            <Ellipsis aria-hidden="true" />
          </button>
        </div>
      </header>
      <div className="ds-pm-notice" data-skel="提醒带">
        <Bell size={14} aria-hidden="true" />
        <span className="ds-pm-ell">2 条提醒：「文案」等你批准 · 平台更新了 2 个协作功能</span>
      </div>
      <div className={`ds-pm-panels show-${side} tab-${tab}`}>
        <aside className="ds-n-panel ds-pm-p flow" data-skel="工坊决定的栏">
          <div className="ds-n-panelhead">流程</div>
          {["素材", "文案", "设计", "定稿"].map((s, i) => (
            <div key={s} className={i === 1 ? "ds-n-stage is-current" : "ds-n-stage"}>
              <i className={i === 0 ? "ok" : i === 1 ? "warn" : undefined}>{i === 0 ? "✓" : i + 1}</i>
              {s}
              <small>{i === 0 ? "3" : i === 1 ? "待评审" : "未开始"}</small>
            </div>
          ))}
        </aside>
        <section className="ds-n-panel ds-pm-p doc" aria-label="作品" data-skel="作品（主角）">
          <div className="ds-pm-doc">
            <div className="ds-n-mark">
              <i>2</i>文案 · <b>待评审</b>
            </div>
            <h2>海报文案</h2>
            <p className="ds-pm-docinfo">Rondo · 今天 21:40 · 第 3 版</p>
            <h3>想要的感觉</h3>
            <p>
              安静、不催促。像周末午后路过阅览室
              <span className="ds-pm-pinat">
                <span className="ds-n-pin open">1</span>
              </span>
              ，看见有人在窗边读书，于是也想坐下来。画面留白多，字少。
            </p>
            <h3>三段文案</h3>
            <ul>
              <li>
                <strong>主标题</strong>：一起把春天读完
              </li>
              <li>
                <strong>副标题</strong>：四月 · 每周六 14:00 · 三楼阅览室
              </li>
              <li>
                <strong>行动</strong>：扫码报名，每期 40 个名额
              </li>
            </ul>
          </div>
        </section>
        <aside className="ds-n-panel ds-pm-p right" data-skel="工坊决定的栏">
          <div className="ds-n-panelhead">批准</div>
          <div className="ds-n-approve">
            <div className="ds-n-approve-head">
              文案 · 批准<span className="ds-n-state warn">等你批</span>
            </div>
            <p>三段文案定下来以后进设计阶段。</p>
            <div className="ds-n-approve-acts">
              <button type="button" className="btn sm">
                批准
              </button>
              <button type="button" className="btn sm">
                打回
              </button>
            </div>
          </div>
        </aside>
        {side !== "none" ? (
          <button type="button" className="ds-pm-scrim in-panels" aria-label="收起" onClick={() => setSide("none")} />
        ) : null}
      </div>
      <nav className="ds-pm-tabbar" aria-label="面板" data-skel="手机：底部切换">
        {(
          [
            ["flow", "流程"],
            ["doc", "作品"],
            ["right", "批准"],
          ] as const
        ).map(([v, t]) => (
          <button key={v} type="button" aria-pressed={tab === v} onClick={() => setTab(v)}>
            {t}
          </button>
        ))}
      </nav>
    </div>
  );
}

/* ---------- 规则表 ---------- */

const TIERS: [string, string, string, string][] = [
  ["宽", "≥ 960", "40", "侧栏常驻；内容列居中、最宽 1080；工具栏全部露出"],
  ["中", "720 – 959", "32", "搜索收成图标，点开占满工具栏；工作台的次栏收成页头入口（这里是「等你批准」）"],
  ["窄", "600 – 719", "24", "次要按钮只留图标（主动作除外）；列表去掉「位置」列；阅读页分区导航变下拉；工作台两侧栏都收起"],
  ["手机", "< 600", "16", "单列；次要动作、筛选与视图进「⋯」；网格两列等分；面包屑只留「‹ 上一层」；工作台用底部切换"],
];

const PLACES: [string, string, string][] = [
  ["这一页最该做的事", "页头右侧，墨色实心，全页唯一", "手机：只留图标，仍是墨色"],
  ["页面级的次要动作", "页头右侧，透明底；超过两个收进「⋯」", "窄档只留图标，手机全部进「⋯」"],
  ["范围与视图", "工具栏：左边分段（范围），右边搜索、筛选、视图", "见上表各档"],
  ["条目上的动作", "悬停或聚焦时出现在条目右上角「⋯」，左上角是选择框", "触屏一直显示「⋯」，选择从「⋯」进入"],
  ["批量动作", "选了一项后，批量条替换工具栏，「取消」在最右", "不变"],
  ["危险操作", "「⋯」菜单最后一项，红字，点了先确认", "不变"],
];

/* ---------- 页面 ---------- */

export function PatternsPage() {
  const [pattern, setPattern] = useState<Pattern>("collection");
  const [width, setWidth] = useState<Width>(() =>
    typeof window !== "undefined" && window.innerWidth < 700 ? 390 : 1440,
  );
  const [skel, setSkel] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const paused = usePaused();
  const compact = width <= 860;
  const t = tierOf(width);
  useEffect(() => {
    if (!compact) setDrawer(false);
  }, [compact]);
  const page =
    pattern === "collection" ? (
      <CollectionPage compact={compact} openDrawer={() => setDrawer(true)} />
    ) : pattern === "reading" ? (
      <ReadingPage compact={compact} openDrawer={() => setDrawer(true)} />
    ) : (
      <WorkbenchPage compact={compact} openDrawer={() => setDrawer(true)} />
    );
  return (
    <article className={`ds-article ds-wide ds-demo ds-pm${skel ? " is-skel" : ""}${paused ? " is-still" : ""}`}>
      <Crumbs items={[{ label: "Band Design", to: "/" }]} current="页面模式" />
      <h1 className="ds-pagehead">
        页面模式<span className="ds-demo-draft">草案</span>
      </h1>
      <p className="ds-lede">
        token、类、组件之上的一层：一个页面怎么搭。先读原则，再选三种骨架之一，按四档宽度排好、把动作放到该放的地方。
        <a href={href("/patterns/project-header")}>项目页头</a>、Context 页都只用这一层来拼。
      </p>

      <h2 className="ds-pm-h2">原则</h2>
      <p className="ds-pm-lead">
        Band 是一支乐队围着同一份乐谱排练：乐谱是产物，排练号是意见，全队踩同一个节拍。下面每一条都从这个画面来，分「看起来」和「用起来」两句，最后一句是评审时的自查办法。乐队只进视觉（图标、形状、动效），界面上的字照旧直白。
      </p>
      <Rules />

      <h2 className="ds-pm-h2">三种骨架，四档宽度</h2>
      <p className="ds-pm-lead">
        窗口按真实宽度画，放不下就整体缩小，所以每一档都是真排出来的。宽档看的是<b>主区</b>的宽度（容器查询），不是屏幕宽度：同一个页面放进窄一点的停靠区，也按同一套规则重排。
      </p>
      <div className="ds-demo-bar ds-pm-bar">
        {/* 页面上的两个切换用 Band Design 的 .seg；窗口里画的页面自己的分段（集合页的范围切换）是示例的一部分，不动 */}
        {/* biome-ignore lint/a11y/useSemanticElements: 一组切换按钮，不是表单 */}
        <div className="seg" role="group" aria-label="骨架">
          {PATTERN_OPTIONS.map((o) => (
            <button key={o.value} type="button" aria-pressed={pattern === o.value} onClick={() => setPattern(o.value)}>
              {o.label}
            </button>
          ))}
        </div>
        {/* biome-ignore lint/a11y/useSemanticElements: 一组切换按钮，不是表单 */}
        <div className="seg" role="group" aria-label="窗口宽度">
          {WIDTHS.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={`${width}` === o.value}
              onClick={() => setWidth(Number(o.value) as Width)}
            >
              {o.label}
            </button>
          ))}
        </div>
        <label className="choice">
          <input type="checkbox" className="checkbox" checked={skel} onChange={(e) => setSkel(e.target.checked)} />
          标出骨架
        </label>
        <span className="ds-demo-grow" />
        <span className="ds-pm-readout">
          主区 {t.main}px · <b>{t.tier}</b>档 · 边距 {t.pad}
        </span>
      </div>
      <Stage width={width}>
        <Shell
          width={width}
          pattern={pattern}
          setPattern={setPattern}
          drawer={drawer}
          setDrawer={setDrawer}
        >
          {page}
        </Shell>
      </Stage>
      <p className="ds-pm-hint">
        {pattern === "collection"
          ? "悬停卡片看选择框与「⋯」；勾一张看批量条；切到 1024 / 720 / 390 看搜索、筛选、视图怎么收。"
          : pattern === "reading"
            ? "拨开关或选一项：改了就生效，底部一句「已保存」。切到 720 看分区导航变成下拉。"
            : "工作台的栏归工坊布局，这里次栏是「批准」、主栏是「流程」。切到 1024 看次栏收成「等你批准」，720 看两侧都收起，390 看底部切换。"}
      </p>

      <div className="ds-pm-two">
        <section>
          <h2 className="ds-pm-h2">四档宽度</h2>
          <table className="ds-pm-table">
            <thead>
              <tr>
                <th>档</th>
                <th>主区宽</th>
                <th>边距</th>
                <th>怎么排</th>
              </tr>
            </thead>
            <tbody>
              {TIERS.map((r) => (
                <tr key={r[0]}>
                  <td>
                    <b>{r[0]}</b>
                  </td>
                  <td className="num">{r[1]}</td>
                  <td className="num">{r[2]}</td>
                  <td>{r[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="ds-pm-note">
            外壳另有一条：窗口 ≤ 860 时侧栏变抽屉，页头最左出现侧栏按钮。600 与 <code>NARROW_QUERY</code> 对齐；页面里不再写别的断点。
          </p>
        </section>
        <section>
          <h2 className="ds-pm-h2">动作放在哪</h2>
          <table className="ds-pm-table">
            <thead>
              <tr>
                <th>动作</th>
                <th>放在</th>
                <th>窄的时候</th>
              </tr>
            </thead>
            <tbody>
              {PLACES.map((r) => (
                <tr key={r[0]}>
                  <td>
                    <b>{r[0]}</b>
                  </td>
                  <td>{r[1]}</td>
                  <td>{r[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <h2 className="ds-pm-h2">一行控件的规矩</h2>
      <ul className="ds-pm-bullets">
        <li>
          页头与工具栏里只有两种外形：唯一的墨色主按钮，其余全是透明底控件（悬停才出浅底）。范围切换用分段，是唯一带底槽的件；不混用灰底的 <code>.btn</code> 与 <code>.select</code>。
        </li>
        <li>控件统一高 32，图标 16，字号 <code>--fs-ui</code>；头像 24、工坊图标底板 20，和控件中线对齐。字号上只有页面标题单独一档。</li>
        <li>区与区之间只靠留白：页头内 24，区内 8；页头到工具栏 20，工具栏到内容 24，分节之间 32。</li>
        <li>
          面包屑只在第二层及以下出现，分隔用「›」，最后一段是当前页（不是链接，就是这一页的 h1 文字）；中间段放不下时截断，手机上只留「‹ 上一层」。
        </li>
        <li>网格与列表是同一份数据的两种看法：切换不丢选择、不丢搜索词，记住每个人在这一页上的选择。网格 auto-fill、最小 168、间距 24，手机档以上卡片定宽不拉伸，手机两列等分；列表行高 40（--row-roomy），列随档位减少。</li>
      </ul>
    </article>
  );
}
