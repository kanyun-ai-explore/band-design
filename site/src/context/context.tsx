/**
 * 项目 Context（/context，可交互稿）：一个项目的产物、文件、记忆住在一页里。
 * 只用页面模式（/patterns）这一层来拼：集合页骨架（页头 → 工具栏 → 分节网格或列表）、四档按主区宽度、动作位置照规则；
 * 卡片就是整体演示（demo.tsx）的 FileCard，外壳、页头、项目页头直接取 patterns.tsx 的件，不另画。
 * 数据虚构。
 */
import { Crumbs } from "../crumbs";
import {
  Check,
  Ellipsis,
  FileText,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  Table2,
  Upload,
} from "lucide-react";
import { Fragment, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type Art, COPY_DOC, FileCard, Segmented } from "../demo/demo";
import { usePaused } from "../embeds/motion";
import {
  MenuBtn,
  PageHead,
  Shell,
  Stage,
  WIDTHS,
  type Width,
  WorkbenchPage,
  tierOf,
} from "../patterns/patterns";
import { href } from "../routes";
import "../demo/next.css";
import "../patterns/patterns.css";
import "./context.css";

/* ---------- 数据 ---------- */

/** 一样东西属于哪一块：产物（按阶段、走评审）、文件（放进来的 + 过程文件）、记忆。 */
type Part = "artifact" | "file" | "memory";
type Source = "upload" | "online" | "library" | "process";

interface Item extends Art {
  part: Part;
  stage?: string;
  source?: Source;
  /** 文件卡下面那一行：来源。 */
  origin?: string;
  /** 列表「更新」一列。 */
  when: string;
  body?: string;
}

const PROJECT = { name: "春季读书会海报", ws: "海报工坊" };

const SEED: Item[] = [
  {
    id: "a1",
    when: "11-22 21:40",
    part: "artifact",
    stage: "文案",
    name: "海报文案",
    meta: "Rondo · 11-22 21:40",
    kind: "doc",
    review: true,
    state: { tone: "warn", text: "待评审" },
    doc: COPY_DOC,
  },
  {
    id: "a2",
    when: "11-20",
    part: "artifact",
    stage: "素材",
    name: "参考图集",
    meta: "Rondo · 11-20",
    kind: "image",
    art: "b",
    state: { tone: "ok", text: "已批准" },
  },
  {
    id: "a3",
    when: "11-20",
    part: "artifact",
    stage: "素材",
    name: "素材清单",
    meta: "林夏 · 11-20",
    kind: "sheet",
    state: { tone: "ok", text: "已批准" },
  },
  {
    id: "f1",
    when: "11-19",
    part: "file",
    source: "upload",
    name: "往期活动照片",
    meta: "林夏 上传 · 11-19",
    origin: "林夏 上传",
    kind: "image",
    art: "c",
  },
  {
    id: "f2",
    when: "11-18",
    part: "file",
    source: "online",
    name: "馆方品牌规范",
    meta: "从在线文档导入 · 周屿",
    origin: "从在线文档导入 · 周屿",
    kind: "doc",
    doc: {
      title: "馆方品牌规范",
      lines: ["主色馆方蓝，辅色米白；标题用宋体，正文用黑体。"],
      bullets: ["标志四周留白不少于标志高度的一半", "不加描边、不加投影"],
    },
  },
  {
    id: "f3",
    when: "11-18",
    part: "file",
    source: "library",
    name: "阅览室平面图",
    meta: "来自 我的资料 · 林夏 添加",
    origin: "来自 我的资料 · 林夏 添加 · 引用第 2 版",
    kind: "image",
    art: "a",
  },
  {
    id: "f4",
    when: "11-22",
    part: "file",
    source: "process",
    stage: "文案",
    name: "文案方向三选一",
    meta: "Rondo · 过程文件 · 11-22",
    origin: "Rondo 在「文案」阶段写的过程文件",
    kind: "doc",
    doc: {
      title: "文案方向三选一",
      lines: ["A 安静邀请；B 节日感；C 书单导向。推荐 A：和馆方调性一致。"],
      bullets: ["A：一起把春天读完", "B：四月读书节", "C：本季十本书"],
    },
  },
  {
    id: "f5",
    when: "11-20",
    part: "file",
    source: "process",
    stage: "素材",
    name: "读者调研摘要",
    meta: "Rondo · 过程文件 · 11-20",
    origin: "Rondo 在「素材」阶段写的过程文件",
    kind: "doc",
    doc: {
      title: "读者调研摘要",
      lines: ["周六下午到馆的以 25–40 岁为主，带孩子的家庭占三成。"],
    },
  },
  {
    id: "m1",
    when: "11-22",
    part: "memory",
    name: "MEMORY.md",
    meta: "Rondo 记下 · 11-22",
    kind: "doc",
    body: "这个项目的约定：\n- 海报只用馆方蓝和米白\n- 活动时间固定周六 14:00，三楼阅览室\n- 文案不用感叹号",
  },
  {
    id: "m2",
    when: "11-21",
    part: "memory",
    name: "受众.md",
    meta: "林夏 改过 · 11-21",
    kind: "doc",
    body: "主要受众：周末到馆的上班族和带孩子的家庭。\n- 语气安静，不催促\n- 少用行话",
  },
];

/** 我的资料里能加进来的（「从我的资料添加」）。 */
const LIBRARY: { id: string; name: string; meta: string; kind: Art["kind"]; art?: Art["art"] }[] = [
  { id: "f3", name: "阅览室平面图", meta: "图片 · 11-18", kind: "image", art: "a" },
  { id: "l2", name: "馆藏书单 2026", meta: "表格 · 11-15", kind: "sheet" },
  { id: "l3", name: "去年海报定稿", meta: "图片 · 2025-04", kind: "image", art: "b" },
];

/** 工坊流程里的阶段顺序。 */
const STAGES = ["素材", "文案", "设计", "定稿"];

const OTHER_PROJECTS = ["新品发布短片", "季度复盘报告"];

/** 记忆正文 → 卡片上那一页。 */
function memoryDoc(it: Item): Item {
  const [head = "", ...rest] = (it.body ?? "").split("\n");
  const bullets = rest.filter((l) => l.startsWith("- ")).map((l) => l.slice(2));
  const lines = [head, ...rest.filter((l) => l && !l.startsWith("- "))];
  return { ...it, doc: { title: it.name, lines, bullets } };
}

const whereOf = (it: Item) =>
  it.part === "artifact"
    ? `${it.stage}阶段`
    : it.part === "memory"
      ? "记忆"
      : it.source === "process"
        ? "过程文件"
        : "放进来的";

function KindIcon({ kind }: { kind: Art["kind"] }) {
  if (kind === "image") return <ImageIcon aria-hidden="true" />;
  if (kind === "sheet") return <Table2 aria-hidden="true" />;
  return <FileText aria-hidden="true" />;
}

/* ---------- 浮层：菜单、对话框、提示 ---------- */

/** 按键来自演示窗口里（或焦点落在 body）才由窗口里的浮层处理；站点别处的 Esc 不拦。 */
const fromWindow = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return t === document.body || !!t?.closest(".ds-demo-app");
};

type MenuItem = {
  label: string;
  kbd?: string;
  danger?: boolean;
  on?: () => void;
  /** 有值就是勾选项（menuitemcheckbox），点了菜单不收，便于连着改几个条件 */
  checked?: boolean;
  /** 这一项上面先写一个小标题（不画分隔线） */
  group?: string;
};

function PopMenu({ items, onClose, label }: { items: MenuItem[]; onClose: () => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const close = (e: MouseEvent) => {
      if (!ref.current?.parentElement?.contains(e.target as Node)) onClose();
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && fromWindow(e)) {
        e.stopPropagation();
        ref.current?.parentElement?.querySelector<HTMLButtonElement>("button[aria-haspopup]")?.focus();
        onClose();
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc, true);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc, true);
    };
  }, [onClose]);
  return (
    <div ref={ref} className="ds-n-menu" role="menu" aria-label={label}>
      {items.map((it) => (
        <Fragment key={it.label}>
          {it.group ? <span className="ds-cx-menuh">{it.group}</span> : null}
          <button
            type="button"
            role={it.checked === undefined ? "menuitem" : "menuitemcheckbox"}
            aria-checked={it.checked}
            className={it.danger ? "danger" : undefined}
            onClick={() => {
              if (it.checked !== undefined) {
                it.on?.();
                return;
              }
              /* 先把焦点还给打开菜单的按钮，之后弹出的对话框关掉时能回到这里 */
              ref.current?.parentElement?.querySelector<HTMLButtonElement>("button[aria-haspopup]")?.focus();
              onClose();
              it.on?.();
            }}
          >
            {it.label}
            {it.kbd ? <kbd>{it.kbd}</kbd> : null}
            {it.checked ? <Check size={14} aria-hidden="true" /> : null}
          </button>
        </Fragment>
      ))}
    </div>
  );
}

function Dialog({
  title,
  desc,
  children,
  actions,
  onClose,
}: {
  title: string;
  desc?: string;
  children?: ReactNode;
  actions: ReactNode;
  onClose: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  /* 罩盖住整个窗口（含侧栏）：挂到窗口根上，窗口里其余部分设 inert，Tab 出不去、点不到 */
  useLayoutEffect(() => setHost(anchor.current?.closest<HTMLElement>(".ds-demo-app") ?? null), []);
  /* 只在打开时记一次焦点、关掉时还回去；Esc 读最新的 onClose */
  useEffect(() => {
    if (!host) return;
    /* 打开期间窗口里新长出来的部分（切宽度后出现的抽屉、提示条）也设 inert */
    const others = new Set<Element>();
    const seal = () => {
      for (const el of host.children) {
        if (el.contains(box.current) || el.hasAttribute("inert")) continue;
        el.setAttribute("inert", "");
        others.add(el);
      }
    };
    seal();
    const watch = new MutationObserver(seal);
    watch.observe(host, { childList: true });
    const prev = document.activeElement as HTMLElement | null;
    /* 打开它的按钮关掉时可能已经没了（菜单收起、批量条退场）：退回这一页本身 */
    const fallback = anchor.current?.closest<HTMLElement>("[tabindex='-1']") ?? null;
    const first = [...(box.current?.querySelectorAll<HTMLElement>("textarea, input:not([disabled]), button") ?? [])].find(
      (el) => !el.closest("[inert]"),
    );
    first?.focus();
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && fromWindow(e)) {
        e.stopPropagation();
        closeRef.current();
      }
    };
    document.addEventListener("keydown", esc, true);
    return () => {
      document.removeEventListener("keydown", esc, true);
      watch.disconnect();
      for (const el of others) el.removeAttribute("inert");
      /* 等这一轮渲染完再还焦点：关对话框的同时可能换掉了打开它的按钮 */
      requestAnimationFrame(() => {
        if (prev?.isConnected && !prev.closest("[inert]")) prev.focus();
        else fallback?.focus({ preventScroll: true });
      });
    };
  }, [host]);
  const scrim = (
    // biome-ignore lint/a11y/useKeyWithClickEvents: 点遮罩关闭，键盘用 Esc
    <div
      className="ds-n-scrim"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeRef.current();
      }}
    >
      <div ref={box} className="ds-n-dialog" role="dialog" aria-modal="true" aria-labelledby="ds-cx-dt">
        <div className="ds-n-dhead">
          <div>
            <h2 id="ds-cx-dt">{title}</h2>
            {desc ? <p>{desc}</p> : null}
          </div>
        </div>
        {children}
        <div className="ds-n-dacts">
          <span className="ds-n-grow" />
          {actions}
        </div>
      </div>
    </div>
  );
  return (
    <>
      <span ref={anchor} hidden />
      {host ? createPortal(scrim, host) : null}
    </>
  );
}

type Toast = { text: string; undo?: () => void; key: number };

/* ---------- 条目上的动作：左上选择框、右上「⋯」 ---------- */

function ItemActions({
  label,
  selected,
  onSelect,
  items,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
  items: MenuItem[];
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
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
        {open ? <PopMenu label={`${label} 的更多操作`} items={items} onClose={close} /> : null}
      </span>
    </>
  );
}

/* ---------- Context 页：集合页骨架 ---------- */

type Scope = "all" | Part;
type View = "grid" | "list";
type SourceFilter = "any" | "in" | "process";
interface Prefs {
  scope: Scope;
  view: View;
  q: string;
  src: SourceFilter;
  mine: boolean;
}
const PREFS: Prefs = { scope: "all", view: "grid", q: "", src: "any", mine: false };
type Modal =
  | { t: "file"; it: Item }
  | { t: "memory"; it: Item }
  | { t: "library" }
  | { t: "online" }
  | { t: "carry"; ids: string[] }
  | null;

function ContextPage({
  compact,
  openDrawer,
  onBack,
  onOpenArtifact,
  toast,
  items,
  setItems,
  focusOnMount,
  prefs,
  setPrefs,
}: {
  compact: boolean;
  openDrawer: () => void;
  onBack: () => void;
  onOpenArtifact: (it: Item) => void;
  toast: (t: Omit<Toast, "key">) => void;
  /* 条目放在窗口里：回项目再回来、或在项目页点「撤销」，改动都还在 */
  items: Item[];
  setItems: (f: (xs: Item[]) => Item[]) => void;
  /* 从项目页点进来时才把焦点放进这一页；首次打开、切宽度不抢焦点 */
  focusOnMount: boolean;
  /* 范围、视图、搜索、筛选也放在窗口里：回项目再回来还是原样 */
  prefs: Prefs;
  setPrefs: (f: (p: Prefs) => Prefs) => void;
}) {
  const { scope, view, q, src, mine } = prefs;
  const set =
    <K extends keyof Prefs>(k: K) =>
    (v: Prefs[K]) =>
      setPrefs((p) => ({ ...p, [k]: v }));
  const setScope = set("scope");
  const setView = set("view");
  const setQ = set("q");
  const setSrc = set("src");
  const setMine = set("mine");
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [menu, setMenu] = useState<"add" | "page" | "filter" | "more" | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const closeModal = useCallback(() => setModal(null), []);

  /* Esc：先清选择，再回项目。只认这一页里的按键；菜单、对话框、文字输入框自己先吃掉 Esc */
  const page = useRef<HTMLDivElement>(null);
  /* 最近一次点击或聚焦是否在这一页里：动作让焦点元素消失、焦点落回 body 时，靠它判断 Esc 算不算这一页 */
  const inside = useRef(focusOnMount);
  useEffect(() => {
    if (focusOnMount) page.current?.focus({ preventScroll: true });
    const mark = (e: Event) => {
      inside.current = !!page.current?.contains(e.target as Node);
    };
    document.addEventListener("pointerdown", mark, true);
    document.addEventListener("focusin", mark, true);
    return () => {
      document.removeEventListener("pointerdown", mark, true);
      document.removeEventListener("focusin", mark, true);
    };
  }, [focusOnMount]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || modal || menu) return;
      const t = e.target as HTMLElement | null;
      const mine = page.current?.contains(t) || (t === document.body && inside.current);
      if (!mine) return;
      if (t?.closest("textarea, input:not([type=checkbox]):not([type=radio])")) return;
      if (picked.length) {
        setPicked([]);
        return;
      }
      onBack();
    };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [modal, menu, picked.length, onBack]);

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const remove = (it: Item, verb: string) => {
    const at = items.findIndex((x) => x.id === it.id);
    setItems((xs) => xs.filter((x) => x.id !== it.id));
    setPicked((p) => p.filter((x) => x !== it.id));
    toast({
      text: `已${verb}「${it.name}」`,
      undo: () =>
        setItems((xs) => {
          if (xs.some((x) => x.id === it.id)) return xs;
          const next = [...xs];
          next.splice(Math.min(at, next.length), 0, it);
          return next;
        }),
    });
  };
  /* 加进文件后，清掉会把它藏起来的范围、筛选和搜索 */
  const showFiles = () => {
    setPrefs((p) => ({ ...p, scope: p.scope === "file" ? "file" : "all", mine: false, src: "any", q: "" }));
    setSearching(false);
  };
  const add = (it: Item, text: string) => {
    setItems((xs) => [...xs, it]);
    showFiles();
    toast({ text });
  };

  const filters = (src !== "any" ? 1 : 0) + (mine ? 1 : 0);
  const match = (it: Item) =>
    (!q || it.name.toLowerCase().includes(q.toLowerCase())) &&
    (!mine || it.review) &&
    (src === "any" || it.part !== "file" || (src === "process") === (it.source === "process"));
  const shown = items.filter(match).map((it) => (it.part === "memory" ? memoryDoc(it) : it));
  const arts = shown.filter((it) => it.part === "artifact");
  const files = shown.filter((it) => it.part === "file");
  const mems = shown.filter((it) => it.part === "memory");
  /* 选中的只算看得见的；批量动作不带记忆（记忆不能加到其他项目、不单独下载） */
  const visible = new Set(
    shown.filter((it) => scope === "all" || it.part === scope).map((it) => it.id),
  );
  useEffect(() => {
    setPicked((p) => (p.every((id) => visible.has(id)) ? p : p.filter((id) => visible.has(id))));
  });
  const bulkIds = picked.filter((id) => items.find((x) => x.id === id)?.part !== "memory");
  /* 最近的阶段在上：先看刚交出、等你的，再往回翻 */
  const have = [...new Set(items.filter((x) => x.part === "artifact").map((x) => x.stage ?? ""))];
  const stages = [...STAGES.filter((st) => have.includes(st)), ...have.filter((st) => !STAGES.includes(st))].reverse();
  const waiting = items.filter((x) => x.review).length;

  const open = (it: Item) => {
    if (it.part === "artifact") onOpenArtifact(it);
    else setModal({ t: it.part === "memory" ? "memory" : "file", it: items.find((x) => x.id === it.id) ?? it });
  };

  const actionsOf = (it: Item): MenuItem[] =>
    it.part === "artifact"
      ? [
          { label: "在项目里打开", on: () => onOpenArtifact(it) },
          { label: "复制链接", on: () => toast({ text: "链接已复制" }) },
          { label: "加到其他项目…", on: () => setModal({ t: "carry", ids: [it.id] }) },
          { label: "下载", on: () => toast({ text: `开始下载「${it.name}」` }) },
        ]
      : it.part === "file"
        ? [
            { label: "打开", on: () => open(it) },
            { label: "下载", on: () => toast({ text: `开始下载「${it.name}」` }) },
            { label: "加到其他项目…", on: () => setModal({ t: "carry", ids: [it.id] }) },
            /* 过程文件是 agent 交的产物、有版本，不能移除；只有放进来的能移除 */
            ...(it.source === "process"
              ? []
              : [{ label: "从项目移除", danger: true, on: () => remove(it, "从项目移除") }]),
          ]
        : [
            { label: "编辑", on: () => open(it) },
            { label: "查看历史", on: () => toast({ text: "记忆的每次修改都留着，可以撤回到任意一版" }) },
            { label: "删除", danger: true, on: () => remove(it, "删除") },
          ];

  const card = (it: Item) => (
    <div key={it.id} className={picked.includes(it.id) ? "ds-pm-card is-picked" : "ds-pm-card"}>
      <FileCard a={it} onOpen={() => open(it)} />
      <ItemActions
        label={it.name}
        selected={picked.includes(it.id)}
        onSelect={() => toggle(it.id)}
        items={actionsOf(it)}
      />
    </div>
  );
  const row = (it: Item) => (
    <div key={it.id} className={picked.includes(it.id) ? "ds-pm-row is-picked" : "ds-pm-row"} role="row">
      <span className="ds-pm-c-name" role="cell">
        <span className="ds-pm-kind">
          <KindIcon kind={it.kind} />
        </span>
        <button type="button" className="ds-pm-row-t ds-cx-rowopen" onClick={() => open(it)}>
          <b>{it.name}</b>
          <small>
            {whereOf(it)} · {it.meta}
          </small>
        </button>
      </span>
      <span className="ds-pm-c-where" role="cell">
        {whereOf(it)}
      </span>
      <span className="ds-pm-c-when" role="cell">
        {it.when}
      </span>
      <span className="ds-pm-c-state" role="cell">
        {it.state ? <span className={`ds-n-state ${it.state.tone}`}>{it.state.text}</span> : null}
      </span>
      <span className="ds-pm-c-act" role="cell">
        <ItemActions
          label={it.name}
          selected={picked.includes(it.id)}
          onSelect={() => toggle(it.id)}
          items={actionsOf(it)}
        />
      </span>
    </div>
  );
  const body = (list: Item[], label: string) =>
    view === "grid" ? (
      <div className="ds-pm-grid">{list.map(card)}</div>
    ) : (
      <div className="ds-pm-list" role="table" aria-label={label}>
        <div className="ds-pm-row is-head" role="row">
          <span className="ds-pm-c-name" role="columnheader">
            名称
          </span>
          <span className="ds-pm-c-where" role="columnheader">
            在哪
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
        {list.map(row)}
      </div>
    );

  const sections: ReactNode[] = [];
  if (scope === "all" || scope === "artifact") {
    for (const s of stages) {
      const list = arts.filter((a) => a.stage === s);
      if (!list.length) continue;
      const wait = list.filter((a) => a.review).length;
      sections.push(
        <section key={`st-${s}`} className="ds-pm-sec">
          <div className="ds-pm-sechead">
            <h2>{s}</h2>
            <span>
              产物 · {list.length} 份
              {wait ? ` · ${wait} 份等你评审` : list.every((a) => a.state?.tone === "ok") ? " · 已批准" : ""}
            </span>
          </div>
          {body(list, `${s}阶段的产物`)}
        </section>,
      );
    }
  }
  if ((scope === "all" || scope === "file") && files.length) {
    sections.push(
      <section key="files" className="ds-pm-sec">
        <div className="ds-pm-sechead">
          <h2>文件</h2>
          <span>{files.length} 份 · 放进来的和 Rondo 的过程文件，不评审</span>
        </div>
        {body(files, "文件")}
      </section>,
    );
  }
  if ((scope === "all" || scope === "memory") && mems.length) {
    sections.push(
      <section key="mem" className="ds-pm-sec">
        <div className="ds-pm-sechead">
          <h2>记忆</h2>
          <span>Rondo 记下的项目约定，你可以改</span>
        </div>
        {body(mems, "记忆")}
      </section>,
    );
  }

  return (
    /* 页面本身可聚焦（tabIndex -1）：点空白处焦点落在这里，Esc 仍算这一页 */
    <div ref={page} tabIndex={-1} className="ds-pm-page ds-cx-page" data-pattern="collection">
      <div className="ds-pm-col" inert={modal ? true : undefined}>
        <PageHead
          menu={<MenuBtn show={compact} onClick={openDrawer} />}
          crumbs={[{ label: PROJECT.ws }, { label: PROJECT.name, onClick: onBack }]}
          title="Context"
          desc={`Rondo 每一轮都会读你放进来的文件和记忆；产物只读上游已批准的那一版。${waiting ? `${waiting} 份等你评审。` : ""}`}
          actions={
            <>
            <span className="ds-pm-more">
              <button
                type="button"
                className="btn primary ds-pm-primary"
                aria-haspopup="menu"
                aria-expanded={menu === "add"}
                onClick={() => setMenu(menu === "add" ? null : "add")}
              >
                <Upload size={16} aria-hidden="true" />
                <span className="ds-pm-primary-t">添加文件</span>
              </button>
              {menu === "add" ? (
                <PopMenu
                  label="添加文件"
                  onClose={closeMenu}
                  items={[
                    {
                      label: "上传文件",
                      on: () =>
                        add(
                          {
                            id: `u${Date.now()}`,
                            part: "file",
                            source: "upload",
                            name: "场地实拍",
                            meta: "你 上传 · 刚刚",
                            when: "刚刚",
                            origin: "你 上传",
                            kind: "image",
                            art: "c",
                          },
                          "已上传「场地实拍」，Rondo 下一轮会读到",
                        ),
                    },
                    { label: "从在线文档导入…", on: () => setModal({ t: "online" }) },
                    { label: "从我的资料添加…", on: () => setModal({ t: "library" }) },
                  ]}
                />
              ) : null}
            </span>
            <span className="ds-pm-more">
              <button
                type="button"
                className="iconbtn"
                aria-label="更多"
                aria-haspopup="menu"
                aria-expanded={menu === "page"}
                onClick={() => setMenu(menu === "page" ? null : "page")}
              >
                <Ellipsis aria-hidden="true" />
              </button>
              {menu === "page" ? (
                <PopMenu
                  label="更多"
                  onClose={closeMenu}
                  items={[
                    { label: "复制 Context 链接", on: () => toast({ text: "Context 链接已复制" }) },
                    { label: "项目设置", on: () => toast({ text: "去项目设置（稿里不展开）" }) },
                  ]}
                />
              ) : null}
            </span>
            </>
          }
        />

        {picked.length ? (
          <div className="ds-pm-tools is-bulk">
            <b>已选 {picked.length} 份</b>
            {q ? (
              <button type="button" className="btn ghost" onClick={() => setQ("")} title="清空搜索">
                搜索「{q}」 ×
              </button>
            ) : null}
            <button
              type="button"
              className="btn ghost"
              aria-disabled={!bulkIds.length || undefined}
              title={bulkIds.length < picked.length ? "记忆不能加到其他项目，只带走选中的产物和文件" : undefined}
              onClick={() => bulkIds.length && setModal({ t: "carry", ids: bulkIds })}
            >
              加到其他项目…
            </button>
            <button
              type="button"
              className="btn ghost"
              aria-disabled={!bulkIds.length || undefined}
              title={bulkIds.length < picked.length ? "记忆不单独下载，只下载选中的产物和文件" : undefined}
              onClick={() => {
                if (!bulkIds.length) return;
                toast({ text: `开始下载 ${bulkIds.length} 份` });
                setPicked([]);
              }}
            >
              下载
            </button>
            <span className="ds-pm-grow" />
            <button type="button" className="btn ghost" onClick={() => setPicked([])}>
              取消
            </button>
          </div>
        ) : searching ? (
          <div className="ds-pm-tools is-search">
            <label className="ds-pm-search is-wide">
              <Search aria-hidden="true" />
              <input
                // biome-ignore lint/a11y/noAutofocus: 点了搜索就是要输入
                autoFocus
                className="field"
                placeholder="搜索这个项目的 Context"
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
          <div className="ds-pm-tools">
            <Segmented
              label="范围"
              value={scope}
              options={[
                { value: "all", label: "全部" },
                { value: "artifact", label: "产物" },
                { value: "file", label: "文件" },
                { value: "memory", label: "记忆" },
              ]}
              onChange={setScope}
            />
            <span className="ds-pm-grow" />
            <label className="ds-pm-search ds-pm-only-wide">
              <Search aria-hidden="true" />
              <input
                className="field"
                placeholder="搜索这个项目的 Context"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && setQ("")}
              />
            </label>
            {q ? (
              /* 窄下来时搜索框收成按钮，正在搜的词留在这里，别让结果被悄悄筛着 */
              <button type="button" className="btn ghost ds-pm-below-wide" onClick={() => setQ("")} title="清空搜索">
                搜索「{q}」 ×
              </button>
            ) : null}
            <button
              type="button"
              className="iconbtn ds-pm-below-wide"
              aria-label={q ? `搜索：${q}` : "搜索"}
              onClick={() => setSearching(true)}
            >
              <Search aria-hidden="true" />
            </button>
            <span className="ds-pm-more ds-pm-above-phone">
              <button
                type="button"
                className="btn ghost"
                aria-haspopup="menu"
                aria-expanded={menu === "filter"}
                onClick={() => setMenu(menu === "filter" ? null : "filter")}
              >
                <SlidersHorizontal aria-hidden="true" />
                <span className="ds-pm-above-narrow">筛选</span>
                {filters ? <span className="badge">{filters}</span> : null}
              </button>
              {menu === "filter" ? (
                <PopMenu
                  label="筛选"
                  onClose={closeMenu}
                  items={[
                    { label: "只看等我评审", checked: mine, on: () => setMine(!mine) },
                    { label: "全部", group: "文件来源", checked: src === "any", on: () => setSrc("any") },
                    { label: "放进来的", checked: src === "in", on: () => setSrc("in") },
                    { label: "过程文件", checked: src === "process", on: () => setSrc("process") },
                  ]}
                />
              ) : null}
            </span>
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
            <span className="ds-pm-more ds-pm-only-phone">
              <button
                type="button"
                className="iconbtn"
                aria-label="筛选与视图"
                aria-haspopup="menu"
                aria-expanded={menu === "more"}
                onClick={() => setMenu(menu === "more" ? null : "more")}
              >
                <Ellipsis aria-hidden="true" />
              </button>
              {menu === "more" ? (
                <PopMenu
                  label="筛选与视图"
                  onClose={closeMenu}
                  items={[
                    { label: mine ? "看全部" : "只看等我评审", on: () => setMine(!mine) },
                    { label: src === "process" ? "文件：全部来源" : "文件：只看过程文件", on: () => setSrc(src === "process" ? "any" : "process") },
                    { label: src === "in" ? "文件：全部来源" : "文件：只看放进来的", on: () => setSrc(src === "in" ? "any" : "in") },
                    { label: view === "grid" ? "改成列表" : "改成网格", on: () => setView(view === "grid" ? "list" : "grid") },
                  ]}
                />
              ) : null}
            </span>
          </div>
        )}

        {sections.length ? (
          sections
        ) : (
          <div className="ds-pm-empty">
            <b>{q ? `没有叫「${q}」的东西` : filters ? "没有符合筛选的东西" : "这里还是空的"}</b>
            <span>{q ? "换个词试试，或者清空搜索和筛选看全部。" : "换个范围，或者清空筛选。"}</span>
            <button
              type="button"
              className="btn sm"
              onClick={() => {
                setPrefs((p) => ({ ...p, ...PREFS, view: p.view }));
                setSearching(false);
              }}
            >
              看全部
            </button>
          </div>
        )}
      </div>

      {modal?.t === "file" ? <FileDialog it={modal.it} onClose={closeModal} toast={toast} /> : null}
      {modal?.t === "memory" ? (
        <MemoryDialog
          it={modal.it}
          onClose={closeModal}
          onSave={(body) => {
            setItems((xs) => xs.map((x) => (x.id === modal.it.id ? { ...x, body, meta: "你 改过 · 刚刚", when: "刚刚" } : x)));
            closeModal();
            toast({ text: "已保存，Rondo 下一轮会读到" });
          }}
        />
      ) : null}
      {modal?.t === "library" ? (
        <LibraryDialog
          have={items.map((x) => x.id)}
          onClose={closeModal}
          onAdd={(ids) => {
            const adds = LIBRARY.filter((l) => ids.includes(l.id)).map<Item>((l) => ({
              id: l.id,
              part: "file",
              source: "library",
              name: l.name,
              meta: "来自 我的资料 · 你 添加",
              when: "刚刚",
              origin: "来自 我的资料 · 你 添加 · 引用当前版本",
              kind: l.kind,
              art: l.art,
            }));
            setItems((xs) => [...xs, ...adds]);
            showFiles();
            closeModal();
            toast({ text: `已加到项目：${adds.map((a) => a.name).join("、")}` });
          }}
        />
      ) : null}
      {modal?.t === "online" ? (
        <DoczDialog
          onClose={closeModal}
          onImport={() => {
            closeModal();
            add(
              {
                id: `d${Date.now()}`,
                part: "file",
                source: "online",
                name: "活动流程表",
                meta: "从在线文档导入 · 你",
                when: "刚刚",
                origin: "从在线文档导入 · 你",
                kind: "doc",
                doc: { title: "活动流程表", lines: ["14:00 签到；14:15 导读；15:30 自由交流。"] },
              },
              "已导入「活动流程表」",
            );
          }}
        />
      ) : null}
      {modal?.t === "carry" ? (
        <CarryDialog
          names={items.filter((x) => modal.ids.includes(x.id)).map((x) => x.name)}
          onClose={closeModal}
          onDone={(p) => {
            closeModal();
            setPicked([]);
            toast({ text: `已加到「${p}」，按当前版本引用` });
          }}
        />
      ) : null}
    </div>
  );
}

function FileDialog({ it, onClose, toast }: { it: Item; onClose: () => void; toast: (t: Omit<Toast, "key">) => void }) {
  const process = it.source === "process";
  return (
    <Dialog
      title={it.name}
      desc={it.origin}
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn" onClick={onClose}>
            关闭
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              onClose();
              toast({ text: `开始下载「${it.name}」` });
            }}
          >
            下载
          </button>
        </>
      }
    >
      <div className="ds-cx-preview">
        <div className="ds-cx-still" inert>
          <FileCard a={it} onOpen={() => {}} />
        </div>
        <p>
          {process
            ? "过程文件是 Rondo 交的，有版本；不评审、不被下游依赖，也不能从项目移除。"
            : it.source === "library"
              ? "这是引用：原件还在你的资料里，原件出了新版本，这里会提示，不会自动换。"
              : "放进来的文件不评审；Rondo 每一轮都会读到它。"}
        </p>
      </div>
    </Dialog>
  );
}

function MemoryDialog({ it, onClose, onSave }: { it: Item; onClose: () => void; onSave: (body: string) => void }) {
  const [body, setBody] = useState(it.body ?? "");
  const dirty = body !== (it.body ?? "");
  return (
    <Dialog
      title={it.name}
      desc={`${it.meta}。改了保存后，Rondo 下一轮开始时读到。`}
      /* 改了没存时，Esc 和点遮罩不关（丢掉的改动撤不回）；要放弃就点「取消」 */
      onClose={dirty ? () => {} : onClose}
      actions={
        <>
          <button type="button" className="btn" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="btn primary"
            aria-disabled={!dirty || undefined}
            onClick={() => dirty && onSave(body)}
          >
            保存
          </button>
        </>
      }
    >
      <div className="ds-n-fld">
        <label htmlFor="ds-cx-mem" className="sr-only">
          记忆内容
        </label>
        <textarea id="ds-cx-mem" className="field ds-cx-mem" value={body} onChange={(e) => setBody(e.target.value)} />
        <p className="field-note">每次保存都留一版，改错了可以在「查看历史」里撤回。</p>
      </div>
    </Dialog>
  );
}

function LibraryDialog({
  have,
  onClose,
  onAdd,
}: {
  have: string[];
  onClose: () => void;
  onAdd: (ids: string[]) => void;
}) {
  const [sel, setSel] = useState<string[]>([]);
  return (
    <Dialog
      title="从我的资料添加"
      desc="加进来的是引用，原件留在你的资料里，字节不搬。"
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="btn primary"
            aria-disabled={!sel.length || undefined}
            onClick={() => sel.length && onAdd(sel)}
          >
            {sel.length ? `添加 ${sel.length} 份` : "添加"}
          </button>
        </>
      }
    >
      <div className="ds-cx-picks">
        {LIBRARY.map((l) => {
          const inside = have.includes(l.id);
          return (
            <label key={l.id} className={inside ? "ds-cx-pickrow is-off" : "ds-cx-pickrow"}>
              <input
                type="checkbox"
                className="checkbox"
                disabled={inside}
                checked={inside || sel.includes(l.id)}
                onChange={() => setSel((s) => (s.includes(l.id) ? s.filter((x) => x !== l.id) : [...s, l.id]))}
              />
              <span className="ds-pm-kind">
                <KindIcon kind={l.kind} />
              </span>
              <span className="ds-cx-pickt">
                <b>{l.name}</b>
                <small>{inside ? "已在这个项目里" : l.meta}</small>
              </span>
            </label>
          );
        })}
      </div>
    </Dialog>
  );
}

function DoczDialog({ onClose, onImport }: { onClose: () => void; onImport: () => void }) {
  const [url, setUrl] = useState("");
  const ok = url.trim().length > 0;
  return (
    <Dialog
      title="从在线文档导入"
      desc="导入的是当前内容的一份快照；原文档再改，这里会提示有新版本。"
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn" onClick={onClose}>
            取消
          </button>
          <button type="button" className="btn primary" aria-disabled={!ok || undefined} onClick={() => ok && onImport()}>
            导入
          </button>
        </>
      }
    >
      <div className="ds-n-fld">
        <label htmlFor="ds-cx-doclink">文档链接</label>
        <input
          id="ds-cx-doclink"
          className="field"
          placeholder="粘贴在线文档链接"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && ok && onImport()}
        />
      </div>
    </Dialog>
  );
}

function CarryDialog({ names, onClose, onDone }: { names: string[]; onClose: () => void; onDone: (p: string) => void }) {
  const [p, setP] = useState<string>(OTHER_PROJECTS[0] ?? "");
  return (
    <Dialog
      title={names.length === 1 ? `把「${names[0]}」加到其他项目` : `把 ${names.length} 份加到其他项目`}
      desc="按当前版本引用，记下来源；这边出了新版本，那边只提示，不会自动换。"
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn" onClick={onClose}>
            取消
          </button>
          <button type="button" className="btn primary" onClick={() => onDone(p)}>
            加到项目
          </button>
        </>
      }
    >
      <div className="ds-n-radios">
        {OTHER_PROJECTS.map((o) => (
          <label key={o} className="choice">
            <input type="radio" className="radio" name="ds-cx-carry" checked={p === o} onChange={() => setP(o)} />
            {o}
          </label>
        ))}
      </div>
    </Dialog>
  );
}

/* ---------- 窗口：项目页 ⇄ Context ---------- */

function ContextWindow({ width }: { width: Width }) {
  const [where, setWhere] = useState<"project" | "context">("context");
  const [items, setItems] = useState<Item[]>(SEED);
  const [entered, setEntered] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(PREFS);
  /* 提示条排成一叠，各自计时：连着移除两份，两条「撤销」都还在 */
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);
  const compact = width <= 860;
  useEffect(() => {
    if (!compact) setDrawer(false);
  }, [compact]);
  const drop = useCallback((key: number) => setToasts((ts) => ts.filter((t) => t.key !== key)), []);
  const say = useCallback(
    (t: Omit<Toast, "key">) => {
      seq.current += 1;
      const key = seq.current;
      setToasts((ts) => [...ts.slice(-2), { ...t, key }]);
      setTimeout(() => drop(key), t.undo ? 4000 : 2000);
    },
    [drop],
  );
  const back = useCallback(() => setWhere("project"), []);
  return (
    <Shell
      width={width}
      pattern="workbench"
      setPattern={(p) => {
        if (p === "workbench") setWhere("project");
        else say({ text: `这份稿只演示项目页和 Context；「${p === "collection" ? "产物" : "设置"}」页见页面模式稿` });
      }}
      drawer={drawer}
      setDrawer={setDrawer}
    >
      {where === "context" ? (
        <ContextPage
          compact={compact}
          openDrawer={() => setDrawer(true)}
          onBack={back}
          onOpenArtifact={(it) => {
            setWhere("project");
            say({ text: `在项目里打开「${it.name}」` });
          }}
          toast={say}
          items={items}
          setItems={setItems}
          focusOnMount={entered}
          prefs={prefs}
          setPrefs={setPrefs}
        />
      ) : (
        <WorkbenchPage compact={compact} openDrawer={() => setDrawer(true)} onContext={() => {
            setEntered(true);
            setWhere("context");
          }}
        />
      )}
      {toasts.length ? (
        <div className="ds-cx-toasts">
          {toasts.map((t) => (
            <div key={t.key} className="ds-n-toast" role="status">
              {t.text}
              {t.undo ? (
                <button
                  type="button"
                  className="ds-cx-undo"
                  onClick={() => {
                    t.undo?.();
                    drop(t.key);
                  }}
                >
                  撤销
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </Shell>
  );
}

/* ---------- 页面 ---------- */

const JOBS: [string, string][] = [
  ["交出了什么、哪些等我", "产物按阶段分节，最近的阶段在上；等你评审的用琥珀签，页头说明里写着几份。"],
  ["找东西", "范围分段（全部 / 产物 / 文件 / 记忆）、搜索、筛选（只看等我评审、文件来源）、网格和列表。"],
  ["放东西给 Rondo", "全页唯一的墨色按钮「添加文件」：上传、从在线文档导入、从我的资料添加。"],
  ["看见并纠正 Rondo 记住了什么", "记忆就是几份文档，点开直接改，保存后下一轮生效，每次保存都留一版。"],
];

const DECISIONS: [string, string][] = [
  ["骨架", "集合页：页头（面包屑 工坊 › 项目 › Context）→ 工具栏 → 分节。内容列最宽 1080。"],
  ["露在外面", "添加文件（墨色，唯一）和页头「⋯」（复制 Context 链接、项目设置）；工具栏是范围、搜索、筛选、视图。"],
  ["收起来", "条目上的动作悬停或聚焦才出：左上选择框、右上「⋯」；触屏「⋯」一直在。"],
  ["每类「⋯」不同", "产物：在项目里打开、复制链接、加到其他项目、下载（产物有版本、不删）。文件：打开、下载、加到其他项目，放进来的还能从项目移除（过程文件有版本，不移除）。记忆：编辑、查看历史、删除。"],
  ["能撤的不确认", "移除文件、删除记忆都不弹确认，提示条给「撤销」4 秒。"],
  ["点开去哪", "产物回项目页里看（产物的住处是项目页的查看器）；文件就地预览；记忆就地编辑。"],
  ["回项目", "面包屑的项目段、手机上的「‹ 项目名」、Esc 三条路都回项目页。"],
];

export function ContextDemoPage() {
  const [width, setWidth] = useState<Width>(() =>
    typeof window !== "undefined" && window.innerWidth < 700 ? 390 : 1440,
  );
  const paused = usePaused();
  const t = tierOf(width);
  return (
    <article className={`ds-article ds-wide ds-demo ds-pm ds-cx${paused ? " is-still" : ""}`}>
      <Crumbs
        items={[
          { label: "Band Design", to: "/" },
          { label: "页面模式", to: "/patterns" },
        ]}
        current="项目 Context"
      />
      <h1 className="ds-pagehead">
        项目 Context<span className="ds-demo-draft">待拍板</span>
      </h1>
      <p className="ds-lede">
        一个项目的产物、文件、记忆住在一页里，东西只住一处。这一页只用「页面模式」那一层拼：集合页骨架、四档宽度、动作放哪都照它；卡片是整体演示里那一套。数据是虚构的。
      </p>

      <div className="ds-demo-bar ds-pm-bar">
        <Segmented
          label="窗口宽度"
          value={`${width}` as `${Width}`}
          options={WIDTHS}
          onChange={(v) => setWidth(Number(v) as Width)}
        />
        <span className="ds-demo-grow" />
        <span className="ds-pm-readout">
          主区 {t.main}px · <b>{t.tier}</b>档 · 边距 {t.pad}
        </span>
      </div>
      <Stage width={width}>
        <ContextWindow width={width} />
      </Stage>
      <p className="ds-pm-hint">
        试试：点「添加文件」；悬停卡片看选择框与「⋯」，勾两张看批量条；点记忆改一句再保存；从「⋯」移除一个文件再撤销；切到列表；点面包屑里的项目或按 Esc 回项目页，再点项目页头右侧的「Context」回来。切到 1024 / 720 / 390 看搜索、筛选、视图怎么收。
      </p>

      <div className="ds-pm-two">
        <section>
          <h2 className="ds-pm-h2">用户来这一页做四件事</h2>
          <table className="ds-pm-table">
            <tbody>
              {JOBS.map(([a, b]) => (
                <tr key={a}>
                  <td>
                    <b>{a}</b>
                  </td>
                  <td>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section>
          <h2 className="ds-pm-h2">怎么落到页面模式上</h2>
          <table className="ds-pm-table">
            <tbody>
              {DECISIONS.map(([a, b]) => (
                <tr key={a}>
                  <td>
                    <b>{a}</b>
                  </td>
                  <td>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </article>
  );
}
