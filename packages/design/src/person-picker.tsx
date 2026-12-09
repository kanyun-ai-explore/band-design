import {
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Copy,
  Plus,
  Search,
  TriangleAlert,
  Undo2,
  X,
} from "lucide-react";
import type { CSSProperties, ClipboardEvent, KeyboardEvent, ReactNode, RefObject } from "react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { isLdap, isUsableId } from "./display-helpers";
import { Icon } from "./icon";
/**
 * 人员选择器：按组织关系选人。
 *
 * 两块：`PersonPicker` = 已选名单（可移出、可确认移出、可只读）+ 下面的 `PersonSearch`（搜人、按部门逐级进入、
 * 勾整个部门、粘贴多个 ldap）。数据只经 `directory` 这一个口子来，组件不知道后面是组织架构还是 Band 的用户目录；
 * 没有 `browse` 时只有搜索（退回 Band 用户目录的形态）。部门勾选的判定在 `person-picker-model.ts`。
 *
 * 弹层贴在输入框正下方，窄屏照样贴着，不改抽屉。键盘经 `withImeGuard`。
 */
import { withImeGuard } from "./ime";
import {
  type Blocked,
  type OrgCheck,
  idsUnder,
  orgCheck,
  parsePasted,
  planOrgAdd,
  precheckOrgAdd,
} from "./person-picker-model";
import { scrollIntoPanel } from "./scroll";
import { Sheet, useSheetQuery } from "./sheet/Sheet";
import { Avatar } from "./ui";
import "./person-picker.css";

/** 一个人。`id` 是 ldap；`path` 是部门路径（「研发中心 / 平台组」），只用来看清是谁。 */
export interface PickerPerson {
  id: string;
  name: string;
  path?: string;
  /** 部门 id 链（「/」隔开，`1/5/9`），算部门勾选态用；推不出时没有。 */
  chain?: string;
  /** false：还没登录过 Band（名字从组织架构来）。不影响能不能选，只在已选名单里标一句。 */
  inBand?: boolean;
}

/** 一个部门。`count` 是含下级部门的总人数；`count` 与 `chain` 都有才画勾选框。 */
export interface PickerOrg {
  id: string;
  name: string;
  path?: string;
  chain?: string;
  count?: number;
}

/** 不能选的人：原因写在候选行上；带 `chain` 时从部门的可选人数里扣掉。 */
export type BlockedPerson = Blocked;

/** 目录的一页：一层部门的下级部门与直属的人，或一次搜索的结果。 */
export interface DirectoryPage {
  orgs: readonly PickerOrg[];
  people: readonly PickerPerson[];
  /** 搜索结果被上游截断了：提示换个更准的词。 */
  truncated?: boolean;
  /** 组织架构读不到、退回了 Band 用户目录：写原因，弹层顶上一直显示。 */
  fallback?: string;
}

/** 数据口。所有方法收 `signal`：换词、关弹层时取消上一次。 */
export interface PersonDirectory {
  /** 组织架构现在用不了时的原因（退回了 Band 用户目录）：没搜之前也在弹层顶上显示。 */
  unavailable?: string;
  search(q: string, opts: { signal: AbortSignal }): Promise<DirectoryPage>;
  /** 按部门浏览；`null` 是根。没有这个方法就只能搜。 */
  browse?(
    orgId: string | null,
    opts: { signal: AbortSignal; chain?: string },
  ): Promise<DirectoryPage>;
  /** 一个部门（含下级）的全部人，最多 `limit` 个；`total` 是真实总数。 */
  members?(
    orgId: string,
    opts: { signal: AbortSignal; limit: number; chain?: string },
  ): Promise<{ people: readonly PickerPerson[]; total: number }>;
  /**
   * 公司邮箱域名（小写）：粘贴里只有这些域名的邮箱才取 @ 前面的部分当 ldap。由宿主给（`ctx.people` 的
   * `companyEmailDomains`，`peopleDirectory` 照转）；组件的 `companyEmailDomains` 属性优先。
   */
  companyEmailDomains?: readonly string[];
  /** 粘贴多个 ldap 时按 ldap 批量解析；找不到的放 `missing`。 */
  resolve?(
    ids: readonly string[],
    opts: { signal: AbortSignal },
  ): Promise<{
    people: readonly PickerPerson[];
    missing: readonly string[];
    /** 只能认出一部分人的原因（组织架构读不到）：写进提示，免得用户以为 ldap 写错了。 */
    fallback?: string;
  }>;
}

/** 勾整个部门、没有上限时一次最多取多少人。 */
const MEMBERS_MAX = 500;

type Load<T> =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "ok"; data: T }
  | { state: "error"; message: string };

function errorText(e: unknown): string {
  if (e instanceof Error && e.message) return e.message;
  return "出错了";
}

/** 一次取数：key 变了就取消上一次重取；`reload` 让失败后能重试。 */
function useLoad<T>(key: string | null, fn: (signal: AbortSignal) => Promise<T>, delay = 0) {
  const [load, setLoad] = useState<Load<T>>({ state: "idle" });
  const [nonce, setNonce] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  // biome-ignore lint/correctness/useExhaustiveDependencies: nonce 是重试计数
  useEffect(() => {
    if (key === null) {
      setLoad({ state: "idle" });
      return;
    }
    const ac = new AbortController();
    setLoad({ state: "loading" });
    const t = setTimeout(() => {
      fnRef.current(ac.signal).then(
        (data) => !ac.signal.aborted && setLoad({ state: "ok", data }),
        (e) => !ac.signal.aborted && setLoad({ state: "error", message: errorText(e) }),
      );
    }, delay);
    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [key, nonce, delay]);
  return { load, reload: () => setNonce((n) => n + 1) };
}

/** 弹层里一行可以导航到的东西。`here` 是正在看的这个部门本身（勾它 = 勾整个部门）。 */
type Row =
  | { kind: "up"; depth: number; label: string }
  | { kind: "here"; org: PickerOrg }
  | { kind: "org"; org: PickerOrg }
  | { kind: "person"; person: PickerPerson }
  | { kind: "more"; count: number }
  | { kind: "raw"; id: string };

function rowKey(r: Row): string {
  switch (r.kind) {
    case "up":
      return `up:${r.depth}`;
    case "here":
      return `here:${r.org.id}`;
    case "org":
      return `org:${r.org.id}`;
    case "person":
      return `p:${r.person.id}`;
    case "raw":
      return `raw:${r.id}`;
    case "more":
      return "more-orgs";
  }
}

/** 五线谱小图：加载动画占位；`className` 定大小。 */
function Staff({ className }: { className?: string }) {
  return (
    <span className={`tuning ${className ?? ""}`} aria-hidden="true">
      <svg viewBox="0 0 80 55" aria-hidden="true">
        <line x1="0" y1="11" x2="80" y2="11" />
        <line x1="0" y1="22" x2="80" y2="22" />
        <line x1="0" y1="33" x2="80" y2="33" />
        <line x1="0" y1="44" x2="80" y2="44" />
        <circle cx="20" cy="33" r="4.5" />
        <circle cx="40" cy="22" r="4.5" />
        <circle cx="60" cy="11" r="4.5" />
      </svg>
    </span>
  );
}

function Tuning({ label }: { label: string }) {
  return (
    <output className="band-plugin-react-pp-state">
      <Staff className="band-plugin-react-pp-tuning" />
      <span>{label}</span>
    </output>
  );
}

/** 三态勾选框（只是画出来，点击由外面的行处理）。 */
function TriBox({
  state,
  disabled,
  onToggle,
  label,
}: {
  state: OrgCheck["state"];
  disabled: boolean;
  onToggle(): void;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  // 半选只能写 DOM 属性：放在 layout effect 里随提交同步写上，不留一帧（或一次读取）看到旧状态
  useLayoutEffect(() => {
    if (ref.current) ref.current.indeterminate = state === "mixed";
  }, [state]);
  return (
    <input
      ref={ref}
      type="checkbox"
      className="checkbox"
      checked={state === "on"}
      disabled={disabled}
      tabIndex={-1}
      aria-label={label}
      data-state={state}
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        onToggle();
      }}
      onChange={() => {}}
    />
  );
}

export interface PersonSearchProps {
  /** 输入框的无障碍名（「添加管理员」「加人」）。 */
  label: string;
  /** 输入框的 id（可见 `<label htmlFor>` 指向它，如 `SettingsField` 给的 `id`）。 */
  inputId?: string;
  /** 输入框的说明链（如 `SettingsField` 给的 `aria-describedby`）。 */
  describedBy?: string;
  directory: PersonDirectory;
  /** 已选的人：在候选里打勾（多选）或显示在输入框里（单选），不再重复加。 */
  picked: readonly PickerPerson[];
  /** 选中的人（单选一个；多选可能是整个部门或一次粘贴的一批，已按 ldap 去重）。 */
  onPick(people: readonly PickerPerson[]): void;
  /** 取消选中（多选里点已勾的人、取消整个部门；单选里点 ×）。 */
  onUnpick?(ids: readonly string[]): void;
  /** @default false */
  multiple?: boolean;
  /** 还能再加几个人（名单上限减去已选）；不给就不限。 */
  room?: number;
  /**
   * 不能选的人与原因（「已经是管理员」）。
   * @default []
   */
  disabled?: readonly BlockedPerson[];
  /**
   * 目录里没有的 ldap 也能加（名字先写 ldap）。
   * @default false
   */
  allowUnknown?: boolean;
  /** 搜索词；给了就由宿主管值，与 onQueryChange 配合，让表单能保护尚未加入名单的输入。 */
  query?: string;
  /** 用户输入或选择使搜索词变化时通知宿主；不给 query 时仍由组件自己记。 */
  onQueryChange?(query: string): void;
  /**
   * 手动输入与粘贴的账号形状；分享兼容历史账号用 account（contracts 的 isUsableId），缺省仍只收 ldap。读回的人不再判。
   * @default "ldap"
   */
  unknownIdKind?: "ldap" | "account";
  /**
   * 公司邮箱域名：粘贴里只有这些域名的邮箱才取 @ 前面的部分当 ldap，别的邮箱当外部、不加。给了就用它，
   * 不给用 `directory.companyEmailDomains`，都没有就是空：所有邮箱都当外部。
   * @default []
   */
  companyEmailDomains?: readonly string[];
  placeholder?: string;
  /**
   * 输入框下常驻的一行粘贴说明（多选时画）；宿主按自己的场景写，如「在群里复制群成员邮箱地址」。
   * @default "可一次粘贴多个邮箱或 ldap，支持「姓名 <邮箱>」格式，用空格、逗号或分号分隔。"
   */
  pasteHint?: string;
  /**
   * 整个控件禁用（保存中）。
   * @default false
   */
  busy?: boolean;
  /**
   * 根的名字（浏览时路径的第一段）。
   * @default "全部门"
   */
  rootLabel?: string;
  /**
   * 取到一个部门的全员时，把带部门链的人交给宿主（宿主拿来给名单里已有、还没链的人补链，省一次解析）。
   * 包括已经在名单里、这次没有新加的人。
   */
  onLearn?(people: readonly PickerPerson[]): void;
  /**
   * 一开始就展开（样张、设计站用）。
   * @default false
   */
  defaultOpen?: boolean;
  /**
   * 一开始的搜索词（样张用）。
   * @default ""
   */
  defaultQuery?: string;
  /**
   * 一开始浏览到哪（从根往下的部门，样张用）。
   * @default []
   */
  defaultTrail?: readonly PickerOrg[];
}

/**
 * 弹层的位置：贴着输入框、同宽，用 fixed 摆（名单、弹窗里有 overflow 时不被裁）；下方放不下又是上方更宽裕就翻到上面，
 * 高度取那一侧的可用空间。跟着滚动、缩放与输入框尺寸变化重算。量不出布局（宽度为 0，如 jsdom）时不给内联样式，退回 CSS 的默认摆法。
 */
function usePopPlacement(open: boolean, anchor: RefObject<HTMLElement | null>) {
  const [place, setPlace] = useState<{ style?: CSSProperties; side: "top" | "bottom" }>({
    side: "bottom",
  });
  useLayoutEffect(() => {
    const el = anchor.current;
    if (!open || !el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width === 0) return setPlace({ side: "bottom" });
      const vh = window.innerHeight;
      const below = vh - r.bottom - 14;
      const above = r.top - 14;
      const flip = below < POP_WANT && above > below;
      const room = Math.max(POP_MIN, Math.min(flip ? above : below, POP_MAX));
      setPlace({
        side: flip ? "top" : "bottom",
        style: {
          position: "fixed",
          left: r.left,
          width: r.width,
          maxHeight: room,
          // 另一侧显式 auto：样式表里的 top: calc(100% + 6px) 在 fixed 下按视口算，不清掉翻上去就跑出视口
          ...(flip
            ? { top: "auto", bottom: vh - r.top + 6 }
            : { top: r.bottom + 6, bottom: "auto" }),
        },
      });
    };
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, anchor]);
  return place;
}
/** 弹层想要的高度；下方不到这么多、上方更宽就翻上去。可用高度夹在最小与最大之间。 */
const POP_WANT = 260;
const POP_MIN = 150;
const POP_MAX = 400;

/** 一次粘贴的回执：加了几人，以及每一类没加进来的项（外部邮箱、没找到、已在名单……）。 */
export interface PasteReport {
  added: number;
  groups: readonly {
    key: string;
    label: string;
    hint: string;
    warn: boolean;
    items: readonly string[];
  }[];
}
/** 回执里每组先露出几项，其余折成「另外 N 个」。 */
const REPORT_HEAD = 4;

/** 搜索框 + 弹层：搜人、按部门逐级进入、勾整个部门、粘贴多个 ldap。 */
export function PersonSearch({
  label,
  inputId,
  describedBy,
  directory,
  picked,
  onPick,
  onUnpick,
  multiple = false,
  room,
  disabled = [],
  allowUnknown = false,
  query: controlledQuery,
  onQueryChange,
  unknownIdKind = "ldap",
  companyEmailDomains,
  placeholder,
  pasteHint = "可一次粘贴多个邮箱或 ldap，支持「姓名 <邮箱>」格式，用空格、逗号或分号分隔。",
  busy = false,
  rootLabel = "全部门",
  onLearn,
  defaultOpen = false,
  defaultQuery = "",
  defaultTrail = [],
}: PersonSearchProps) {
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(defaultOpen);
  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  const query = controlledQuery ?? ownQuery;
  const setQuery = (next: string) => {
    setOwnQuery(next);
    onQueryChange?.(next);
  };
  // 进过的部门：组件自己记（目录的「下级部门」接口不回部门自己的信息，拼不出路径）
  const [trail, setTrail] = useState<readonly PickerOrg[]>(defaultTrail);
  const org = trail[trail.length - 1]?.id ?? null;
  // 高亮行记在它所属的那一页上：换了一页就自然回到第一行。不用「换页后 effect 置 0」——被动 effect 可能晚于
  // 用户的方向键执行，把刚移动的高亮又改回第一行（React 19 下 CI 上偶发）。`page` 按对象身份比：同一个部门
  // 重新读回来的新回包也算换了一页，回到第一行（和原来的 effect 同语义），不是按部门 id 记
  const [active, setActive] = useState<{ page: DirectoryPage | null; i: number }>({
    page: null,
    i: 0,
  });
  const [notice, setNotice] = useState<string | null>(null);
  // 粘贴：识别中（个数）与回执；回执由用户关，敲键不清
  const [pasting, setPasting] = useState<number | null>(null);
  const [report, setReport] = useState<PasteReport | null>(null);
  /** 别的操作（勾部门等）的提示：顶掉上一次粘贴的回执。 */
  const say = (m: string | null) => {
    setReport(null);
    setNotice(m);
  };
  const [reportOpen, setReportOpen] = useState<ReadonlySet<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const [batch, setBatch] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  // 手机上多选改用底部面板（叠在分享这类弹层上）：搜索框在面板顶部，不用贴着输入框的浮层
  // 面板开着时不换形态（跨过手机断点会卸载输入框、丢掉已输入的词），收起后再按当前宽度换
  const phoneNow = useSheetQuery();
  const phoneFrozen = useRef(phoneNow);
  if (!open) phoneFrozen.current = phoneNow;
  const sheetMode = phoneFrozen.current && multiple;
  const sheetOpen = sheetMode && open && !busy;
  // 面板一开，焦点进搜索框（手机上弹出键盘，同桌面上点进输入框）
  useEffect(() => {
    if (sheetOpen) input.current?.focus({ preventScroll: true });
  }, [sheetOpen]);
  const popStyle = usePopPlacement(open && !busy && !sheetMode, fieldRef);
  // 整部门加人、粘贴解析这类会改名单的请求：同一时刻只有一次在飞（`inflight` 就是它的令牌）。
  // 关弹层、再发一次或卸载时取消；回来的结果、加载态的收尾都只认自己的令牌，旧请求碰不到新请求的状态。
  const inflight = useRef<AbortController | null>(null);
  // 换令牌和清加载态成对：被抢走令牌的旧请求收不了尾，加载态得在这里清
  const begin = () => {
    inflight.current?.abort();
    setBatch(null);
    setPasting(null);
    const ac = new AbortController();
    inflight.current = ac;
    return ac;
  };
  const cancel = () => {
    inflight.current?.abort();
    inflight.current = null;
    setBatch(null);
    setPasting(null);
  };
  useEffect(() => () => inflight.current?.abort(), []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: cancel 只碰 ref 与 setState，不随渲染变
  useEffect(() => {
    if (!open) cancel();
  }, [open]);

  const q = query.trim();
  const browsing = q === "" && directory.browse !== undefined;
  const pickedIds = useMemo(() => new Set(picked.map((p) => p.id)), [picked]);
  const blockedById = useMemo(() => new Map(disabled.map((b) => [b.id, b.reason])), [disabled]);
  const full = room !== undefined && room <= 0;
  const acceptsId = unknownIdKind === "account" ? isUsableId : isLdap;
  const idWord = unknownIdKind === "account" ? "账号" : "ldap";
  const canTree = multiple && directory.members !== undefined;

  const searchLoad = useLoad<DirectoryPage>(
    open && q !== "" ? `s:${q}` : null,
    (signal) => directory.search(q, { signal }),
    200,
  );
  const browseLoad = useLoad<DirectoryPage>(
    open && browsing ? `b:${org ?? ""}` : null,
    (signal) => {
      if (!directory.browse) throw new Error("不支持按部门浏览");
      // 把这个部门自己的 id 链带上，宿主据此给下级算链
      const chain = trail[trail.length - 1]?.chain;
      return directory.browse(org, { signal, ...(chain ? { chain } : {}) });
    },
  );
  const current = browsing ? browseLoad : searchLoad;
  const page = current.load.state === "ok" ? current.load.data : null;
  // 展开只属于这一次搜索回包；换词、重查或进入部门后不沿用。
  const [expandedOrgs, setExpandedOrgs] = useState<DirectoryPage | null>(null);

  const rows = useMemo<Row[]>(() => {
    if (!page) return [];
    const out: Row[] = [];
    if (browsing && trail.length > 0) {
      const parent = trail.length >= 2 ? trail[trail.length - 2] : undefined;
      out.push({ kind: "up", depth: trail.length - 1, label: parent?.name ?? rootLabel });
      const here = trail[trail.length - 1];
      if (canTree && here) out.push({ kind: "here", org: here });
    }
    if (!browsing) for (const p of page.people) out.push({ kind: "person", person: p });
    const orgs = !browsing && expandedOrgs !== page ? page.orgs.slice(0, 3) : page.orgs;
    for (const o of orgs) out.push({ kind: "org", org: o });
    if (browsing) for (const p of page.people) out.push({ kind: "person", person: p });
    if (orgs.length < page.orgs.length)
      out.push({ kind: "more", count: page.orgs.length - orgs.length });
    if (
      !browsing &&
      allowUnknown &&
      unknownIdKind !== "account" &&
      acceptsId(q) &&
      !page.people.some((p) => p.id === q) &&
      !pickedIds.has(q) &&
      // 不能选的人（已经是管理员这类）不给「按 ldap 加」的后门
      !blockedById.has(q)
    )
      out.push({ kind: "raw", id: q });
    return out;
  }, [
    page,
    browsing,
    trail,
    canTree,
    allowUnknown,
    q,
    pickedIds,
    blockedById,
    rootLabel,
    expandedOrgs,
    acceptsId,
    unknownIdKind,
  ]);

  const activeIndex =
    rows.length === 0 ? -1 : Math.min(active.page === page ? active.i : 0, rows.length - 1);
  useEffect(() => {
    if (activeIndex < 0 || !list.current) return;
    const el = list.current.querySelector<HTMLElement>(`[data-row="${activeIndex}"]`);
    if (el) scrollIntoPanel(el);
  }, [activeIndex]);

  // 点外面收起
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (host.current && !host.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const reasonOf = useCallback(
    (p: PickerPerson): string | null => {
      const r = blockedById.get(p.id);
      if (r) return r;
      if (!multiple || pickedIds.has(p.id)) return null;
      if (full) return "名单已满";
      return null;
    },
    [blockedById, multiple, pickedIds, full],
  );

  const checkOf = useCallback(
    (o: PickerOrg) => (canTree ? orgCheck(o, picked, disabled) : null),
    [canTree, picked, disabled],
  );

  // 历史账号可能已登录过，只是目录查不到：没有读回事实时不标「没登录过 Band」。
  const rawPerson = (id: string): PickerPerson => ({
    id,
    name: id,
    ...(unknownIdKind === "ldap" ? { inBand: false } : {}),
  });

  function choose(p: PickerPerson) {
    if (reasonOf(p)) return;
    if (pickedIds.has(p.id)) {
      if (multiple) onUnpick?.([p.id]);
      return;
    }
    onPick([p]);
    say(null);
    if (!multiple) {
      setOpen(false);
      setQuery("");
    }
  }

  /** 勾或取消整个部门。 */
  async function toggleOrg(o: PickerOrg) {
    const check = checkOf(o);
    if (!check || !directory.members || batch) return;
    if (check.state === "on") {
      const ids = idsUnder(o, picked);
      if (ids.length > 0) onUnpick?.(ids);
      say(`取消了${o.name}的 ${ids.length} 人`);
      return;
    }
    const pre = precheckOrgAdd(o, check, room);
    if (pre) {
      say(pre);
      return;
    }
    // 名单不限人数时也有一次能取的上限：部门人数已知超了就不发请求
    if (o.count !== undefined && o.count > MEMBERS_MAX) {
      say(`${o.name}有 ${o.count} 人，超过一次能加的 ${MEMBERS_MAX} 人，没有加`);
      return;
    }
    const ac = begin();
    const signal = ac.signal;
    setBatch(o.id);
    try {
      // 已经按人数判过名额，这里把整个部门取全（不超过一次能取的上限）
      const limit = Math.min(o.count ?? MEMBERS_MAX, MEMBERS_MAX);
      const { people, total } = await directory.members(o.id, {
        signal,
        limit,
        ...(o.chain ? { chain: o.chain } : {}),
      });
      if (signal.aborted) return;
      if (total > people.length) {
        say(`${o.name}有 ${total} 人，超过一次能加的人数，没有加`);
        return;
      }
      const plan = planOrgAdd(o, people, picked, disabled, room);
      if ("refuse" in plan) {
        // 这次不加人，但取回的全员带着链，照样交给宿主补链
        onLearn?.(people.filter((p) => p.chain));
        say(plan.refuse);
        return;
      }
      if (plan.add.length > 0) onPick(plan.add);
      // 先交出新加的人，再把带链的全员（含已在名单里的）交给宿主补链：宿主不会在同一刻收到同一批人的两份状态
      onLearn?.(people.filter((p) => p.chain));
      say(
        plan.add.length === 0
          ? `${o.name}的人都已经选了`
          : `加了${o.name}的 ${plan.add.length} 人${plan.skipped > 0 ? `，${plan.skipped} 人已选或不能选` : ""}`,
      );
    } catch (e) {
      if (!signal.aborted) say(`${o.name}的人没取到：${errorText(e)}`);
    } finally {
      if (inflight.current === ac) {
        inflight.current = null;
        setBatch(null);
      }
    }
  }

  function activate(r: Row) {
    switch (r.kind) {
      case "up":
        setTrail(trail.slice(0, r.depth));
        break;
      case "org":
        // 从搜索结果进部门：上级的 id 不知道，路径从这个部门起
        setTrail(browsing ? [...trail, r.org] : [r.org]);
        setQuery("");
        break;
      case "here":
        void toggleOrg(r.org);
        break;
      case "person":
        choose(r.person);
        break;
      case "raw":
        choose(rawPerson(r.id));
        if (multiple) setQuery("");
        break;
      case "more":
        setExpandedOrgs(page);
        break;
    }
    input.current?.focus();
  }

  const emailDomains = companyEmailDomains ?? directory.companyEmailDomains ?? [];

  async function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData("text");
    // 历史账号（`unknownIdKind="account"`）的 id 可以含 @：公司邮箱转 ldap，其余带 @ 的原样按账号判
    const parsed = parsePasted(text, emailDomains, unknownIdKind);
    const { external, repeated } = parsed;
    const parts = parsed.ids;
    // 单个邮箱地址也按粘贴处理（带 @ 的不是在搜索框里打字）
    if (
      !multiple ||
      (parts.length + external.length < 2 && !(unknownIdKind === "ldap" && /[@＠<＜]/.test(text)))
    )
      return;
    e.preventDefault();
    setReport(null);
    setReportOpen(new Set());
    setCopied(false);
    const bad = parts.filter((x) => !acceptsId(x));
    const shaped = parts.filter((x) => acceptsId(x));
    // 先剔除已在名单、不能选的，再比名额：含老成员的整批粘贴不会因为占了名额被误拒
    const already = shaped.filter((x) => pickedIds.has(x));
    const refused = shaped.filter((x) => !pickedIds.has(x) && blockedById.has(x));
    const ids = shaped.filter((x) => !pickedIds.has(x) && !blockedById.has(x));
    const group = (
      key: string,
      label: string,
      hint: string,
      items: readonly string[],
      warn = true,
    ) => (items.length > 0 ? [{ key, label, hint, warn, items }] : []);
    const baseGroups = (
      over: readonly string[] = [],
      missing: readonly string[] = [],
      why?: string,
    ) => [
      ...group("external", "外部邮箱", "不是公司邮箱，没有加入", external),
      ...group("bad", `不是 ${idWord}`, "格式不对，没有加入", bad),
      ...group(
        "missing",
        allowUnknown ? "组织架构里没查到" : "没找到",
        allowUnknown ? `名字先显示 ${idWord}，已加入` : (why ?? "组织架构里没有这个人"),
        missing,
        !allowUnknown,
      ),
      ...group(
        "refused",
        "不能加入",
        "",
        refused.map((x) => `${x}（${blockedById.get(x) ?? ""}）`),
      ),
      ...group("already", "已在名单", "已跳过", already, false),
      ...group("repeated", "重复", "粘贴里出现多次，只算一次", repeated, false),
      ...group("over", "超出上限", "名单放不下，没有加入", over),
    ];
    const outside = external.length > 0 ? `外部邮箱，没加：${external.join("、")}` : "";
    if (ids.length === 0) {
      const lines = [
        bad.length > 0 ? `这些不是 ${idWord}，没有加：${bad.join("、")}` : "",
        outside,
      ].filter(Boolean);
      setNotice(lines.length > 0 ? lines.join("；") : "粘贴的人都已经选了");
      setReport({ added: 0, groups: baseGroups() });
      if (sheetMode) setOpen(false);
      return;
    }
    if (room !== undefined && ids.length > room) {
      setNotice(`粘贴了 ${ids.length} 个 ${idWord}，名单最多还能加 ${room} 人，没有加`);
      setReport({ added: 0, groups: baseGroups(ids) });
      if (sheetMode) setOpen(false);
      return;
    }
    let found: readonly PickerPerson[] = [];
    let missing: readonly string[] = ids;
    let why: string | undefined;
    if (directory.resolve) {
      const signal = begin().signal;
      setPasting(ids.length + external.length);
      try {
        const r = await directory.resolve(ids, { signal });
        if (signal.aborted) return;
        found = r.people;
        missing = r.missing;
        why = r.fallback;
      } catch (err) {
        if (!signal.aborted) setNotice(`粘贴的 ${idWord} 没查成：${errorText(err)}`);
        return;
      } finally {
        if (!signal.aborted) setPasting(null);
      }
    }
    const extra = allowUnknown ? missing.map(rawPerson) : [];
    const seen = new Set<string>();
    const add = [...found, ...extra].filter(
      (p) => !blockedById.has(p.id) && !seen.has(p.id) && seen.add(p.id),
    );
    if (add.length > 0) onPick(add);
    const tail = [
      !allowUnknown && missing.length > 0
        ? `${missing.length} 个没找到：${missing.join("、")}${why ? `（${why}）` : ""}`
        : "",
      bad.length > 0 ? `这些不是 ${idWord}：${bad.join("、")}` : "",
      outside,
    ].filter(Boolean);
    // 不卡 ldap 的入口（项目成员邀请）也要说清哪些在组织架构里没查到，别让它们混在名单里不被看见
    if (allowUnknown && missing.length > 0)
      tail.unshift(
        `${missing.length} 个组织架构里没查到，名字先显示 ${idWord}：${missing.join("、")}`,
      );
    setNotice(`加了 ${add.length} 人${tail.length > 0 ? `；${tail.join("；")}` : ""}`);
    setReport({ added: add.length, groups: baseGroups([], missing, why) });
    if (sheetMode) setOpen(false);
  }

  /** 回执里没加进来的项（不含只是跳过的），可以整段复制回去改。 */
  const reportMisses = (r: PasteReport) =>
    r.groups.filter((g) => g.warn && g.key !== "refused").flatMap((g) => g.items);

  const onKeyDown = withImeGuard((e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setOpen(true);
      if (rows.length === 0) return;
      const d = e.key === "ArrowDown" ? 1 : -1;
      setActive({ page, i: (activeIndex + d + rows.length) % rows.length });
      return;
    }
    if (e.key === "Enter") {
      if (!open) return;
      e.preventDefault();
      const r = rows[activeIndex];
      if (r) activate(r);
      return;
    }
    // 空格：搜索框空着时勾或取消高亮的部门（查询里有字时照常输入）
    if (e.key === " " && open && query === "") {
      const r = rows[activeIndex];
      if (r?.kind === "org" || r?.kind === "here") {
        e.preventDefault();
        void toggleOrg(r.org);
      } else if (r?.kind === "person" && multiple) {
        e.preventDefault();
        choose(r.person);
      }
      return;
    }
    if (e.key === "ArrowRight" && open && query === "") {
      const r = rows[activeIndex];
      if (r?.kind === "org") {
        e.preventDefault();
        activate(r);
      }
      return;
    }
    if (
      (e.key === "ArrowLeft" || e.key === "Backspace") &&
      open &&
      query === "" &&
      browsing &&
      trail.length > 0
    ) {
      e.preventDefault();
      setTrail(trail.slice(0, -1));
      return;
    }
    if (e.key === "Escape" && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
  });

  const activeId = activeIndex >= 0 ? `${id}-r${activeIndex}` : undefined;
  const ph =
    !multiple && picked.length > 0
      ? "换一个人"
      : full
        ? "名单已满"
        : (placeholder ?? (directory.browse ? "搜姓名、ldap 或部门" : "搜姓名或 ldap"));

  let body: ReactNode;
  if (
    (!browsing && q === "") ||
    (browsing && page?.fallback && page.orgs.length === 0 && page.people.length === 0)
  ) {
    body = <div className="band-plugin-react-pp-state">输入姓名或 ldap 查找</div>;
  } else if (current.load.state === "loading" || current.load.state === "idle") {
    body = <Tuning label={browsing ? "正在读组织架构" : "正在查"} />;
  } else if (current.load.state === "error") {
    body = (
      <div className="band-plugin-react-pp-state band-plugin-react-retry" role="alert">
        <div className="band-plugin-react-error">
          {browsing ? "组织架构没读出来" : "没查成"}：{current.load.message}
        </div>
        <button type="button" className="btn sm" onClick={current.reload}>
          重试
        </button>
      </div>
    );
  } else if (rows.length === 0) {
    body = (
      <div className="band-plugin-react-pp-state">
        {browsing ? "这个部门没有人" : `没有找到「${q}」`}
      </div>
    );
  } else {
    body = (
      // biome-ignore lint/a11y/useFocusableInteractive: 焦点留在输入框，列表靠 aria-activedescendant
      <div
        className="band-plugin-react-pp-list"
        // biome-ignore lint/a11y/useSemanticElements: 换成 select 就不是可搜索的组合框了
        role="listbox"
        id={listId}
        ref={list}
        aria-label={`${label}的候选`}
        aria-multiselectable={multiple || undefined}
      >
        {rows.map((r, i) => (
          <RowView
            key={rowKey(r)}
            row={r}
            index={i}
            optionId={`${id}-r${i}`}
            active={i === activeIndex}
            multiple={multiple}
            picked={r.kind === "person" && pickedIds.has(r.person.id)}
            reason={r.kind === "person" ? reasonOf(r.person) : null}
            check={r.kind === "org" || r.kind === "here" ? checkOf(r.org) : null}
            batching={(r.kind === "org" || r.kind === "here") && batch === r.org.id}
            query={browsing ? "" : q}
            onHover={() => setActive({ page, i })}
            onActivate={() => activate(r)}
            onToggleOrg={(o) => {
              void toggleOrg(o);
              input.current?.focus();
            }}
          />
        ))}
      </div>
    );
  }

  // 分享的历史账号输入不依赖目录搜索：搜索词有自己的长度限制，目录不可用也不应挡手动加入。
  const manualAccount =
    unknownIdKind === "account" &&
    allowUnknown &&
    acceptsId(q) &&
    !pickedIds.has(q) &&
    !blockedById.has(q)
      ? q
      : null;
  const reason = page?.fallback ?? directory.unavailable;
  const chosen = !multiple ? picked[0] : undefined;
  const fieldNode = (
    <div
      className={`band-plugin-react-pp-field field-host${pasting !== null ? " is-pasting" : ""}`}
      ref={fieldRef}
    >
      <Icon icon={Search} className="band-plugin-react-pp-icon" />
      {chosen && (
        <span className="band-plugin-react-pp-chosen">
          <Avatar id={chosen.id} name={chosen.name} size="xs" decorative />
          {chosen.name}
          {chosen.name !== chosen.id && (
            <span className="band-plugin-react-pp-id">{chosen.id}</span>
          )}
          <button
            type="button"
            aria-label={`换掉${chosen.name}`}
            onClick={() => {
              onUnpick?.([chosen.id]);
              input.current?.focus();
            }}
          >
            ×
          </button>
        </span>
      )}
      <input
        ref={input}
        className="field bare"
        id={inputId}
        role="combobox"
        aria-label={label}
        aria-describedby={describedBy}
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open ? activeId : undefined}
        value={query}
        placeholder={ph}
        disabled={busy}
        readOnly={pasting !== null}
        aria-busy={pasting !== null || undefined}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setNotice(null);
        }}
        onKeyDown={onKeyDown}
        onPaste={(e) => void onPaste(e)}
      />
      {pasting !== null && (
        <output className="band-plugin-react-pp-pasting">
          <Staff />
          正在识别 {pasting} 个…
        </output>
      )}
    </div>
  );
  return (
    <div className="band-plugin-react-pp" ref={host}>
      {sheetMode ? (
        <button
          type="button"
          className="band-plugin-react-pp-field field-host band-plugin-react-pp-trigger"
          aria-label={label}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <Icon icon={Search} className="band-plugin-react-pp-icon" />
          <span className="band-plugin-react-pp-trigger-text">{ph}</span>
        </button>
      ) : (
        fieldNode
      )}
      {multiple && !busy && (
        <p className="band-plugin-react-pp-hint">
          <Icon icon={ClipboardPaste} />
          <span>{pasteHint}</span>
        </p>
      )}
      {report && (
        <section className="band-plugin-react-pp-report" aria-label="粘贴结果">
          <div className="band-plugin-react-pp-report-head">
            <span className="band-plugin-react-pp-report-ok" aria-hidden="true">
              <Icon icon={Check} />
            </span>
            <b>已加入 {report.added} 人</b>
            <span className="band-plugin-react-pp-report-miss">
              {reportMisses(report).length > 0 ? `${reportMisses(report).length} 项没有加入` : ""}
            </span>
            <button
              type="button"
              className="iconbtn"
              aria-label="关闭粘贴结果"
              onClick={() => setReport(null)}
            >
              <Icon icon={X} />
            </button>
          </div>
          {report.groups.map((g) => {
            const open = reportOpen.has(g.key);
            const shown = open ? g.items : g.items.slice(0, REPORT_HEAD);
            return (
              <div key={g.key} className="band-plugin-react-pp-report-group">
                <div className="band-plugin-react-pp-report-label">
                  {g.warn && (
                    <span className="band-plugin-react-pp-report-warn" aria-hidden="true">
                      <Icon icon={TriangleAlert} size={16} />
                    </span>
                  )}
                  <b>
                    {g.label} · {g.items.length}
                  </b>
                  {g.hint && <span>{g.hint}</span>}
                </div>
                <div className="band-plugin-react-pp-report-items">
                  {shown.map((t) => (
                    <span key={t} title={t}>
                      {t}
                    </span>
                  ))}
                  {g.items.length > REPORT_HEAD && !open && (
                    <button
                      type="button"
                      onClick={() => setReportOpen(new Set([...reportOpen, g.key]))}
                    >
                      另外 {g.items.length - REPORT_HEAD} 个
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {reportMisses(report).length > 0 && (
            <div>
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  void navigator.clipboard?.writeText(reportMisses(report).join("\n")).then(
                    () => setCopied(true),
                    () => setCopied(false),
                  );
                }}
              >
                <Icon icon={Copy} />
                {copied ? "已复制" : `复制没加入的 ${reportMisses(report).length} 项`}
              </button>
            </div>
          )}
        </section>
      )}
      {notice && (
        <output className={report ? "sr-only" : "band-plugin-react-pp-notice"}>{notice}</output>
      )}
      {open && !busy && sheetMode && (
        <Sheet
          title={label}
          className="band-plugin-react-pp-sheet"
          onClose={() => setOpen(false)}
          hideClose
          top={fieldNode}
          actions={
            <button type="button" className="btn sm" onClick={() => setOpen(false)}>
              完成
            </button>
          }
          footer={
            <span className="band-plugin-react-pp-pop-count">
              已选 {picked.length}
              {room !== undefined ? ` / ${picked.length + room}` : ""} 人
            </span>
          }
        >
          {reason && <div className="band-plugin-react-pp-fallback">{reason}</div>}
          {browsing && (
            <nav className="band-plugin-react-pp-trail" aria-label="部门路径">
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setTrail([])}
                aria-current={trail.length === 0 ? "location" : undefined}
              >
                {rootLabel}
              </button>
              {trail.map((t, i) => (
                <span key={t.id}>
                  <span aria-hidden="true">/</span>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setTrail(trail.slice(0, i + 1))}
                    aria-current={i === trail.length - 1 ? "location" : undefined}
                  >
                    {t.name}
                  </button>
                </span>
              ))}
            </nav>
          )}
          {body}
          {manualAccount && (
            <button
              type="button"
              className="btn ghost sm band-plugin-react-pp-manual"
              disabled={full}
              onClick={() => {
                const person = page?.people.find((p) => p.id === manualAccount);
                activate(person ? { kind: "person", person } : { kind: "raw", id: manualAccount });
                if (person && multiple) setQuery("");
                if (!multiple) setOpen(false);
              }}
              onKeyDown={withImeGuard((e: KeyboardEvent<HTMLButtonElement>) => {
                if (e.key !== "Escape") return;
                e.preventDefault();
                e.stopPropagation();
                input.current?.focus();
                setOpen(false);
              })}
            >
              按账号加「{manualAccount}」
            </button>
          )}
          {page?.truncated && !browsing && (
            <div className="band-plugin-react-pp-sub band-plugin-react-pp-foot">
              只显示了前 {page.people.length} 人，换个更准的词
            </div>
          )}
        </Sheet>
      )}
      {open && !busy && !sheetMode && (
        <div className="band-plugin-react-pp-pop" style={popStyle.style} data-side={popStyle.side}>
          {reason && <div className="band-plugin-react-pp-fallback">{reason}</div>}
          {browsing && (
            <nav className="band-plugin-react-pp-trail" aria-label="部门路径">
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setTrail([])}
                aria-current={trail.length === 0 ? "location" : undefined}
              >
                {rootLabel}
              </button>
              {trail.map((t, i) => (
                <span key={t.id}>
                  <span aria-hidden="true">/</span>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setTrail(trail.slice(0, i + 1))}
                    aria-current={i === trail.length - 1 ? "location" : undefined}
                  >
                    {t.name}
                  </button>
                </span>
              ))}
            </nav>
          )}
          {body}
          {manualAccount && (
            <button
              type="button"
              className="btn ghost sm band-plugin-react-pp-manual"
              disabled={full}
              onClick={() => {
                const person = page?.people.find((p) => p.id === manualAccount);
                activate(person ? { kind: "person", person } : { kind: "raw", id: manualAccount });
                if (person && multiple) setQuery("");
                if (!multiple) setOpen(false);
              }}
              onKeyDown={withImeGuard((e: KeyboardEvent<HTMLButtonElement>) => {
                if (e.key !== "Escape") return;
                e.preventDefault();
                e.stopPropagation();
                input.current?.focus();
                setOpen(false);
              })}
            >
              按账号加「{manualAccount}」
            </button>
          )}
          {page?.truncated && !browsing && (
            <div className="band-plugin-react-pp-sub band-plugin-react-pp-foot">
              只显示了前 {page.people.length} 人，换个更准的词
            </div>
          )}
          {multiple && (
            <div className="band-plugin-react-pp-pop-foot">
              <span className="band-plugin-react-pp-pop-count">
                已选 {picked.length}
                {room !== undefined ? ` / ${picked.length + room}` : ""} 人
              </span>
              <button
                type="button"
                className="btn sm"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setOpen(false);
                  input.current?.focus({ preventScroll: true });
                }}
              >
                完成
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** 命中查询的字包 `<mark>`。 */
function mark(text: string, q: string): ReactNode {
  if (q === "") return text;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

function checkLabel(o: PickerOrg, check: OrgCheck): string {
  if (check.state === "on") return `取消${o.name}全部 ${check.selectable} 人`;
  return `选${o.name}全部 ${check.selectable} 人${check.selected > 0 ? `（已选 ${check.selected} 人）` : ""}`;
}

function RowView({
  row,
  index,
  optionId,
  active,
  multiple,
  picked,
  reason,
  check,
  batching,
  query,
  onHover,
  onActivate,
  onToggleOrg,
}: {
  row: Row;
  index: number;
  optionId: string;
  active: boolean;
  multiple: boolean;
  picked: boolean;
  reason: string | null;
  check: OrgCheck | null;
  batching: boolean;
  query: string;
  onHover(): void;
  onActivate(): void;
  onToggleOrg(o: PickerOrg): void;
}) {
  const cls = `band-plugin-react-pp-row${active ? " is-active" : ""}${reason ? " is-off" : ""}`;
  const common = {
    id: optionId,
    role: "option" as const,
    "data-row": index,
    "aria-selected": active,
    className: cls,
    onMouseMove: onHover,
    onMouseDown: (e: { preventDefault(): void }) => e.preventDefault(),
    onClick: () => onActivate(),
  };
  switch (row.kind) {
    case "up":
      return (
        <div {...common}>
          <span className="band-plugin-react-pp-chev" aria-hidden="true">
            <Icon icon={ChevronLeft} />
          </span>
          <span className="band-plugin-react-pp-name">返回 {row.label}</span>
        </div>
      );
    case "here":
      return (
        <div {...common} aria-checked={check ? check.state === "on" : undefined}>
          {check && (
            <TriBox
              state={check.state}
              disabled={check.selectable === 0 || batching}
              label={checkLabel(row.org, check)}
              onToggle={() => onToggleOrg(row.org)}
            />
          )}
          <span className="band-plugin-react-pp-main">
            <span className="band-plugin-react-pp-name">
              {batching ? "正在取部门的人…" : `整个${row.org.name}`}
            </span>
          </span>
          {check && (
            <span className="band-plugin-react-pp-meta">
              {check.selected > 0 ? `已选 ${check.selected} / ` : ""}
              {check.selectable} 人
            </span>
          )}
        </div>
      );
    case "org":
      return (
        <div
          {...common}
          aria-checked={
            check ? (check.state === "mixed" ? "mixed" : check.state === "on") : undefined
          }
        >
          {check ? (
            <TriBox
              state={check.state}
              disabled={check.selectable === 0 || batching}
              label={checkLabel(row.org, check)}
              onToggle={() => onToggleOrg(row.org)}
            />
          ) : (
            <span className="band-plugin-react-pp-dept" aria-hidden="true">
              <Icon icon={Building2} />
            </span>
          )}
          <span className="band-plugin-react-pp-main">
            <span className="band-plugin-react-pp-name">
              {batching ? "正在取部门的人…" : mark(row.org.name, query)}
            </span>
            {query !== "" && row.org.path && (
              <span
                className="band-plugin-react-pp-sub band-plugin-react-pp-path"
                title={row.org.path}
              >
                {row.org.path}
              </span>
            )}
          </span>
          {row.org.count !== undefined && (
            <span className="band-plugin-react-pp-meta">
              {check && check.selected > 0 ? `已选 ${check.selected} / ` : ""}
              {row.org.count} 人
            </span>
          )}
          <span className="band-plugin-react-pp-chev" aria-hidden="true">
            <Icon icon={ChevronRight} />
          </span>
        </div>
      );
    case "person": {
      const p = row.person;
      return (
        <div
          {...common}
          aria-disabled={reason ? true : undefined}
          aria-checked={multiple ? picked : undefined}
        >
          {multiple && (
            <input
              type="checkbox"
              className="checkbox"
              checked={picked}
              readOnly
              tabIndex={-1}
              aria-hidden="true"
              disabled={!!reason}
            />
          )}
          <Avatar id={p.id} name={p.name} size="sm" decorative />
          <span className="band-plugin-react-pp-main">
            <span className="band-plugin-react-pp-name">
              {mark(p.name, query)}{" "}
              <span className="band-plugin-react-pp-id">{mark(p.id, query)}</span>
            </span>
            {(reason || p.path) && (
              <span className="band-plugin-react-pp-sub band-plugin-react-pp-path" title={p.path}>
                {reason ?? p.path}
              </span>
            )}
          </span>
          {!multiple && picked && <span className="band-plugin-react-pp-meta">已选</span>}
        </div>
      );
    }
    case "raw":
      return (
        <div {...common}>
          <span className="band-plugin-react-pp-all" aria-hidden="true">
            <Icon icon={Plus} />
          </span>
          <span className="band-plugin-react-pp-main">
            <span className="band-plugin-react-pp-name">按 ldap 加「{row.id}」</span>
            <span className="band-plugin-react-pp-sub">组织架构里没有这个人，名字先显示 ldap</span>
          </span>
        </div>
      );
    case "more":
      return <div {...common}>还有 {row.count} 个部门</div>;
  }
}

export interface PersonPickerProps
  extends Omit<PersonSearchProps, "picked" | "onPick" | "onUnpick" | "room" | "multiple"> {
  /** 受控：名单上的人，按加入先后。 */
  value: readonly PickerPerson[];
  onChange(next: readonly PickerPerson[]): void;
  /** 名单上限（同服务端）。 */
  max?: number;
  /**
   * 只读：只列名单，没有加人和移出。
   * @default false
   */
  readOnly?: boolean;
  /**
   * 移出前在行内再确认一次（改动即时生效的名单用；有「保存」的表单不用）。
   * @default false
   */
  confirmRemove?: boolean;
  /**
   * 名单为空时的一句话。
   * @default "还没有人"
   */
  emptyText?: string;
  /**
   * 这些人不能移出与原因（「创建人」）；取消整个部门时也不动他们。
   * @default {}
   */
  locked?: Readonly<Record<string, string>>;
  /** 换掉下面的加人框（一次加一个、要另填角色再提交的地方：放单选的 `PersonSearch` 和提交按钮）。 */
  addSlot?: ReactNode;
}

/** 名单 + 加人：已选的人一行一个（头像、名字、ldap、部门），可移出；下面是多选的 `PersonSearch`。 */
export function PersonPicker({
  value,
  onChange,
  max,
  readOnly = false,
  confirmRemove = false,
  emptyText = "还没有人",
  locked = {},
  addSlot,
  label,
  ...search
}: PersonPickerProps) {
  const [confirming, setConfirming] = useState<string | null>(null);
  const room = max === undefined ? undefined : Math.max(0, max - value.length);
  // 人员 id 可能与对象原型属性同名，锁名单只认调用方给的自有条目。
  const lockOf = (id: string) => (Object.hasOwn(locked, id) ? locked[id] : undefined);
  // 新加的人排在最上面（连续加人时不用滚），并短暂高亮；已选名单里的顺序因此是「后加的在前」
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const [expanded, setExpanded] = useState(false);
  const [undo, setUndo] = useState<{
    text: string;
    restore: readonly PickerPerson[];
    /** 移出后留在名单里的人：它们有一个不在了，说明宿主清空或换了名单，旧快照不能再写回。 */
    kept: readonly string[];
  } | null>(null);
  const [scroll, setScroll] = useState({ top: 0, height: 0, view: 0 });
  const listRef = useRef<HTMLUListElement>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(undoTimer.current), []);
  const showUndo = (text: string, restore: readonly PickerPerson[], kept: readonly string[]) => {
    clearTimeout(undoTimer.current);
    setUndo({ text, restore, kept });
    undoTimer.current = setTimeout(() => setUndo(null), 6000);
  };
  const remove = (ids: readonly string[], text: string) => {
    const gone = new Set(ids);
    const next = value.filter((p) => !gone.has(p.id));
    showUndo(
      text,
      value,
      next.map((p) => p.id),
    );
    onChange(next);
    setConfirming(null);
  };
  const ordered = useMemo(() => [...value].reverse(), [value]);
  const measure = useCallback(() => {
    const el = listRef.current;
    if (el) setScroll({ top: el.scrollTop, height: el.scrollHeight, view: el.clientHeight });
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 名单或展开态变了重量一次
  useLayoutEffect(measure, [ordered, expanded, measure]);
  const hidden =
    !expanded && scroll.height > scroll.view + 4
      ? Math.max(
          0,
          ordered.length -
            Math.ceil((scroll.top + scroll.view) / (scroll.height / Math.max(1, ordered.length))),
        )
      : 0;
  const undoLive = undo?.kept.every((id) => value.some((p) => p.id === id)) ? undo : null;
  const hasMore = !expanded && scroll.height > scroll.view + 4;
  return (
    <div className="band-plugin-react-pp-picker">
      {!readOnly && addSlot}
      {!readOnly && !addSlot && (
        <PersonSearch
          {...search}
          label={label}
          multiple
          picked={value}
          room={room}
          onPick={(people) => {
            const have = new Set(value.map((p) => p.id));
            const added: PickerPerson[] = [];
            for (const p of people)
              if (!have.has(p.id)) {
                have.add(p.id);
                added.push(p);
              }
            if (added.length === 0) return;
            setFresh(new Set(added.map((p) => p.id)));
            setUndo(null);
            if (listRef.current) listRef.current.scrollTop = 0;
            onChange([...value, ...added]);
          }}
          onUnpick={(ids) => {
            const drop = new Set(ids.filter((i) => !lockOf(i)));
            if (drop.size > 0) remove([...drop], `已移出 ${drop.size} 人`);
          }}
        />
      )}
      <div className="band-plugin-react-pp-head">
        <b>已选</b>
        <span className="band-plugin-react-pp-head-count">
          {value.length}
          {max !== undefined ? ` / ${max}` : ""} 人
        </span>
        <span className="band-plugin-react-pp-head-gap" />
        {!readOnly && value.length > 1 && (
          <button
            type="button"
            className="btn ghost sm"
            disabled={search.busy}
            onClick={() => {
              const ids = value.filter((p) => !lockOf(p.id)).map((p) => p.id);
              if (ids.length > 0) remove(ids, `已清空 ${ids.length} 人`);
            }}
          >
            清空
          </button>
        )}
      </div>
      {undoLive && (
        <output className="band-plugin-react-pp-undo">
          <span>{undoLive.text}</span>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => {
              onChange(undoLive.restore);
              clearTimeout(undoTimer.current);
              setUndo(null);
            }}
          >
            <Icon icon={Undo2} />
            撤销
          </button>
        </output>
      )}
      {value.length === 0 ? (
        <div className="band-plugin-react-pp-empty">{emptyText}</div>
      ) : (
        <div className="band-plugin-react-pp-scroll" data-more={hasMore ? "true" : "false"}>
          <ul
            ref={listRef}
            className={`band-plugin-react-pp-people${expanded ? " is-open" : ""}`}
            aria-label={`${label}：已选 ${value.length} 人`}
            onScroll={measure}
          >
            {ordered.map((p) => (
              <li
                key={p.id}
                className={`band-plugin-react-pp-person${fresh.has(p.id) ? " is-new" : ""}`}
              >
                <Avatar id={p.id} name={p.name} size="sm" decorative />
                <span className="band-plugin-react-pp-main">
                  <span className="band-plugin-react-pp-name">
                    {p.name}{" "}
                    {p.name !== p.id && <span className="band-plugin-react-pp-id">{p.id}</span>}
                  </span>
                  {(p.path || p.inBand === false) && (
                    <span
                      className="band-plugin-react-pp-sub band-plugin-react-pp-path"
                      title={p.path}
                    >
                      {[p.path, p.inBand === false ? "没登录过 Band" : ""]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  )}
                </span>
                {readOnly ? null : lockOf(p.id) ? (
                  <span className="band-plugin-react-pp-meta">{lockOf(p.id)}</span>
                ) : confirming === p.id ? (
                  <span
                    className="band-plugin-react-pp-confirm"
                    // biome-ignore lint/a11y/useSemanticElements: 行内确认是一组按钮，不是表单分组
                    role="group"
                    aria-label={`确认移出${p.name}`}
                  >
                    <span>移出{p.name}？</span>
                    <button
                      type="button"
                      className="btn sm danger"
                      onClick={() => remove([p.id], `已移出${p.name}`)}
                    >
                      移出
                    </button>
                    <button
                      type="button"
                      className="btn sm ghost"
                      onClick={() => setConfirming(null)}
                    >
                      取消
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="iconbtn band-plugin-react-pp-x"
                    aria-label={`移出${p.name}`}
                    disabled={search.busy}
                    onClick={() =>
                      confirmRemove ? setConfirming(p.id) : remove([p.id], `已移出${p.name}`)
                    }
                  >
                    <Icon icon={X} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {(hasMore || expanded) && (
        <button
          type="button"
          className="btn ghost sm band-plugin-react-pp-more"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "收起名单" : `还有 ${hidden} 人，展开全部`}
        </button>
      )}
    </div>
  );
}

/** 宿主人员目录接口（结构兼容 `ctx.people`）。 */
export interface PeopleApi {
  search(q: string): Promise<DirectoryPage>;
  org(id: string | null, opts?: { chain?: string }): Promise<DirectoryPage>;
  members(
    orgId: string,
    opts?: { limit?: number; chain?: string },
  ): Promise<{ people: readonly PickerPerson[]; total: number }>;
  resolve(ids: readonly string[]): Promise<{
    people: readonly PickerPerson[];
    missing: readonly string[];
    fallback?: string;
  }>;
  readonly companyEmailDomains?: readonly string[];
}

/**
 * 选人的数据口：宿主给了 `ctx.people` 就按组织架构选（没登录过 Band 的人也搜得到、能按部门浏览）；老宿主没有时退回
 * 原来的用户目录搜索（各设置接口上的 `searchUsers`：只有登录过 Band 的人，只能搜、不能按部门浏览）；连 `searchUsers` 也没有
 * （如内测名单）就只能按 ldap 加、粘贴多个 ldap。两种退路都在弹层顶上写明原因。
 */
export function directoryFor(
  people: PeopleApi | undefined,
  searchUsers?: (q: string) => Promise<readonly { id: string; displayName: string }[]>,
): PersonDirectory {
  if (people) return peopleDirectory(people);
  // 弹层顶上写原因：没有组织架构时搜得到谁、怎么加
  if (!searchUsers)
    return {
      unavailable: "这里没有接组织架构，搜不了人：输入 ldap 按 ldap 加，也可以粘贴多个 ldap",
      search: async () => ({ orgs: [], people: [] }),
    };
  return {
    unavailable: "组织架构没有接上：只能搜登录过 Band 的人，也可以按 ldap 加",
    async search(q) {
      const users = await searchUsers(q);
      return {
        orgs: [],
        people: users.map((u) => ({ id: u.id, name: u.displayName, inBand: true })),
      };
    },
  };
}

/** 把宿主的人员目录（`ctx.people`）接成选择器的数据口。取消信号不往下传：过期的结果组件自己丢掉。 */
export function peopleDirectory(api: PeopleApi): PersonDirectory {
  return {
    search: (q) => api.search(q),
    browse: (id, o) => api.org(id, o.chain ? { chain: o.chain } : {}),
    members: (id, o) => api.members(id, { limit: o.limit, ...(o.chain ? { chain: o.chain } : {}) }),
    resolve: (ids) => api.resolve(ids),
    ...(api.companyEmailDomains ? { companyEmailDomains: api.companyEmailDomains } : {}),
  };
}
