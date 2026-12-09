/**
 * AppHeader：应用页（工坊、产物、插件、设置、Context）的页头。三行：面包屑（第二层起才有）、标题行（标题 + 右侧动作）、
 * 一行说明；下面可以接 `.tabs.plain`（放 children）。版式与收起规则：
 * 按外壳主区（`band-main` 容器）宽度排，手机档标题降一档、面包屑只留「‹ 上一层」。
 *
 * 只认 props 的展示件：动作是什么、点了去哪由调用方给。一页最多一个 `.btn.primary`（墨色主动作）。
 */
import { ChevronLeft } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";
import { Icon } from "../icon";
import "./page.css";

export interface AppHeaderCrumb {
  label: string;
  /** 段前的小图标（比如工坊图标，16px）；只在完整面包屑里画，手机档「‹ 上一层」不画。 */
  icon?: ReactNode;
  /** 有地址就渲染成链接；`onClick` 只接不带修饰键的左键（做站内跳转），新标签打开照常。都没有就是一段字。 */
  href?: string;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
}

export interface AppHeaderProps {
  title: ReactNode;
  /**
   * 面包屑末段（当前页）的文字；不给就用 `title`。标题里带链接或签时给一段纯文字，
   * 免得当前页那一段也成了链接、带上签。
   */
  crumbTitle?: ReactNode;
  /** 一行说明，`--muted`，最宽阅读列。 */
  desc?: ReactNode;
  /** 上层路径，从根到父；当前页不放进来（标题就是当前页）。第二层起才给。 */
  crumbs?: readonly AppHeaderCrumb[];
  /** 右侧动作：主动作在最右。 */
  actions?: ReactNode;
  /** 标题前的东西，比如窄屏打开侧栏的按钮。有面包屑时放在面包屑行，没有时放在标题行。 */
  lead?: ReactNode;
  /** 页头下面的标签页（`.tabs.plain`）。 */
  children?: ReactNode;
  /**
   * 没有面包屑也留出面包屑那一行（空着；`lead` 放进这一行）。集合页的顶层（产物）与下一层（项目 Context、
   * 我的资料）来回进出时，标题、动作与工具栏不上下跳。
   */
  keepCrumbRow?: boolean;
  className?: string;
}

function CrumbLink({
  c,
  className,
  children,
}: { c: AppHeaderCrumb; className?: string; children: ReactNode }) {
  if (c.href)
    return (
      <a
        className={className}
        href={c.href}
        onClick={(e) => {
          // 带修饰键或非左键是浏览器的「新标签打开」：不交给站内跳转
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          c.onClick?.(e);
        }}
      >
        {children}
      </a>
    );
  if (c.onClick)
    return (
      <button type="button" className={className} onClick={c.onClick}>
        {children}
      </button>
    );
  // 没地址也没动作：只是一段字，不做成接焦点却点了没反应的按钮
  return <span className={className}>{children}</span>;
}

export function AppHeader({
  title,
  crumbTitle,
  desc,
  crumbs,
  actions,
  lead,
  children,
  className,
  keepCrumbRow,
}: AppHeaderProps) {
  const parent = crumbs?.[crumbs.length - 1];
  return (
    <header className={["band-apphead", className ?? ""].filter(Boolean).join(" ")}>
      {crumbs?.length && parent ? (
        <div className="band-apphead-crumbrow">
          {lead}
          {/* 手机档只留「‹ 上一层」 */}
          <CrumbLink c={parent} className="band-apphead-back">
            <Icon icon={ChevronLeft} />
            {parent.label}
          </CrumbLink>
          <nav className="crumbs band-apphead-crumbs" aria-label="位置">
            <ol>
              {crumbs.map((c, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: 路径是有序的一串，同名层级可以重复
                <li key={i}>
                  <CrumbLink c={c}>
                    {c.icon}
                    {c.label}
                  </CrumbLink>
                </li>
              ))}
              <li>
                <span aria-current="page">{crumbTitle ?? title}</span>
              </li>
            </ol>
          </nav>
        </div>
      ) : keepCrumbRow ? (
        <div className="band-apphead-crumbrow">{lead}</div>
      ) : null}
      <div className="band-apphead-row">
        {crumbs?.length || keepCrumbRow ? null : lead}
        <h1>{title}</h1>
        {actions ? <div className="band-apphead-acts">{actions}</div> : null}
      </div>
      {desc ? <p className="band-apphead-desc">{desc}</p> : null}
      {children}
    </header>
  );
}
