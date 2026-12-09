/**
 * 页面骨架由声明拼出：
 *
 * - `SlotPlaceholder`：一个位置在它的贡献就绪前画的占位，按贡献清单的 `placeholder` 形状画。布局（band-layouts）在每个条目
 *   就绪前画它；切页等待层（外壳）在同一位置画同一个组件，两边是同一份结构，撤等待层时不位移。
 * - `LayoutSkeleton`：按「版面快照」画整页三栏（栏宽读 `--band-w-*`，外边距、栏缝、凹底卡片与真页同值）。快照由布局在
 *   就绪后写（`writeLayoutSnapshot`），外壳切页前读（`readLayoutSnapshot`），没见过的项目用布局预设的缺省快照。
 * - `PageHeadSkeleton`：项目页头一行（与项目页头同高、同内边距），外壳在没有页头留影时画。
 *
 * 快照里只有布局自己量到的事实（有哪些区域、几个页签、每个条目的形状、贴底那一块多高），不收插件声明的尺寸。
 * 类名 `band-skel-*`，样式在同目录 `skeleton.css`。只认 props，不读 ctx。
 */
import { type PlaceholderShape, PlaceholderShapeView } from "./Placeholder";
import { Skeleton, SkeletonLines } from "./Skeleton";
import "./skeleton.css";

/** 位置的占位形状：`placeholder` 的四种，加上 `none`（就绪前不占位置，如流程下面的批准卡）。 */
export type SlotShape = PlaceholderShape | "none";

/** 区域里一个条目在快照里的样子。 */
export interface SlotSnapshot {
  shape: SlotShape;
  /** 条目撑满区域剩下的高度（对话流、意见栏）；否则按内容高。 */
  stretch?: boolean;
}

/** 一个区域在快照里的样子。 */
export interface RegionSnapshot {
  /** 放成标签页时有几个页签（上面一行页签，下面只显示第一个）。 */
  tabs?: number;
  /** 上下排的条目（放成标签页时是第一个页签的那一个）。 */
  items: readonly SlotSnapshot[];
  /** 贴底那一摞（发送框）的高度，px；没有就不写。 */
  footer?: number;
}

/** 版面快照：布局就绪后写下，下次切到这个项目时等待层照它画。 */
export interface LayoutSnapshot {
  /** 布局名（flow / chat / board / custom / workspace）。 */
  layout: string;
  left?: RegionSnapshot;
  right?: RegionSnapshot;
  /** 中栏纸上方的顶区（流程条）高度，px。 */
  top?: number;
}

const KEY = "band.layout-snapshot.";

/**
 * 版面快照各项的上限：读入时超出整份不认（退回预设），写入时先夹到上限，
 * 读写两侧同一组数，免得真实版面超限时每次写下的快照都被判坏、静默退回预设。
 */
export const LAYOUT_SNAPSHOT_LIMITS = {
  /** 一个区域里画几个位置。 */
  items: 20,
  /** 一个区域的页签数。 */
  tabs: 20,
  /** 贴底那一摞、顶区的高度，px。 */
  size: 2000,
} as const;
const LIMIT = LAYOUT_SNAPSHOT_LIMITS;

const SHAPES: ReadonlySet<unknown> = new Set(["lines", "list", "media", "form", "none"]);

/** 有限的非负数，且不离谱（快照里的高度、页签数）。 */
const isSize = (v: unknown, max: number): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max;

function isRegion(v: unknown): v is RegionSnapshot {
  if (typeof v !== "object" || v === null) return false;
  const r = v as Record<string, unknown>;
  if (r.tabs !== undefined && !(isSize(r.tabs, LIMIT.tabs) && Number.isInteger(r.tabs)))
    return false;
  if (r.footer !== undefined && !isSize(r.footer, LIMIT.size)) return false;
  return (
    Array.isArray(r.items) &&
    r.items.length <= LIMIT.items &&
    r.items.every(
      (it: unknown) =>
        typeof it === "object" &&
        it !== null &&
        SHAPES.has((it as SlotSnapshot).shape) &&
        ((it as SlotSnapshot).stretch === undefined ||
          typeof (it as SlotSnapshot).stretch === "boolean"),
    )
  );
}

/**
 * 快照存在本机，旧格式、手改、跨版本写下的残值都可能读到：逐项核形状，不合法整份不认（外壳退回布局预设），
 * 不让一份坏值在画等待层时抛错、把页面挂不上。
 */
export function isLayoutSnapshot(v: unknown): v is LayoutSnapshot {
  if (typeof v !== "object" || v === null) return false;
  const s = v as Record<string, unknown>;
  return (
    typeof s.layout === "string" &&
    (s.left === undefined || isRegion(s.left)) &&
    (s.right === undefined || isRegion(s.right)) &&
    (s.top === undefined || isSize(s.top, LIMIT.size))
  );
}

/** 读这台浏览器上记着的某个项目的版面快照；没有或读不了回 `undefined`。 */
export function readLayoutSnapshot(project: string): LayoutSnapshot | undefined {
  try {
    const raw = localStorage.getItem(KEY + project);
    if (!raw) return undefined;
    const v: unknown = JSON.parse(raw);
    return isLayoutSnapshot(v) ? v : undefined;
  } catch {
    return undefined;
  }
}

const clampSize = (n: number) => Math.min(Math.max(0, Math.round(n)), LIMIT.size);

function clampRegion(r: RegionSnapshot): RegionSnapshot {
  const out: RegionSnapshot = { items: r.items.slice(0, LIMIT.items) };
  if (r.tabs !== undefined) out.tabs = Math.min(Math.max(0, Math.round(r.tabs)), LIMIT.tabs);
  if (r.footer !== undefined) out.footer = clampSize(r.footer);
  return out;
}

/** 按 {@link LAYOUT_SNAPSHOT_LIMITS} 夹住各项：写下的快照一定读得回来。 */
export function clampLayoutSnapshot(snap: LayoutSnapshot): LayoutSnapshot {
  const out: LayoutSnapshot = { layout: snap.layout };
  if (snap.left) out.left = clampRegion(snap.left);
  if (snap.right) out.right = clampRegion(snap.right);
  if (snap.top !== undefined) out.top = clampSize(snap.top);
  return out;
}

/** 写版面快照（先夹到上限；同样的就不写）。 */
export function writeLayoutSnapshot(project: string, snap: LayoutSnapshot): void {
  try {
    const raw = JSON.stringify(clampLayoutSnapshot(snap));
    if (localStorage.getItem(KEY + project) !== raw) localStorage.setItem(KEY + project, raw);
  } catch {
    // 存储不可用（隐私模式、配额）：下次按预设画
  }
}

/**
 * 没见过的项目用的缺省快照：与 band-layouts 的预设和官方面板声明的形状一致（flow 等：左栏流程、右栏「对话 / 动态」
 * 两个页签加发送框；chat：左栏对话流加发送框，没有右栏）。
 */
export function presetLayoutSnapshot(layout: string | undefined): LayoutSnapshot {
  if (layout === "chat")
    return { layout: "chat", left: { items: [{ shape: "list", stretch: true }], footer: 104 } };
  // 看板：没有左栏，右栏与流程布局同样是意见与动态两页
  if (layout === "board")
    return {
      layout: "board",
      right: { tabs: 2, items: [{ shape: "list", stretch: true }], footer: 104 },
    };
  // 自定义：区域全由工坊声明，没有快照时只画主区，不猜栏位
  if (layout === "custom") return { layout: "custom" };
  return {
    layout: layout ?? "flow",
    left: { items: [{ shape: "list" }] },
    right: { tabs: 2, items: [{ shape: "list", stretch: true }], footer: 104 },
  };
}

/** 一个位置就绪前的占位：按形状画，从位置的左上角起（内边距 12 16），撑满时占满位置。`none` 不画。 */
export function SlotPlaceholder({ shape, stretch }: { shape: SlotShape; stretch?: boolean }) {
  if (shape === "none") return null;
  return (
    <div className={`band-skel-slot is-${shape}${stretch ? " is-stretch" : ""}`} aria-hidden="true">
      <PlaceholderShapeView shape={shape} />
    </div>
  );
}

/**
 * 项目页页头一行：左边工坊名、项目名两段，右边「提意见」「资料库」与「⋯」三个按钮位。高度、内边距与项目页头同。
 * 不画头像和状态：那些按项目有无，画了反而会在真页头里消失一块。
 */
export function PageHeadSkeleton() {
  return (
    <div className="band-skel-phead" aria-hidden="true">
      <span className="band-skel-phead-id">
        <Skeleton width={46} />
        <Skeleton width={112} height={14} />
      </span>
      <span className="band-skel-phead-end">
        <Skeleton shape="pill" width={72} height={20} />
        <Skeleton shape="pill" width={64} height={20} />
        <Skeleton shape="pill" width={20} height={20} />
      </span>
    </div>
  );
}

function Column({
  region,
  pane,
  side,
}: {
  region: RegionSnapshot;
  pane: "flow" | "chat";
  side: "left" | "right";
}) {
  const tabs = region.tabs ?? 0;
  const items = tabs > 0 ? region.items.slice(0, 1) : region.items;
  const slots = items.map((it, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: 静态占位
    <SlotPlaceholder key={i} shape={it.shape} stretch={it.stretch || tabs > 0} />
  ));
  return (
    <div
      className={`band-skel-layout-col is-${side}${tabs > 0 ? " is-tabbed" : ""}`}
      data-pane={pane}
    >
      {tabs > 0 ? (
        <div className="band-skel-layout-tabbed">
          <div className="band-skel-layout-tabs">
            {Array.from({ length: tabs }, (_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 静态占位
              <Skeleton key={i} shape="pill" width={44} height={28} />
            ))}
          </div>
          {slots}
        </div>
      ) : (
        slots
      )}
      {region.footer !== undefined && region.footer > 0 && (
        <div className="band-skel-layout-footer" style={{ height: `${region.footer}px` }}>
          <Skeleton shape="block" />
        </div>
      )}
    </div>
  );
}

/**
 * 整页三栏的骨架（页头下面那一块）：左栏、中栏（凹底卡片里一张白纸）、右栏，数值与 band-layouts 同（左右 12、底 10、栏缝 12，
 * 左栏 `--band-w-flow`（chat 布局是 `--band-w-chat`），右栏 `--band-w-chat`；中栏最窄 400；内容盒窄过 944 时右栏收成 44 宽的竖条）。
 * 纸里先一行工具栏位再几行字（查看器工具栏的位置）。
 */
export function LayoutSkeleton({ snapshot }: { snapshot: LayoutSnapshot }) {
  const chat = snapshot.layout === "chat";
  return (
    <div className="band-skel-layout" data-layout={snapshot.layout} aria-hidden="true">
      <div className="band-skel-layout-cols">
        {snapshot.left && (
          <Column region={snapshot.left} pane={chat ? "chat" : "flow"} side="left" />
        )}
        <div className="band-skel-layout-center band-ground">
          {snapshot.top !== undefined && snapshot.top > 0 && (
            <div className="band-skel-layout-top" style={{ height: `${snapshot.top}px` }} />
          )}
          <div className="band-skel-layout-paper band-paper">
            <div className="band-skel-layout-toolbar">
              <Skeleton shape="pill" width={96} height={30} />
              <Skeleton shape="pill" width={144} height={30} />
            </div>
            <div className="band-skel-layout-text">
              <Skeleton width="38%" height={20} />
              <SkeletonLines lines={4} />
              <SkeletonLines widths={[92, 86, 58]} />
            </div>
          </div>
        </div>
        {snapshot.right && !chat && <Column region={snapshot.right} pane="chat" side="right" />}
      </div>
    </div>
  );
}
