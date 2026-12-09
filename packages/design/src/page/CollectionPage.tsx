/**
 * CollectionPage：集合页外壳。页头 → 工具栏 → 网格或列表，内容列最宽 `--col-content`。
 *
 * 版式钉死在这一个件里，产物、我的资料、项目 Context 这类能来回下钻的集合页用它，进出时标题、主动作、工具栏
 * 不上下跳：
 * - 面包屑那一行永远在：顶层空着（`AppHeader` 的 `keepCrumbRow`），下一层放面包屑；
 * - 顶部留白与同档左右边距相等（40 / 32 / 24，手机 12 / 16），按本件自己的宽度排（具名容器 `band-collection`），
 *   放在外壳主区或项目页的槽位里都一样；
 * - 页头、工具栏、内容之间各隔 `--space-5`。
 *
 * 只排版，不管数据：工具栏左边放范围（分段），右边搜索、筛选、显示方式由本件按固定顺序画；批量条替换工具栏时用
 * `toolbar` 传它并给 `toolbarLabel`。
 *
 * 手机档（本件宽 ≤599）：不画说明那一行；工具栏只一行「范围 · 搜索图标 · 网格 | 列表」，点搜索图标展开成
 * 「搜索框 · 筛选」盖住这一行，焦点离开且没有搜索词时收回。
 */
import { Filter, LayoutGrid, List, Search, X } from "lucide-react";
import {
  type FocusEvent,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  useEffect,
  useRef,
  useState,
} from "react";
import { Icon } from "../icon";
import { SegmentedControl } from "../segmented";
import { AppHeader, type AppHeaderCrumb } from "./AppHeader";
import "./page.css";

export type CollectionView = "grid" | "list";

export interface CollectionPageFilter {
  /** 已选条件个数；大于 0 时按钮写「筛选 · n」。 */
  count: number;
  open: boolean;
  onOpen(): void;
  ref?: Ref<HTMLButtonElement>;
  /** 弹层的 id：开着时写进按钮的 `aria-controls`。 */
  controls?: string;
  /** 弹层：贴在按钮旁边渲染（同一个定位锚里）。 */
  popover?: ReactNode;
}

export interface CollectionPageProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** 页头标题；`bare` 时不画页头，可以不给。 */
  title?: ReactNode;
  /**
   * 放在自带头部的容器里（项目资料库弹窗）：不画页头（面包屑、标题、说明、动作都由容器画），
   * 只画工具栏与内容；顶部留白收成和左右边距一样。
   * @default false
   */
  bare?: boolean;
  /** 面包屑末段（当前页）的文字；标题里带链接或签时给纯文字，不给就用 `title`。 */
  crumbTitle?: ReactNode;
  /** 一行说明。 */
  desc?: ReactNode;
  /** 上层路径（第二层起才给）；不给时面包屑那一行仍留着、空着。 */
  crumbs?: readonly AppHeaderCrumb[];
  /** 面包屑那一行最前面的东西，比如窄屏打开侧栏的按钮。 */
  lead?: ReactNode;
  /** 页头右侧：这一页最该做的事（墨色、全页唯一）在最右。 */
  actions?: ReactNode;
  /** 工具栏左边（范围分段）；多选时换成批量条。 */
  toolbar?: ReactNode;
  /**
   * 工具栏右边，顺序与样子由本件定死（搜索 → 筛选 → 显示方式「网格 | 列表」），各页不另画，
   * 来回进出时这一排不跳。搜索框由页面给（它管输入、快捷键与输入法），筛选与显示方式只给状态。
   */
  search?: ReactNode;
  /** 搜索框里有字：手机档上搜索保持展开。
   * @default false
   */
  searchActive?: boolean;
  /** 手机档展开搜索后点「收起」：页面清空搜索词（本件随后收回这一行）。 */
  onSearchClear?(): void;
  filter?: CollectionPageFilter;
  view?: { value: CollectionView; onChange(v: CollectionView): void };
  /** 工具栏的读屏名；批量条之类需要 `role="toolbar"` 时给。给了就只画 `toolbar`，不画右边一排。 */
  toolbarLabel?: string;
  /** 页头与工具栏之间（提醒带、批次谱等汇总块）。 */
  beforeToolbar?: ReactNode;
  /** 内容：条件条、错误、空态、网格或列表，依次排，各隔 `--space-5`。 */
  children?: ReactNode;
}

export function CollectionPage({
  title,
  bare = false,
  crumbTitle,
  desc,
  crumbs,
  lead,
  actions,
  toolbar,
  search,
  searchActive = false,
  onSearchClear,
  filter,
  view,
  toolbarLabel,
  beforeToolbar,
  children,
  className,
  ...rest
}: CollectionPageProps) {
  // 弹窗里不是页面主区：不出第二个 main 地标
  const Root = bare ? "div" : "main";
  const bulk = toolbarLabel !== undefined;
  const end = !bulk && (search !== undefined || filter !== undefined || view !== undefined);
  const bar = toolbar !== undefined || end;
  const finding = !bulk && (search !== undefined || filter !== undefined);
  // 手机档：搜索与筛选收在一个图标后面，点开才盖住工具栏（宽屏上这个状态不起作用）
  const [opened, setOpened] = useState(false);
  const searching = finding && (opened || searchActive || filter?.open === true);
  const findBox = useRef<HTMLDivElement>(null);
  const focusOnOpen = useRef(false);
  useEffect(() => {
    if (!opened || !focusOnOpen.current) return;
    focusOnOpen.current = false;
    findBox.current?.querySelector<HTMLElement>("input, button")?.focus();
  }, [opened]);
  const leaveFind = (e: FocusEvent<HTMLDivElement>) => {
    const next = e.relatedTarget as Node | null;
    if (next && e.currentTarget.contains(next)) return;
    setOpened(false);
  };
  return (
    <div className="band-collection">
      <Root
        {...rest}
        className={["band-collection-main", bare ? "is-bare" : "", className ?? ""]
          .filter(Boolean)
          .join(" ")}
      >
        {!bare && (
          <AppHeader
            keepCrumbRow
            title={title}
            {...(crumbTitle !== undefined ? { crumbTitle } : {})}
            {...(desc !== undefined ? { desc } : {})}
            {...(crumbs !== undefined ? { crumbs } : {})}
            {...(lead !== undefined ? { lead } : {})}
            {...(actions !== undefined ? { actions } : {})}
          />
        )}
        {beforeToolbar}
        {bar && (
          <div
            className={[
              "band-collection-bar",
              bulk ? "is-bulk" : "",
              searching ? "is-searching" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            {...(bulk ? { role: "toolbar", "aria-label": toolbarLabel } : {})}
          >
            {toolbar}
            {!bulk && <span className="band-collection-grow" />}
            {end && (
              <div className="band-collection-end">
                {finding && (
                  <button
                    type="button"
                    className="iconbtn md band-collection-findbtn"
                    aria-label={
                      filter && filter.count > 0
                        ? `搜索和筛选（已筛 ${filter.count} 项）`
                        : "搜索和筛选"
                    }
                    aria-expanded={searching}
                    onClick={() => {
                      focusOnOpen.current = true;
                      setOpened(true);
                    }}
                  >
                    <Icon icon={Search} />
                    {filter && filter.count > 0 && <span className="band-collection-dot" />}
                  </button>
                )}
                <div className="band-collection-find" ref={findBox} onBlur={leaveFind}>
                  {search}
                  {filter && (
                    <span className="band-collection-fanchor">
                      <button
                        type="button"
                        className="btn band-collection-filter"
                        aria-label={`筛选${filter.count > 0 ? ` · ${filter.count}` : ""}`}
                        aria-haspopup="dialog"
                        aria-expanded={filter.open}
                        aria-controls={filter.open ? filter.controls : undefined}
                        ref={filter.ref}
                        onClick={filter.onOpen}
                      >
                        <Icon icon={Filter} />
                        <span className="band-collection-fword">筛选</span>
                        {filter.count > 0 && (
                          <>
                            <span className="band-collection-fword"> · </span>
                            <span>{filter.count}</span>
                          </>
                        )}
                      </button>
                      {filter.popover}
                    </span>
                  )}
                  <button
                    type="button"
                    className="iconbtn md band-collection-findclose"
                    aria-label="收起搜索"
                    onClick={() => {
                      onSearchClear?.();
                      setOpened(false);
                    }}
                  >
                    <Icon icon={X} />
                  </button>
                </div>
                {view && (
                  <SegmentedControl
                    label="显示方式"
                    display="icon"
                    value={view.value}
                    onChange={view.onChange}
                    options={[
                      { value: "grid", label: "网格", icon: <Icon icon={LayoutGrid} /> },
                      { value: "list", label: "列表", icon: <Icon icon={List} /> },
                    ]}
                  />
                )}
              </div>
            )}
          </div>
        )}
        {children}
      </Root>
    </div>
  );
}
