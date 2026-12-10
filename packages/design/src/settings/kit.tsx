import { Drawer, DrawerBackdrop, DrawerContent, DrawerTitle } from "@ui-sdk/react/drawer";
import { ArrowUpRight, ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type Ref,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Icon } from "../icon";
import { PLUGIN_FALLBACK_ICON } from "../icon-words";
/**
 * 设置与表单的展示件：
 * 只认 props，不读 ctx、不发请求，设计站从 `/components` 子路径引来演示。
 *
 * 设置分区与表单统一使用这里的组件。读 ctx 的接线
 * （未保存就离开、跨页提示、按 ctx 跳转的外框）在 `./frame.tsx`，从包入口引。
 *
 * 类名保留 `band-sf-*`：e2e、走查脚本与已钉版本的插件按这些类找元素。样式在同目录 `settings.css`，随模块注入。
 */
import { withImeGuard } from "../ime";
import { SearchField } from "../search/SearchField";
import { Pending, Skeleton, SkeletonRegion } from "../skeleton/Skeleton";
import { ErrorNote } from "../ui";
import "./settings.css";

/** 一次页内跳转的目标：页键与地址参数，由调用方交给宿主。 */
export interface SettingsTarget {
  page: string;
  params?: Record<string, string>;
}

/** 导航里的一项（分区导航的链接）。 */
export interface SettingsNavItem extends SettingsTarget {
  slug: string;
  title: string;
  href: string;
  /** 启用整列图标的行首图标；同列启用后，未提供者用插件兜底。 */
  icon?: LucideIcon | undefined;
  /** 给读屏与设置搜索的一句说明，不单独显示。 */
  summary?: string | undefined;
  /** 右侧 16px 状态符号（同侧栏），可选。 */
  glyph?: ReactNode;
  /** 设置弹窗里搜索匹配的关键词（来自 plugin.yaml 的 keywords），可选。 */
  keywords?: readonly string[];
}

export interface SettingsGroup {
  group: string;
  sections: readonly SettingsNavItem[];
}

/** 页头上方那行返回（`‹ 设置`、`‹ 列表名`）。 */
export interface SettingsBackTarget extends SettingsTarget {
  label: string;
  href: string;
}

/** 弹窗导航底部的说明文档链接。 */
export interface SettingsHelpDoc {
  label: string;
  href: string;
}

/** 搜索结果的一项：`match` 是在右侧标出的关键词或组名；标题与读屏说明不另标出。 */
export interface SettingsSearchHit {
  group: string;
  section: SettingsNavItem;
  match: string;
}

/**
 * 按搜索词过滤设置分区：匹配分区名、组名、关键词与读屏说明（不分大小写子串）。
 * 只有关键词与组名命中会在右侧另标提示。
 */
export function filterSettingsSections(
  groups: readonly SettingsGroup[],
  query: string,
): SettingsSearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits: SettingsSearchHit[] = [];
  for (const g of groups) {
    for (const s of g.sections) {
      if (s.title.toLowerCase().includes(q)) {
        hits.push({ group: g.group, section: s, match: "" });
        continue;
      }
      const kw = s.keywords?.find((k) => k.toLowerCase().includes(q));
      if (kw) {
        hits.push({ group: g.group, section: s, match: kw });
        continue;
      }
      if (g.group.toLowerCase().includes(q)) {
        hits.push({ group: g.group, section: s, match: g.group });
      } else if (s.summary?.toLowerCase().includes(q)) {
        hits.push({ group: g.group, section: s, match: "" });
      }
    }
  }
  return hits;
}

function SettingsNavLabel({
  section,
  showIcons,
}: { section: SettingsNavItem; showIcons: boolean }) {
  const summary = section.summary?.trim();
  const name = (
    <>
      {section.title}
      {summary ? <span className="sr-only">，{summary}</span> : null}
    </>
  );
  if (!showIcons) return name;
  return (
    <>
      <span className="band-sf-ic">
        <Icon icon={section.icon ?? PLUGIN_FALLBACK_ICON} />
      </span>
      <span className="band-sf-nm">{name}</span>
    </>
  );
}

type Navigate = (target: SettingsTarget) => void;

/** 只在主键上点（没按修饰键）时走页内跳转；其余交给浏览器（新标签页）。 */
export function settingsLinkHandler(go: Navigate | undefined, target: SettingsTarget) {
  return (e: ReactMouseEvent<HTMLAnchorElement>) => {
    if (!go) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(target);
  };
}

function assignRef<T>(ref: Ref<T> | undefined, value: T | null): void {
  if (!ref) return;
  if (typeof ref === "function") ref(value);
  else (ref as { current: T | null }).current = value;
}

/**
 * 四个作用域共用的骨架（稿 §3.1、§3.7；设置弹窗 note）：左边分区导航、右边内容。作用域只决定导航头与分区名单；
 * 摆法与手机宽度（600px）下的两页切换不变。导航是链接列表（`aria-current="page"`），不是 tablist。
 * `frame="dialog"` 时不画导航头（标题在弹窗头部），导航顶画 `SearchField`、导航底画说明文档链接，手机档的「‹ 设置」挪到弹窗头部。
 */
export function SettingsLayout({
  navLabel,
  title,
  obj,
  crumb,
  groups,
  current,
  view = "page",
  frame = "page",
  helpDoc,
  searchQuery,
  onSearchChange,
  searchInputRef,
  back,
  backMobile,
  onNavigate,
  mainRef,
  children,
}: {
  /** 分区导航的 aria-label（「设置分区」「项目设置分区」）。 */
  navLabel: string;
  title: string;
  /** 导航头第二行（「只有你看得到这里」）。 */
  obj?: ReactNode;
  /** 导航头上方的面包屑；项目、工坊作用域的对象头沿用页面顶栏，一般不传。 */
  crumb?: ReactNode;
  groups: readonly SettingsGroup[];
  /** 当前分区的 slug；目录页不传。 */
  current?: string | undefined;
  /** @default "page" */
  view?: "page" | "index";
  /**
   * 所在外框：`page` 整页（默认），`dialog` 设置弹窗。
   * @default "page"
   */
  frame?: "page" | "dialog";
  /** 弹窗导航底部的当前分区说明文档链接（新标签页打开）。 */
  helpDoc?: SettingsHelpDoc | undefined;
  /** 受控搜索词（不传时组件内部维护）。 */
  searchQuery?: string | undefined;
  /** 受控搜索词变化回调。 */
  onSearchChange?: ((value: string) => void) | undefined;
  /** 搜索输入框的 ref（弹窗打开时聚焦用）。 */
  searchInputRef?: Ref<HTMLInputElement> | undefined;
  /** 详情 / 新增页头上的「‹ 列表名」：宽窄都画（稿 §3.2）。 */
  back?: SettingsBackTarget | undefined;
  /** 分区页给手机宽度的「‹ 设置」：只在窄屏画（稿 §3.7）；`frame="dialog"` 时由弹窗头部画，此处不重复。 */
  backMobile?: SettingsBackTarget | undefined;
  /** 页内跳转；不给就按普通链接走。 */
  onNavigate?: Navigate;
  /** 内容区的 ref（接线层在上面装未保存离开的守卫）。 */
  mainRef?: Ref<HTMLElement>;
  children: ReactNode;
}) {
  const [innerQuery, setInnerQuery] = useState("");
  const controlled = searchQuery !== undefined;
  const query = controlled ? searchQuery : innerQuery;
  const setQuery = (next: string) => {
    if (!controlled) setInnerQuery(next);
    onSearchChange?.(next);
  };
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dialog = frame === "dialog";
  const trimmed = query.trim();
  const hits = dialog && trimmed ? filterSettingsSections(groups, trimmed) : [];
  // 搜索只过滤行，不改变原列是否启用图标；全列未配置时保留原来的纯文字布局。
  const showIcons = groups.some((group) => group.sections.some((section) => section.icon));

  // 弹窗模式下按 `/` 聚焦搜索框（焦点不在输入控件里时）
  useEffect(() => {
    if (!dialog) return;
    const onKey = withImeGuard((e: KeyboardEvent) => {
      if (e.defaultPrevented || e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t?.isContentEditable || t?.matches("input, textarea, select")) return;
      const input = inputRef.current;
      if (!input || input.offsetParent === null) return;
      e.preventDefault();
      input.focus();
    });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog]);

  const onSearchKeyDown = withImeGuard((e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape" && query !== "") {
      e.preventDefault();
      e.stopPropagation();
      setQuery("");
      return;
    }
    if (e.key === "Enter" && hits.length > 0) {
      e.preventDefault();
      const first = hits[0];
      if (first) onNavigate?.(first.section);
    }
  });

  const navBody =
    dialog && trimmed ? (
      <div className="band-sf-grp">
        <span>搜索结果</span>
        {hits.length > 0 ? (
          hits.map((h) => (
            <a
              key={h.section.slug}
              href={h.section.href}
              className="band-sf-hit"
              aria-current={h.section.slug === current ? "page" : undefined}
              onClick={settingsLinkHandler(onNavigate, h.section)}
            >
              <SettingsNavLabel section={h.section} showIcons={showIcons} />
              {h.match ? <small>{h.match}</small> : null}
              <span className="band-sf-chev" aria-hidden="true">
                <Icon icon={ChevronRight} />
              </span>
            </a>
          ))
        ) : (
          <p className="band-sf-none">没有匹配「{trimmed}」的设置项。</p>
        )}
      </div>
    ) : (
      <>
        {groups.map((g) => (
          <div className="band-sf-grp" key={g.group}>
            <span>{g.group}</span>
            {g.sections.map((s) => (
              <a
                key={s.slug}
                href={s.href}
                aria-current={s.slug === current ? "page" : undefined}
                onClick={settingsLinkHandler(onNavigate, s)}
              >
                <SettingsNavLabel section={s} showIcons={showIcons} />
                {s.glyph ?? null}
                <span className="band-sf-chev" aria-hidden="true">
                  <Icon icon={ChevronRight} />
                </span>
              </a>
            ))}
          </div>
        ))}
      </>
    );

  return (
    <div
      className="band-sf"
      data-view={view}
      data-frame={dialog ? "dialog" : undefined}
      data-icons={showIcons ? "" : undefined}
    >
      {dialog ? (
        <div className="band-sf-nav">
          <SearchField
            ref={(node) => {
              inputRef.current = node;
              assignRef(searchInputRef, node);
            }}
            value={query}
            onChange={setQuery}
            label="搜索设置"
            placeholder="搜索设置"
            shortcut="/"
            autoComplete="off"
            onKeyDown={onSearchKeyDown}
          />
          <nav className="band-sf-nav-list" aria-label={navLabel}>
            {navBody}
          </nav>
          {!trimmed && helpDoc ? (
            <div className="band-sf-navfoot">
              <a href={helpDoc.href} target="_blank" rel="noopener noreferrer">
                {helpDoc.label}
                <Icon icon={ArrowUpRight} />
              </a>
            </div>
          ) : null}
        </div>
      ) : (
        <nav className="band-sf-nav" aria-label={navLabel}>
          <div className="band-sf-head">
            {crumb ? <div className="band-sf-crumb">{crumb}</div> : null}
            <span className="band-sf-title">{title}</span>
            {!crumb && obj ? <span className="band-sf-obj">{obj}</span> : null}
          </div>
          {navBody}
        </nav>
      )}
      <div className="band-sf-scroll">
        <main className="band-sf-main" data-view={view} ref={mainRef}>
          {view === "page" && back ? <SettingsBack target={back} onNavigate={onNavigate} /> : null}
          {!dialog && view === "page" && backMobile ? (
            <SettingsBack target={backMobile} onNavigate={onNavigate} mobileOnly />
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}

/** 「‹ 列表名」：详情、新增页头上方；`mobileOnly` 是只在手机宽度画的「‹ 设置」。 */
export function SettingsBack({
  target,
  onNavigate,
  mobileOnly = false,
}: {
  target: SettingsBackTarget;
  onNavigate?: Navigate | undefined;
  /** @default false */
  mobileOnly?: boolean;
}) {
  return (
    <a
      className={mobileOnly ? "band-sf-back band-sf-back-m" : "band-sf-back"}
      href={target.href}
      onClick={settingsLinkHandler(onNavigate, target)}
    >
      <Icon icon={ChevronLeft} /> {target.label}
    </a>
  );
}

/** 页头：标题（分区名）+ 一句说明这里管什么、谁看得到 + 主操作（靠右，一页最多一个）。 */
export function SettingsHead({
  title,
  desc,
  action,
}: {
  title: ReactNode;
  desc?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="band-sf-h">
      <div>
        <h1>{title}</h1>
        {desc ? <p>{desc}</p> : null}
      </div>
      {action ? <div className="band-sf-h-a">{action}</div> : null}
    </div>
  );
}

/** 列表：行不画框不画线，悬停垫浅底；整行进详情。 */
export function SettingsRows({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul className="band-sf-rows" aria-label={label}>
      {children}
    </ul>
  );
}

/** 开发构建里提醒一次：整行链接的 ::after 铺满这一行，会盖住 extra 里的控件。生产构建不打。 */
let warnedExtra = false;
function warnExtraWithOpen(): void {
  const env = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV;
  if (warnedExtra || env === undefined || env === "production") return;
  warnedExtra = true;
  console.warn("SettingsRow：extra 与 onOpen 不要同时给，整行链接会盖住展开的那一块");
}

/**
 * 一行：（可选的头像 / 图标位）名称 + 标记 / 一行元信息 / 右端最多一个快捷操作 + 进详情的箭头。
 * 给了 `onOpen` 时整行可点。
 */
export function SettingsRow({
  title,
  tags,
  meta,
  actions,
  leading,
  href,
  onOpen,
  mono = false,
  isNew = false,
  extra,
}: {
  title: ReactNode;
  tags?: ReactNode;
  meta?: readonly ReactNode[];
  actions?: ReactNode;
  /** 名称左边的头像或图标（成员行用 `Avatar`），占两行高。 */
  leading?: ReactNode;
  href?: string;
  onOpen?: () => void;
  /** @default false */
  mono?: boolean;
  /**
   * 刚保存的那一行垫 `--ok-soft`（回列表时标出来）。
   * @default false
   */
  isNew?: boolean;
  /** 行内展开的一块，占满整行宽。画它时别给 `onOpen`：整行链接会盖住它。 */
  extra?: ReactNode;
}) {
  if (extra && onOpen) warnExtraWithOpen();
  const name = <b className={mono ? "band-sf-mono" : undefined}>{title}</b>;
  const cls = ["band-sf-row", leading ? "has-lead" : "", isNew ? "is-new" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <li className={cls}>
      {leading ? <div className="band-sf-row-l">{leading}</div> : null}
      <div className="band-sf-row-t">
        {onOpen ? (
          <a
            className="band-sf-row-link"
            href={href ?? "#"}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              onOpen();
            }}
          >
            {name}
          </a>
        ) : (
          name
        )}
        {tags}
      </div>
      <div className="band-sf-row-a">
        {actions}
        {onOpen ? (
          <span className="band-sf-chev" aria-hidden="true">
            <Icon icon={ChevronRight} />
          </span>
        ) : null}
      </div>
      {meta && meta.length > 0 ? (
        <div className="band-sf-row-m">
          {meta.map((m, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 元信息是一串短句，没有稳定 id
            <span key={i}>{m}</span>
          ))}
        </div>
      ) : null}
      {extra ? <div className="band-sf-row-x">{extra}</div> : null}
    </li>
  );
}

export interface SettingsFact {
  key: string;
  value: ReactNode;
}

/** 详情概况：定义列表，不画框。 */
export function SettingsFacts({ items }: { items: readonly SettingsFact[] }) {
  return (
    <dl className="band-sf-facts">
      {items.map((f) => (
        <div key={f.key} className="band-sf-fact">
          <dt>{f.key}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 一节：`h2` + 可选的一句说明 + 内容；节与节之间留白，不画线、不套卡（稿 §3.1）。 */
export function SettingsSection({
  title,
  desc,
  children,
}: {
  title: string;
  desc?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="band-sf-sec" aria-label={title}>
      <h2>{title}</h2>
      {desc ? <p>{desc}</p> : null}
      {children}
    </section>
  );
}

/**
 * 只有一份设置的分区（提醒、批准）：不分节、不画 h2（稿 §3.2），控件、说明与反馈竖排。
 * 名字给 `aria-label`；里面要成组的控件自己放 `fieldset`（组件抹掉它的默认框）。
 */
export function SettingsSingle({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="band-sf-one" aria-label={label}>
      {children}
    </section>
  );
}

/** 一排勾选（`.choice`）：自动折行。 */
export function SettingsChoices({ children }: { children: ReactNode }) {
  return <div className="band-sf-choices">{children}</div>;
}

/** 起点选项块的一项：标题加一句说明。 */
export interface SettingsPick<T extends string> {
  value: T;
  label: ReactNode;
  line?: ReactNode;
}

/**
 * 选项块（单选）：一排块，每块一句标题、一句说明，选中的块 `--accent-soft` 底加 2px `--accent` 内描边；
 * 用在「先选类型，下面再填该填的字段」的表单最前面（设置体系 §4.1；新建工坊的「从哪开始」）。
 * 单选按钮藏起来（`.sr-only`），块本身是 `label`，键盘方向键照原生单选走。≤599 宽一列。
 */
export function SettingsPicks<T extends string>({
  label,
  value,
  onChange,
  options,
  disabled = false,
}: {
  label: ReactNode;
  value: T;
  onChange: (value: T) => void;
  options: readonly SettingsPick<T>[];
  /** @default false */
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="band-sf-fld">
      <span className="band-sf-blks-l" id={`${id}-l`}>
        {label}
      </span>
      <div
        className={`band-sf-blks band-sf-blks-${options.length === 2 || options.length === 4 ? 2 : 3}`}
        role="radiogroup"
        aria-labelledby={`${id}-l`}
      >
        {options.map((o) => (
          <label key={o.value} className={o.value === value ? "band-sf-blk is-on" : "band-sf-blk"}>
            <input
              type="radio"
              className="sr-only"
              name={id}
              value={o.value}
              checked={o.value === value}
              disabled={disabled}
              onChange={() => onChange(o.value)}
            />
            <b>{o.label}</b>
            {o.line ? <small>{o.line}</small> : null}
          </label>
        ))}
      </div>
    </div>
  );
}

/** 危险操作区：只在详情页最下面，每项一行（动作 + 后果一句 + 按钮），按钮是 `.btn.danger`（稿 §3.6）。 */
export function SettingsDanger({ children }: { children: ReactNode }) {
  return (
    <section className="band-sf-dz" aria-label="危险操作">
      <h2>危险操作</h2>
      {children}
    </section>
  );
}

export function SettingsDangerRow({
  title,
  note,
  action,
}: {
  title: ReactNode;
  note: ReactNode;
  action: ReactNode;
}) {
  return (
    <div className="band-sf-dz-r">
      <div>
        <b>{title}</b>
        <span>{note}</span>
      </div>
      {action}
    </div>
  );
}

/**
 * 加载：页头照常画，内容区画表单形的区域骨架（三行「标签 + 输入」），等待短于 200ms 不画，读屏听到 `text`。
 * 随读取态整体卸载，只有延迟、没有最短停留。设置分区的形状大同小异，
 * 所以不分页各画一份；形状定不下来的区域才用五线谱 `.tuning` 兜底（第 5 条）。
 */
export function SettingsLoading({ text }: { text: string }) {
  return <Pending pending label={text} fallback={<SettingsLoadingRows />} />;
}

/** 表单形骨架的三行（标签 + 输入）：`SettingsLoading` 延迟之后画的那一块，不带延迟。 */
export function SettingsLoadingRows() {
  return (
    <div className="band-sf-load">
      {[0, 1, 2].map((i) => (
        <div className="band-sf-load-row" key={i}>
          <Skeleton shape="line" width={i === 1 ? 96 : 120} />
          <Skeleton shape="block" height={32} />
        </div>
      ))}
    </div>
  );
}

/**
 * 同一块骨架，不带 React 计时：给没有 React 实例推进 `Pending` 的地方（外壳切页的静态过渡层）用，
 * 延迟由调用方的 CSS 管（外壳的 `.band-shell-skel`，200ms 后才出现）。读屏文字 `text` 在里面。
 */
export function SettingsLoadingStatic({ text, head }: { text: string; head?: boolean }) {
  const region = (
    <SkeletonRegion label={text}>
      <SettingsLoadingRows />
    </SkeletonRegion>
  );
  // `head`：先占一块页头（真页内容区第一块是 `SettingsHead`，其下才是读取块），两块的位置从过渡层到真页不变
  if (!head) return region;
  return (
    <div className="band-sf-static">
      <SettingsHeadStatic />
      {region}
    </div>
  );
}

/**
 * 页头的占位：标题一行、说明一行，高度与 `SettingsHead`（有说明时）一致。
 * 外壳切页的静态过渡层用它把内容区第一块占住，真页的页头出来时下面的读取块不错位；延迟由调用方的 CSS 管。
 */
function SettingsHeadStatic() {
  return (
    <div className="band-sf-h band-sf-h-static" aria-hidden="true">
      <div>
        <span className="band-sf-h-static-t">
          <Skeleton shape="line" width={112} />
        </span>
        <span className="band-sf-h-static-d">
          <Skeleton shape="line" width={240} />
        </span>
      </div>
    </div>
  );
}

/** 空：休止符插画 + 一句「还没有什么、有了能做什么」+ 主操作（没有新增权限时不画按钮）。 */
export function SettingsEmpty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="band-sf-empty rest">
      <i />
      <p>{children}</p>
      {action ?? null}
    </div>
  );
}

/** 读失败：一行 `ErrorNote`（「<什么>没读出来：<原因>」+「重试」）。 */
export function SettingsReadError({ children, retry }: { children: ReactNode; retry: () => void }) {
  return (
    <div className="band-sf-error">
      <ErrorNote retry={retry}>{children}</ErrorNote>
    </div>
  );
}

/**
 * 没有权限（读 403）与环境没开通：标题、谁能看 / 缺什么、去找谁，一个离开的按钮（可不给）；不画重试（稿 §3.3）。
 */
export function SettingsNoAccess({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: { label: string; onClick: () => void } | undefined;
}) {
  const id = useId();
  return (
    <section className="band-settings-no-access" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <p>{children}</p>
      {action ? (
        <button type="button" className="btn" onClick={action.onClick}>
          {action.label}
        </button>
      ) : null}
    </section>
  );
}

/** 保存后的读屏播报（「已保存」「已删除」，不抢眼、不占版面）。 */
export function SettingsNotice({ text }: { text: string }) {
  return (
    <output className="sr-only" aria-live="polite">
      {text}
    </output>
  );
}

/**
 * 开关行：名称与一句说明在左，开关在右，拨即保存（设置体系 §3.4「即时生效」）。原生 `checkbox role="switch"`，
 * 可访问名称就是 `label`，说明经 `aria-describedby` 读出；保存中 `busy` 置灰，保存后 `saved` 显示「已保存」。
 * 取代各分区私有的 `.band-sf-sw` 写法（提醒、通知、工坊「更新」共用）。
 */
export function SettingsSwitch({
  label,
  note,
  checked,
  onChange,
  busy = false,
  disabled = false,
  saved = false,
}: {
  label: string;
  note?: ReactNode;
  checked: boolean;
  onChange: (next: boolean) => void;
  /** @default false */
  busy?: boolean;
  /** 只读（没有权限、官方工坊）：开关置灰，说明写清为什么。 @default false */
  disabled?: boolean;
  /** @default false */
  saved?: boolean;
}) {
  const id = useId();
  return (
    <div className="band-sf-switch">
      {/* 可访问名称只取名称，说明经 aria-describedby 读出：读屏与浏览器 agent 拿到的开关名短而稳定 */}
      <div className="band-sf-switch-t">
        <label htmlFor={id}>
          <b>{label}</b>
        </label>
        {note ? (
          <span className="field-note" id={`${id}-note`}>
            {note}
          </span>
        ) : null}
      </div>
      <div className="band-sf-switch-c">
        {saved && !busy ? <SettingsSaved /> : null}
        <input
          id={id}
          type="checkbox"
          role="switch"
          className="switch"
          checked={checked}
          aria-checked={checked}
          aria-describedby={note ? `${id}-note` : undefined}
          aria-busy={busy || undefined}
          disabled={disabled || busy}
          onChange={(e) => onChange(e.target.checked)}
        />
      </div>
    </div>
  );
}

/** 「已保存」那一句（控件旁或按钮旁，停四拍由调用方的 `useSavedNote` 管）。 */
export function SettingsSaved({
  text = "已保存",
}: {
  /** @default "已保存" */
  text?: ReactNode;
}) {
  return <output className="band-sf-ok">{text}</output>;
}

/**
 * 确认弹窗（稿 §3.6）：`--scrim`、`--shadow-pop`、`--r-xl`；标题问动作，正文列后果，末尾写能不能恢复。
 * 不用输入名字确认：弹窗已列后果，多打一遍字不增加信息。
 */
export function SettingsDialog({
  title,
  children,
  actions,
  onClose,
  narrow = false,
}: {
  title: string;
  children: ReactNode;
  actions: ReactNode;
  onClose: () => void;
  /**
   * 窄屏时从底部打开，宽屏沿用设置的确认弹窗。
   * @default false
   */
  narrow?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    if (!narrow) return;
    // 在 Drawer 把焦点移入内容前像宽屏一样记住打开时的控件。
    const opener = document.activeElement;
    if (!(opener instanceof HTMLElement) || opener === document.body) return;
    return () => {
      // 等 Drawer 解开背景的 inert，也让点遮罩本身的默认聚焦先结束。
      requestAnimationFrame(() => {
        // 切到宽屏时实例仍打开，由原生 dialog 管焦点。
        if (ref.current) return;
        const active = document.activeElement;
        if (
          opener.isConnected &&
          !opener.matches(":disabled, [aria-disabled='true']") &&
          !opener.closest("[inert], [hidden]") &&
          opener.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) !== false &&
          active !== opener &&
          active?.contains(opener)
        ) {
          // 焦点已去另一个控件时不抢回；遮罩可把焦点落到触发控件的外框。
          opener.focus({ preventScroll: true });
        }
      });
    };
  }, [narrow]);
  useEffect(() => {
    if (narrow) return;
    const el = ref.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (el && !el.open) {
      // 不支持模态对话框的环境（jsdom）退回成普通打开
      if (typeof el.showModal === "function") el.showModal();
      else el.setAttribute("open", "");
    }
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, [narrow]);
  if (narrow)
    return (
      <Drawer open onOpenChange={(open) => !open && onClose()}>
        <DrawerBackdrop className="band-sf-sheet-scrim" />
        <DrawerContent
          className="band-sf-dialog band-sf-sheet"
          initialFocus="content"
          finalFocus="none"
        >
          <DrawerTitle className="band-sf-sheet-title">{title}</DrawerTitle>
          <div className="band-sf-sheet-body">{children}</div>
          <div className="band-sf-acts band-sf-acts-end">{actions}</div>
        </DrawerContent>
      </Drawer>
    );
  return (
    <dialog
      ref={ref}
      className="band-sf-dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id={titleId}>{title}</h2>
      {children}
      <div className="band-sf-acts band-sf-acts-end">{actions}</div>
    </dialog>
  );
}

// ─── 表单（稿 §3.5）────────────────────────────────────────────────────────────────

/** 设置里的表单：字段竖排，最宽 560。提交走 `onSubmit`（已 `preventDefault`）。 */
export function SettingsForm({
  label,
  onSubmit,
  children,
}: {
  label?: string;
  onSubmit?: () => void;
  children: ReactNode;
}) {
  return (
    <form
      className="band-sf-form"
      aria-label={label}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
    >
      {children}
    </form>
  );
}

/** 字段的输入要挂的属性：id、读屏说明、出错标记。 */
export interface SettingsFieldProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}

/**
 * 字段行：标签（必填写「必填」）、输入、下一行的提示或出错、计数。提示 / 出错 / 计数用 Band Design 的
 * `.field-note`（出错加 `.err`）与 `.field-count`，出错时输入挂 `aria-invalid`。
 * 输入本身由调用方用 Band Design 的 `.field` 画，组件只摆位置、接好 id 与读屏说明。
 */
export function SettingsField({
  label,
  required = false,
  optional = false,
  hint,
  error,
  count,
  over = false,
  children,
}: {
  label: ReactNode;
  /** @default false */
  required?: boolean;
  /**
   * 选填：标签旁写「选填」（稿 §3.5 的样张两种都标）；与 `required` 不同时给。
   * @default false
   */
  optional?: boolean;
  hint?: ReactNode;
  /** 出错的话；有它时不画提示。 */
  error?: ReactNode;
  /** 计数（「12 / 200」），靠右。 */
  count?: ReactNode;
  /**
   * 计数超了：计数变红。
   * @default false
   */
  over?: boolean;
  children: (props: SettingsFieldProps) => ReactNode;
}) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;
  const props: SettingsFieldProps = { id };
  // 计数是给眼睛看的进度，不进读屏的描述链；说明与出错才进
  if (note) props["aria-describedby"] = `${noteId}-t`;
  if (error) props["aria-invalid"] = true;
  return (
    <div className="band-sf-fld">
      <label htmlFor={id}>
        {label}
        {required ? (
          <>
            {" "}
            <span className="band-sf-req">必填</span>
          </>
        ) : optional ? (
          <>
            {" "}
            <span className="band-sf-optional">选填</span>
          </>
        ) : null}
      </label>
      {children(props)}
      {note || count ? (
        // 出错的话当场播报：校验被拦时焦点不动，读屏不会自己走到这一行
        <p
          className={error ? "field-note err" : "field-note"}
          id={noteId}
          role={error ? "alert" : undefined}
        >
          {note ? <span id={`${noteId}-t`}>{note}</span> : null}
          {count ? (
            <span className={over ? "field-count over" : "field-count"}>{count}</span>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}

/** 表单末尾的操作行：按钮 + 保存反馈 / 还缺什么。 */
export function SettingsActions({
  children,
  end = false,
}: {
  children: ReactNode;
  /** @default false */
  end?: boolean;
}) {
  return <div className={end ? "band-sf-acts band-sf-acts-end" : "band-sf-acts"}>{children}</div>;
}

/**
 * 保存反馈（稿 §3.5）：`saving` 时写在做什么（「正在验证…」那一档的旁注），`saved` 停四拍的「已保存」，
 * `failed` 是贴在按钮旁的整体错误（「没保存：」开头），`missing` 是按钮置灰时缺什么（「还差 key 没填」）。
 * 不用 Toast；读屏走 `aria-live`。
 */
export function SettingsSaveState({
  saving,
  saved,
  failed,
  missing,
}: {
  saving?: ReactNode;
  /** `true` 写「已保存」；给文字或节点就照它写（「已保存，连接验证通过」）。 */
  saved?: ReactNode;
  failed?: ReactNode;
  missing?: ReactNode;
}) {
  if (failed)
    return (
      <p className="band-sf-err" role="alert">
        {failed}
      </p>
    );
  if (saved) return <SettingsSaved text={saved === true ? "已保存" : saved} />;
  const text = saving ?? missing;
  if (!text) return <span className="band-sf-state" aria-live="polite" />;
  return (
    <span className="band-sf-state" aria-live="polite">
      {text}
    </span>
  );
}
