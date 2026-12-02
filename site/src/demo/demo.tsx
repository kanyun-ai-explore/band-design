/**
 * 整体演示（/demo）：把 Band Design 顶层设计的六块放进一个 Band 窗口里走一遍——
 * 产物页（应用页头、分段滑块、纸与文件夹、位置过渡）→ 项目页（三区页头、提醒带、文档视图、提意见）→ 分享对话框（选项块、按需展开）。
 *
 * 这一页是草案：新 token 与新件还没发到 npm，样式在 `next.css` 里先画（类名 `ds-n-` 前缀）；
 * 输入、单选、开关、勾选、按钮、徽标直接用 Band Design 已有的类，头像与工坊 icon 用 band-design 的真组件。
 * 演示数据全部虚构。
 */
import { Crumbs } from "../crumbs";
import { Avatar, WorkshopIcon } from "band-design";
import {
  Bell,
  ChevronDown,
  Ellipsis,
  Files,
  House,
  MessageSquarePlus,
  Search,
  Settings,
  Shapes,
  Upload,
} from "lucide-react";
import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePaused, useReduced } from "../embeds/motion";
import { href } from "../routes";
import "./next.css";

/* ---------- 演示数据（虚构） ---------- */

type Kind = "doc" | "image" | "sheet";
export interface Doc {
  title: string;
  lines: string[];
  bullets?: string[];
  table?: [string, string][];
}
export interface Art {
  id: string;
  name: string;
  meta: string;
  kind: Kind;
  art?: "a" | "b" | "c";
  state?: { tone: "warn" | "ok"; text: string };
  folder?: string;
  review?: boolean;
  star?: boolean;
  doc?: Doc;
}
export interface Folder {
  id: string;
  name: string;
  meta: string;
  ws: string;
  icon: string;
}

export const WORKSHOPS = [
  { name: "海报工坊", icon: "genre:jazz", n: 4 },
  { name: "短片工坊", icon: "genre:electronic", n: 3 },
  { name: "报告工坊", icon: "genre:classical", n: 2 },
];

export const FOLDERS: Folder[] = [
  {
    id: "p1",
    name: "春季读书会海报",
    meta: "文案 · 待评审",
    ws: "海报工坊",
    icon: "genre:jazz",
  },
  {
    id: "p2",
    name: "新品发布短片",
    meta: "分镜 · 进行中",
    ws: "短片工坊",
    icon: "genre:electronic",
  },
  {
    id: "p3",
    name: "季度复盘报告",
    meta: "已定稿",
    ws: "报告工坊",
    icon: "genre:classical",
  },
];

export const COPY_DOC: Doc = {
  title: "海报文案",
  lines: ["春天适合慢慢读一本书。四月每周六下午，在三楼阅览室。"],
  bullets: ["主标题：一起把春天读完", "副标题：四月 · 每周六 14:00", "行动：扫码报名，名额 40"],
  table: [
    ["主标题", "8 字"],
    ["副标题", "12 字"],
  ],
};

export const ARTS: Art[] = [
  {
    id: "a1",
    name: "海报文案",
    meta: "Rondo · 11-22 21:40",
    kind: "doc",
    folder: "p1",
    review: true,
    state: { tone: "warn", text: "待评审" },
    doc: COPY_DOC,
  },
  {
    id: "a2",
    name: "主视觉 · 第二稿",
    meta: "Rondo · 11-22 18:05",
    kind: "image",
    art: "a",
    folder: "p1",
    star: true,
  },
  {
    id: "a3",
    name: "素材清单",
    meta: "林夏 · 11-21",
    kind: "sheet",
    folder: "p1",
  },
  {
    id: "a4",
    name: "活动简介",
    meta: "周屿 · 11-20",
    kind: "doc",
    folder: "p1",
    state: { tone: "ok", text: "已批准" },
    doc: {
      title: "活动简介",
      lines: ["读书会面向全体同事，每期一本书，一起读、一起聊。"],
      bullets: ["时间：四月每周六", "地点：三楼阅览室"],
    },
  },
  {
    id: "b1",
    name: "分镜脚本",
    meta: "Rondo · 11-22 16:30",
    kind: "doc",
    folder: "p2",
    review: true,
    state: { tone: "warn", text: "待评审" },
    doc: {
      title: "分镜脚本",
      lines: ["时长 30 秒，六个镜头，开头三秒给产品特写。"],
      table: [
        ["镜头 1", "3s"],
        ["镜头 2", "5s"],
        ["镜头 3", "6s"],
      ],
    },
  },
  {
    id: "b2",
    name: "关键帧",
    meta: "Rondo · 11-22 15:10",
    kind: "image",
    art: "b",
    folder: "p2",
  },
  {
    id: "b3",
    name: "旁白",
    meta: "Rondo · 11-21",
    kind: "doc",
    folder: "p2",
    doc: { title: "旁白", lines: ["每天多出来的十分钟，你会用来做什么？"] },
  },
  {
    id: "c1",
    name: "复盘报告",
    meta: "许然 · 11-18",
    kind: "doc",
    folder: "p3",
    star: true,
    state: { tone: "ok", text: "已批准" },
    doc: {
      title: "第三季度复盘",
      lines: ["本季度上线四个工坊，平均每份产物评审两轮。"],
      bullets: ["做得好：评审更快", "要改进：素材准备"],
      table: [
        ["工坊数", "4"],
        ["产物数", "37"],
      ],
    },
  },
  {
    id: "c2",
    name: "数据附录",
    meta: "许然 · 11-17",
    kind: "sheet",
    folder: "p3",
  },
  {
    id: "m1",
    name: "访谈记录",
    meta: "我 · 11-19",
    kind: "doc",
    doc: {
      title: "访谈记录",
      lines: ["受访者希望评审意见能直接落在画面上，不用另写一份文档说明位置。"],
      bullets: ["痛点：来回传文件", "期望：一处看全"],
    },
  },
  { id: "m2", name: "品牌色参考", meta: "我 · 11-16", kind: "image", art: "c", star: true },
  { id: "m3", name: "预算表", meta: "我 · 11-12", kind: "sheet" },
];

type Scope = "all" | "review" | "star";
type Scene = "artifacts" | "project";

/* ---------- 位置过渡（草案：将来是 plugin-react 的共用工具） ---------- */

/**
 * 记下带 `data-flip` 的元素位置，下一次渲染后从旧位置播到新位置；新出现的元素若带 `data-from`，从那个元素的旧位置展开。
 * 只动 transform 与 opacity；减少动态效果或暂停动效时不播。依次出现的间隔是 --sixtyfourth（31.25ms）。
 */
/** 从节拍 token 读时长（ms）与缓动，JS 动画与 CSS 跟着同一份 token 走 */
function beatVar(el: Element | null, name: string): string {
  return el ? getComputedStyle(el).getPropertyValue(name).trim() : "";
}
function beatMs(el: Element | null, name: string, fallback: number): number {
  const v = beatVar(el, name);
  const n = Number.parseFloat(v);
  if (!Number.isFinite(n)) return fallback;
  return v.endsWith("ms") ? n : v.endsWith("s") ? n * 1000 : fallback;
}

function useFlip(root: RefObject<HTMLElement | null>, still: boolean) {
  const prev = useRef<Map<string, DOMRect> | null>(null);
  const capture = useCallback(() => {
    const el = root.current;
    if (!el || still) return;
    const m = new Map<string, DOMRect>();
    for (const n of el.querySelectorAll<HTMLElement>("[data-flip]")) {
      const k = n.dataset.flip;
      if (k) m.set(k, n.getBoundingClientRect());
    }
    prev.current = m;
    // 这次更新要是没引起重渲染，下一帧丢掉快照，免得之后不相干的渲染拿旧位置播
    requestAnimationFrame(() => {
      if (prev.current === m) prev.current = null;
    });
  }, [root, still]);
  useLayoutEffect(() => {
    const before = prev.current;
    const el = root.current;
    if (!before || !el) return;
    prev.current = null;
    const beat = beatMs(el, "--beat", 500);
    const step = beatMs(el, "--sixtyfourth", 31.25);
    const spring = beatVar(el, "--ease-spring") || "cubic-bezier(.3,1.3,.5,1)";
    let i = 0;
    for (const n of el.querySelectorAll<HTMLElement>("[data-flip]")) {
      const k = n.dataset.flip ?? "";
      const from = before.get(k) ?? (n.dataset.from ? before.get(n.dataset.from) : undefined);
      const now = n.getBoundingClientRect();
      if (now.width === 0) continue;
      const delay = Math.min(i++, 12) * step;
      if (!from) {
        n.animate(
          [
            { opacity: 0, transform: "scale(.92)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: beat, delay, easing: spring, fill: "backwards" },
        );
        continue;
      }
      const dx = from.left - now.left;
      const dy = from.top - now.top;
      const sx = from.width / now.width;
      const sy = from.height / now.height;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01) continue;
      const entering = !before.has(k);
      n.animate(
        [
          {
            transformOrigin: "0 0",
            transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
            opacity: entering ? 0.2 : 1,
          },
          { transformOrigin: "0 0", transform: "none", opacity: 1 },
        ],
        { duration: beat, delay, easing: spring, fill: "backwards" },
      );
    }
  });
  return capture;
}

/* ---------- 分段控件（草案：SegmentedControl） ---------- */

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  anno,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
  anno?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  const measure = useCallback(() => {
    const b = box.current?.querySelector<HTMLElement>('button[aria-pressed="true"]');
    if (b) setPill({ x: b.offsetLeft, w: b.offsetWidth });
  }, []);
  useLayoutEffect(measure, [value, measure]);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);
  return (
    <div ref={box} className="ds-n-seg" role="group" aria-label={label} data-anno={anno}>
      {pill ? (
        <span
          className="ds-n-seg-pill"
          aria-hidden="true"
          style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
        />
      ) : null}
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- 纸与文件夹 ---------- */

/** 文件卡上的第一页：标题用真字，正文缩小排（Quiet 的 thumb_page 做法）。 */
function PageBody({ doc }: { doc: Doc }) {
  return (
    <div className="ds-n-page-b">
      {doc.lines.map((l) => (
        <p key={l}>{l}</p>
      ))}
      {doc.bullets ? (
        <ul>
          {doc.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      ) : null}
      {doc.table ? (
        <table>
          <tbody>
            {doc.table.map(([x, y]) => (
              <tr key={x}>
                <td>{x}</td>
                <td>{y}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </div>
  );
}

function SheetGrid() {
  return (
    <div className="ds-n-sheetgrid" aria-hidden="true">
      {Array.from({ length: 30 }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 纯装饰格子，顺序不变
        <i key={i} />
      ))}
    </div>
  );
}

export function FileCard({ a, from, onOpen }: { a: Art; from?: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      className="ds-n-item"
      data-flip={a.id}
      data-from={from}
      onClick={onOpen}
      aria-label={`${a.name}，${a.meta}${a.state ? `，${a.state.text}` : ""}`}
    >
      <div className="ds-n-file">
        <div className="ds-n-file-shadow" />
        <div className="ds-n-sheet">
          {a.kind === "image" ? (
            <>
              <div className={`ds-n-art ${a.art ?? "a"}`} />
              <div className="ds-n-art-cap">
                <b>{a.name}</b>
                <small>{a.meta}</small>
              </div>
            </>
          ) : (
            <div className="ds-n-page">
              <b className="ds-n-page-t">{a.name}</b>
              {a.doc ? <PageBody doc={a.doc} /> : <SheetGrid />}
              <span className="ds-n-page-meta">{a.meta}</span>
            </div>
          )}
          {a.state ? <span className={`ds-n-state ${a.state.tone}`}>{a.state.text}</span> : null}
        </div>
        <div className="ds-n-ring" />
      </div>
    </button>
  );
}

/*
 * 文件夹几何（卡 168 × 214.5，按 Quiet 的比例换算）：标签页高 12.9、宽 0.40w，肩部一段 S 形弧；
 * 前片上沿左高右低（0.49h / 0.54h），在 0.44w 处错一级；圆角 14。
 */
const FW = 168;
const FH = 214.5;
const FT = 12.9;
const FR = 14;
const BACK_D = `M0 ${FH - FR}V${FR}Q0 0 ${FR} 0H50.5C62.6 0 65.7 ${FT} 77.8 ${FT}H${FW - FR}Q${FW} ${FT} ${FW} ${FT + FR}V${FH - FR}Q${FW} ${FH} ${FW - FR} ${FH}H${FR}Q0 ${FH} 0 ${FH - FR}Z`;
/* 前片自己的坐标：原点在左上沿（0.49h），高 0.51h = 109.4；右段上沿低 0.05h = 10.7 */
const GH = 109.4;
const GS = 10.7;
const GLASS_EDGE = `M0 ${FR}Q0 0 ${FR} 0H61.7C78.5 0 78.5 ${GS} 93.7 ${GS}H${FW - FR}Q${FW} ${GS} ${FW} ${GS + FR}`;
const GLASS_D = `${GLASS_EDGE}V${GH - FR}Q${FW} ${GH} ${FW - FR} ${GH}H${FR}Q0 ${GH} 0 ${GH - FR}Z`;

export function FolderCard({ f, onOpen }: { f: Folder; onOpen: () => void }) {
  const inside = ARTS.filter((a) => a.folder === f.id);
  const docs = inside.filter((a) => a.doc);
  const front = docs[0];
  return (
    <button
      type="button"
      className="ds-n-item"
      data-flip={f.id}
      onClick={onOpen}
      aria-label={`文件夹 ${f.name}，${inside.length} 份，${f.meta}`}
    >
      <div className="ds-n-folder">
        <svg className="ds-n-fback" viewBox={`0 0 ${FW} ${FH}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={`ds-n-fb-${f.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className="ds-n-fback-top" />
              <stop offset="1" className="ds-n-fback-bot" />
            </linearGradient>
          </defs>
          <path d={BACK_D} fill={`url(#ds-n-fb-${f.id})`} />
        </svg>
        <div className="ds-n-fpapers" aria-hidden="true">
          {(["p3", "p2"] as const).map((k) => (
            <div key={k} className={`ds-n-fpaper ${k}`}>
              <div className="ds-n-flines">
                {Array.from({ length: 12 }, (_, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: 纸上的「字」，纯装饰
                  <i key={i} />
                ))}
              </div>
            </div>
          ))}
          <div className="ds-n-fpaper p1">
            <b className="ds-n-fpaper-t">{front?.name ?? f.name}</b>
            {front?.doc ? <PageBody doc={front.doc} /> : null}
          </div>
        </div>
        <div className="ds-n-fshadow" />
        <div className="ds-n-fglass" aria-hidden="true">
          <svg viewBox={`0 0 ${FW} ${GH}`} preserveAspectRatio="none">
            <defs>
              <linearGradient id={`ds-n-gm-${f.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className="ds-n-fglass-milk0" />
                <stop offset="0.42" className="ds-n-fglass-milk1" />
              </linearGradient>
              <linearGradient id={`ds-n-gt-${f.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className="ds-n-fglass-tint0" />
                <stop offset="1" className="ds-n-fglass-tint1" />
              </linearGradient>
            </defs>
            <path d={GLASS_D} fill={`url(#ds-n-gm-${f.id})`} />
            <path d={GLASS_D} fill={`url(#ds-n-gt-${f.id})`} />
            <path d={GLASS_D} className="hair" />
            <path d={GLASS_EDGE} className="lit" />
          </svg>
        </div>
        <div className="ds-n-flabel">
          <b>{f.name}</b>
          <small>
            {inside.length} 份 · {f.meta}
          </small>
        </div>
      </div>
    </button>
  );
}

/* ---------- 场景一：产物页（应用页） ---------- */

function ArtifactsPage({
  still,
  later,
  onOpenArt,
}: {
  still: boolean;
  later: boolean;
  onOpenArt: () => void;
}) {
  const [scope, setScope] = useState<Scope>("all");
  const [folder, setFolder] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  // 第一版只做卡片外形、悬停与分段滑块；进文件夹展开、产物飞出属于后续动效，勾上「含后续动效」才播
  const capture = useFlip(root, still || !later);
  const go = (fn: () => void) => {
    capture();
    fn();
  };
  const open = FOLDERS.find((f) => f.id === folder);
  const mine = ARTS.filter((a) => !a.folder);
  const picked = ARTS.filter((a) => (scope === "review" ? a.review : a.star));

  return (
    <div className="ds-n-apppage">
      <div className="ds-n-col" ref={root} style={{ position: "relative" }}>
        <header className="ds-n-apphead" data-anno="④ 应用页头">
          <h1>产物</h1>
          <p>工坊交出的产物和你自己的资料，都在这里。</p>
          <div className="ds-n-acts">
            <button type="button" className="btn">
              <Search size={14} aria-hidden="true" />
              搜索
            </button>
            <button type="button" className="btn primary">
              <Upload size={14} aria-hidden="true" />
              上传资料
            </button>
          </div>
        </header>
        <div className="ds-n-toolbar">
          {open ? (
            <nav className="ds-n-crumbs" aria-label="位置">
              <button type="button" onClick={() => go(() => setFolder(null))}>
                全部产物
              </button>
              <span aria-hidden="true">›</span>
              <b>{open.name}</b>
            </nav>
          ) : (
            <Segmented
              label="范围"
              value={scope}
              anno="⑤ 分段控件 · ③ 滑块"
              options={[
                { value: "all", label: "全部" },
                { value: "review", label: "等我评审" },
                { value: "star", label: "收藏" },
              ]}
              onChange={(v) => go(() => setScope(v))}
            />
          )}
        </div>

        {open ? (
          <section className="ds-n-sec">
            <div className="ds-n-grid" data-anno="② 纸 · ③ 从文件夹展开">
              {ARTS.filter((a) => a.folder === open.id).map((a) => (
                <FileCard key={a.id} a={a} from={open.id} onOpen={onOpenArt} />
              ))}
            </div>
          </section>
        ) : scope === "all" ? (
          <>
            <section className="ds-n-sec">
              <div className="ds-n-sechead">
                <h2>工坊产物</h2>
                <div className="ds-n-wschips">
                  {WORKSHOPS.map((w) => (
                    <span key={w.name} className="ds-n-wschip">
                      <WorkshopIcon icon={w.icon} size={18} tile />
                      {w.name}
                      <em>{w.n}</em>
                    </span>
                  ))}
                </div>
              </div>
              <div
                className="ds-n-grid"
                style={{ position: "relative" }}
                data-anno="② 纸 · 文件与文件夹底边对齐"
              >
                {FOLDERS.map((f) => (
                  <FolderCard key={f.id} f={f} onOpen={() => go(() => setFolder(f.id))} />
                ))}
              </div>
            </section>
            <section className="ds-n-sec">
              <div className="ds-n-sechead">
                <h2>我的资料</h2>
                <span>只有你能看到，拖进项目才会共享</span>
              </div>
              <div className="ds-n-grid">
                {mine.map((a) => (
                  <FileCard key={a.id} a={a} onOpen={onOpenArt} />
                ))}
              </div>
            </section>
          </>
        ) : (
          <section className="ds-n-sec">
            <div className="ds-n-sechead">
              <h2>{scope === "review" ? "等我评审" : "收藏"}</h2>
              <span>{picked.length} 份，从各自的文件夹里取出来</span>
            </div>
            <div className="ds-n-grid" style={{ position: "relative" }} data-anno="③ 位置变化用移动">
              {picked.map((a) => (
                <FileCard key={a.id} a={a} from={a.folder} onOpen={onOpenArt} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

/* ---------- 场景二：项目页 ---------- */

interface Pin {
  /** 占正文宽度的比例，窄档正文变窄也落在原处 */
  x: number;
  y: number;
  n: number;
}

interface Notice {
  text: string;
  act?: string;
  note?: string;
}
const NOTICES: Notice[] = [
  { text: "「文案」等你批准", act: "去批准" },
  { text: "平台更新了 2 个协作功能", act: "看看" },
];
/** 插件诊断只给工坊管理员；普通成员只看到一句不带诊断的提示 */
const ADMIN_NOTICE: Notice = {
  text: "插件「字数统计」没装上",
  act: "查看原因",
  note: "只有工坊管理员看得到",
};
const MEMBER_NOTICE: Notice = { text: "部分功能暂不可用，请联系工坊管理员" };

function ProjectPage({
  admin,
  onShare,
  commenting,
  setCommenting,
}: {
  admin: boolean;
  onShare: () => void;
  commenting: boolean;
  setCommenting: (v: boolean) => void;
}) {
  const [menu, setMenu] = useState(false);
  const [notice, setNotice] = useState(false);
  const [pins, setPins] = useState<Pin[]>([
    { x: 0.5, y: 236, n: 1 },
    { x: 0.74, y: 520, n: 2 },
  ]);
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null);
  const [text, setText] = useState("");
  const [bump, setBump] = useState(0);
  const docin = useRef<HTMLDivElement>(null);
  const menuWrap = useRef<HTMLDivElement>(null);
  const notices = [...NOTICES, admin ? ADMIN_NOTICE : MEMBER_NOTICE];

  useEffect(() => {
    if (!menu) return;
    const close = (e: globalThis.MouseEvent) => {
      if (!menuWrap.current?.contains(e.target as Node)) setMenu(false);
    };
    // Esc 先关菜单，不连带退出提意见
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setMenu(false);
    };
    document.addEventListener("mousedown", close);
    menuWrap.current?.addEventListener("keydown", esc);
    const wrap = menuWrap.current;
    return () => {
      document.removeEventListener("mousedown", close);
      wrap?.removeEventListener("keydown", esc);
    };
  }, [menu]);
  useEffect(() => {
    if (!commenting) setDraft(null);
  }, [commenting]);

  const place = (e: MouseEvent<HTMLDivElement>) => {
    if (!commenting || draft) return;
    if ((e.target as HTMLElement).closest(".ds-n-cbox, .ds-n-toc")) return;
    const r = docin.current?.getBoundingClientRect();
    if (!r) return;
    setDraft({ x: (e.clientX - r.left) / r.width, y: e.clientY - r.top });
    setText("");
  };
  // 草稿框卸掉后焦点会掉到 body，演示窗口就接不到 C / Esc，交回窗口
  const hadDraft = useRef(false);
  useEffect(() => {
    if (draft) {
      hadDraft.current = true;
      return;
    }
    if (!hadDraft.current) return;
    hadDraft.current = false;
    const app = docin.current?.closest<HTMLElement>(".ds-demo-app");
    if (app && (!document.activeElement || document.activeElement === document.body)) app.focus({ preventScroll: true });
  }, [draft]);
  const publish = () => {
    if (!draft || !text.trim()) return;
    setPins((p) => [...p, { ...draft, n: p.length + 1 }]);
    setDraft(null);
    setBump((b) => b + 1);
  };

  return (
    <>
      <header className="ds-n-projhead" data-anno="④ 项目页头 · 三区一行 48px">
        <div className="ds-n-zone id">
          <span className="ds-n-ws">
            <WorkshopIcon icon="genre:jazz" size={20} tile />
            <span className="ds-n-ws-name">海报工坊</span>
          </span>
          <span className="ds-n-slash" aria-hidden="true">
            /
          </span>
          <span className="ds-n-ptitle" title="春季读书会海报">
            春季读书会海报
          </span>
          <span className="ds-n-avs">
            <Avatar id="u-lin" name="林夏" size="xs" />
            <Avatar id="u-zhou" name="周屿" size="xs" />
            <Avatar id="rondo" name="Rondo" agent size="xs" />
          </span>
        </div>
        <span className="ds-n-spacer" />
        <div className="ds-n-zone art">
          <div className="ds-n-artgrp">
            <button type="button">
              <b>海报文案</b>
            </button>
            <button type="button" className="v">
              第 3 版 <ChevronDown size={12} aria-hidden="true" />
            </button>
            <button type="button" className="ds-n-diff">
              对比
            </button>
          </div>
          <button
            type="button"
            className="ds-n-cmt"
            aria-pressed={commenting}
            onClick={() => setCommenting(!commenting)}
            title="提意见（C）"
          >
            <MessageSquarePlus aria-hidden="true" />
            <span className="ds-n-cmt-text">{commenting ? "完成" : "提意见"}</span>
            <span className={bump ? "ds-n-cnt bump" : "ds-n-cnt"} key={bump}>
              <i />
              {pins.length}
            </span>
          </button>
        </div>
        <div className="ds-n-zone proj">
          <Segmented
            label="项目视图"
            value="project"
            options={[
              { value: "project", label: "项目" },
              { value: "library", label: "产物库" },
            ]}
            onChange={() => {}}
          />
        </div>
        <div className="ds-n-zone" ref={menuWrap}>
          <button
            type="button"
            className="iconbtn"
            aria-label="更多"
            aria-haspopup="menu"
            aria-expanded={menu}
            onClick={() => setMenu((v) => !v)}
          >
            <Ellipsis size={16} aria-hidden="true" />
          </button>
          {menu ? (
            <div className="ds-n-menu" role="menu" data-anno="② 浮">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  // 菜单项马上要卸掉：先把焦点交回「⋯」，对话框关掉后回到它
                  menuWrap.current?.querySelector<HTMLButtonElement>("button[aria-haspopup]")?.focus();
                  setMenu(false);
                  onShare();
                }}
              >
                分享…<kbd>⇧S</kbd>
              </button>
              <button type="button" role="menuitem" onClick={() => setMenu(false)}>
                手机评审页
              </button>
              <button type="button" role="menuitem" onClick={() => setMenu(false)}>
                复制项目链接
              </button>
              <hr />
              <button type="button" role="menuitem" onClick={() => setMenu(false)}>
                项目设置
              </button>
            </div>
          ) : null}
        </div>
      </header>

      <div className="ds-n-notice" data-anno="④ 提醒带 · ⑤ 按需展开">
        <button
          type="button"
          className="ds-n-notice-bar"
          aria-expanded={notice}
          onClick={() => setNotice((v) => !v)}
        >
          <Bell size={14} aria-hidden="true" />
          <span>
            {notices.length} 条提醒：{notices.map((n) => n.text).join(" · ")}
          </span>
          <ChevronDown size={14} aria-hidden="true" />
        </button>
        <div className={notice ? "ds-n-reveal is-open" : "ds-n-reveal"}>
          <div inert={!notice}>
            <div className="ds-n-notice-list">
              {notices.map((n) => (
                <div key={n.text} className="ds-n-notice-item">
                  <span>
                    {n.text}
                    {n.note ? <small>{n.note}</small> : null}
                  </span>
                  {n.act ? (
                    <button type="button" className="btn sm">
                      {n.act}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="ds-n-proj">
        <aside className="ds-n-panel ds-n-flow" data-anno="工坊决定的栏 · ⑥ 紧凑">
          <div className="ds-n-panelhead">
            流程 <span className="ds-n-ws-owned">工坊决定</span>
          </div>
          <div className="ds-n-stage">
            <i className="ok">✓</i>素材<small>3</small>
          </div>
          <div className="ds-n-stage is-current">
            <i className="warn">2</i>文案<small>待评审</small>
          </div>
          <div className="ds-n-stage">
            <i>3</i>设计<small>未开始</small>
          </div>
          <div className="ds-n-stage">
            <i>4</i>定稿<small>未开始</small>
          </div>
        </aside>

        {/* biome-ignore lint/a11y/useKeyWithClickEvents: 评论模式下点正文落标记，键盘路径是页头的「提意见」与 C 键 */}
        <div
          className={commenting ? "ds-n-panel ds-n-doc is-commenting" : "ds-n-panel ds-n-doc"}
          onClick={place}
          data-anno="② 纸 · 文档视图"
        >
          <nav className="ds-n-toc" aria-label="目录">
            <a href="#demo-goal" className="is-current" onClick={(e) => e.preventDefault()}>
              <span>想要的感觉</span>
              <i />
            </a>
            <a href="#demo-copy" onClick={(e) => e.preventDefault()}>
              <span>三段文案</span>
              <i />
            </a>
            <a href="#demo-len" onClick={(e) => e.preventDefault()}>
              <span>字数</span>
              <i />
            </a>
          </nav>
          <div className="ds-n-docin" ref={docin}>
            <div className="ds-n-mark">
              <i>2</i>文案 · <b>待评审</b>
            </div>
            <h1>海报文案</h1>
            <div className="ds-n-docinfo">
              <span>Rondo</span>
              <span>11-22 21:40</span>
              <span>1,240 字</span>
              <span className="ok">可编辑</span>
            </div>
            <div className="ds-n-docbody">
              <h2 id="demo-goal">想要的感觉</h2>
              <p>
                安静、不催促。像周末午后路过阅览室，看见有人在窗边读书，于是也想坐下来。画面留白多，字少。
              </p>
              <h2 id="demo-copy">三段文案</h2>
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
              <h2 id="demo-len">字数</h2>
              <table className="ds-n-table">
                <thead>
                  <tr>
                    <th>位置</th>
                    <th className="num">字数</th>
                    <th className="num">上限</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>主标题</td>
                    <td className="num">7</td>
                    <td className="num">10</td>
                  </tr>
                  <tr>
                    <td>副标题</td>
                    <td className="num">18</td>
                    <td className="num">20</td>
                  </tr>
                  <tr>
                    <td>行动</td>
                    <td className="num">11</td>
                    <td className="num">16</td>
                  </tr>
                </tbody>
              </table>
            </div>
            {pins.map((p) => (
              <span key={p.n} className="ds-n-pin open" style={{ left: `${p.x * 100}%`, top: p.y }}>
                {p.n}
              </span>
            ))}
            {draft ? (
              <>
                <span className="ds-n-pin draft" style={{ left: `${draft.x * 100}%`, top: draft.y }}>
                  {pins.length + 1}
                </span>
                <div
                  className="ds-n-cbox"
                  style={{
                    left: (() => {
                      const w = docin.current?.clientWidth ?? 600;
                      return Math.max(0, Math.min(draft.x * w + 10, w - 272));
                    })(),
                    top: draft.y + 8,
                  }}
                >
                  <small>第 {pins.length + 1} 条意见 · 落在这里</small>
                  <textarea
                    // biome-ignore lint/a11y/noAutofocus: 落下标记就是要写意见
                    autoFocus
                    aria-label="意见"
                    placeholder="说说这里哪里要改"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                  />
                  <div className="ds-n-cbox-acts">
                    <button type="button" className="btn sm" onClick={() => setDraft(null)}>
                      取消
                    </button>
                    <button type="button" className="btn sm primary" disabled={!text.trim()} onClick={publish}>
                      发布
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>

        <aside className="ds-n-panel ds-n-right">
          <div className="ds-n-panelhead">
            批准 <span className="ds-n-ws-owned">工坊决定位置</span>
          </div>
          <div className="ds-n-approve">
            <div className="ds-n-approve-head">
              文案 · 批准<span className="ds-n-state warn">等你批</span>
            </div>
            <p>三段文案定下来以后进设计阶段。字数都在上限以内。</p>
            <div className="ds-n-approve-acts">
              <button type="button" className="btn sm primary">
                批准
              </button>
              <button type="button" className="btn sm">
                打回
              </button>
            </div>
          </div>
          <div className="ds-n-panelhead">动态</div>
          <div className="ds-n-feed">
            <div>
              <Avatar id="rondo" name="Rondo" agent size="xs" />
              <span>
                交了第 3 版<small>21:40 · 按两条意见改了副标题</small>
              </span>
            </div>
            <div>
              <Avatar id="u-lin" name="林夏" size="xs" />
              <span>
                提了 2 条意见<small>20:12</small>
              </span>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

/* ---------- 场景三：分享对话框 ---------- */

type Who = "members" | "org" | "people" | "anyone";
const WHO: { value: Who; label: string; desc: string }[] = [
  { value: "members", label: "项目成员", desc: "已经在项目里的人" },
  { value: "org", label: "公司里的人", desc: "登录后都能打开" },
  { value: "people", label: "指定的人", desc: "只有你选的人能打开" },
  { value: "anyone", label: "有链接的人", desc: "不用登录，可加密码" },
];

function ShareDialog({ leaving, onClose }: { leaving: boolean; onClose: (made: boolean) => void }) {
  const [who, setWho] = useState<Who>("members");
  const [people, setPeople] = useState(["林夏", "周屿"]);
  const [q, setQ] = useState("");
  const [version, setVersion] = useState<"latest" | "fixed">("latest");
  const [download, setDownload] = useState(false);
  const [pwd, setPwd] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  // 打开它的那个控件：在首次渲染时记下，赶在下面把焦点挪进框之前
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null));
  // 打开时进框；退场中又被打开（框没卸掉）也要把焦点拿回来
  useEffect(() => {
    if (!leaving) first.current?.focus();
  }, [leaving]);
  // 关掉后焦点回到打开它的那个按钮（还在页面上的话）
  useEffect(
    () => () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    },
    [opener],
  );
  // 模态：Tab 在框里转圈，不跑到遮罩后面
  const trap = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !box.current) return;
    const scope = box.current;
    // 一组单选只算一站：浏览器停在选中的那颗（都没选停第一颗）
    const all = [...scope.querySelectorAll<HTMLElement>("button, input, textarea, select, [tabindex]")].filter((el) => {
      if (el.tabIndex < 0 || el.closest("[inert]") || (el as HTMLButtonElement).disabled) return false;
      if (el instanceof HTMLInputElement && el.type === "radio" && el.name) {
        const group = [...scope.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${el.name}"]`)];
        const stop = group.find((r) => r.checked) ?? group[0];
        return el === stop;
      }
      return true;
    });
    const head = all[0];
    const tail = all[all.length - 1];
    if (!head || !tail) return;
    const at = all.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey && at <= 0) {
      e.preventDefault();
      tail.focus();
    } else if (!e.shiftKey && (at === -1 || at === all.length - 1)) {
      e.preventDefault();
      head.focus();
    }
  };
  const add = () => {
    const v = q.trim();
    if (v && !people.includes(v)) setPeople((p) => [...p, v]);
    setQ("");
  };
  const missing = who === "people" && people.length === 0;

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: 点遮罩关闭，键盘用 Esc（演示窗口统一处理）与右上角关闭按钮
    <div
      className={leaving ? "ds-n-scrim is-leaving" : "ds-n-scrim"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(false);
      }}
    >
      <div
        ref={box}
        className="ds-n-dialog"
        role="dialog"
        onKeyDown={trap}
        aria-modal="true"
        aria-labelledby="ds-n-share-t"
        data-anno="② 罩 · ⑤ 对话框"
      >
        <div className="ds-n-dhead">
          <div>
            <h2 id="ds-n-share-t">分享「海报文案」</h2>
            <p>拿到链接的人能看、能提意见，不能改。</p>
          </div>
        </div>

        <div className="ds-n-fld">
          <span className="ds-n-fldl" id="ds-n-who">
            谁能打开
          </span>
          <div
            className="ds-n-picks"
            role="radiogroup"
            aria-labelledby="ds-n-who"
            style={{ position: "relative" }}
            data-anno="⑤ 选项块"
          >
            {WHO.map((w, i) => (
              <label key={w.value} className={who === w.value ? "ds-n-pick is-on" : "ds-n-pick"}>
                <input
                  ref={i === 0 ? first : undefined}
                  type="radio"
                  name="ds-n-who"
                  checked={who === w.value}
                  onChange={() => setWho(w.value)}
                />
                <b>{w.label}</b>
                <small>{w.desc}</small>
              </label>
            ))}
          </div>
        </div>

        <div
          className={who === "people" ? "ds-n-reveal is-open" : "ds-n-reveal"}
          style={{ position: "relative", marginTop: who === "people" ? 0 : -16 }}
          data-anno={who === "people" ? "⑤ Reveal" : undefined}
        >
          <div inert={who !== "people"}>
            <div className="ds-n-fld">
              <label htmlFor="ds-n-people">
                指定的人<span className="ds-n-req">必填</span>
              </label>
              <input
                id="ds-n-people"
                className="field"
                placeholder="输入名字，回车添加"
                value={q}
                aria-invalid={missing || undefined}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    add();
                  }
                }}
                tabIndex={who === "people" ? 0 : -1}
              />
              {people.length ? (
                <div className="ds-n-chips">
                  {people.map((p) => (
                    <span key={p} className="ds-n-chip">
                      <Avatar id={`u-${p}`} name={p} size="xs" />
                      {p}
                      <button
                        type="button"
                        aria-label={`移除 ${p}`}
                        tabIndex={who === "people" ? 0 : -1}
                        onClick={() => setPeople((x) => x.filter((y) => y !== p))}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
              <p className={missing ? "field-note err" : "field-note"}>
                {missing ? "还差要分享给谁没填" : `已选 ${people.length} 人，他们会收到通知`}
              </p>
            </div>
          </div>
        </div>

        <div className="ds-n-fld">
          <span className="ds-n-fldl">看哪一版</span>
          <div className="ds-n-radios">
            <label className="choice">
              <input
                type="radio"
                className="radio"
                name="ds-n-ver"
                checked={version === "latest"}
                onChange={() => setVersion("latest")}
              />
              始终看最新版
            </label>
            <label className="choice">
              <input
                type="radio"
                className="radio"
                name="ds-n-ver"
                checked={version === "fixed"}
                onChange={() => setVersion("fixed")}
              />
              固定在第 3 版
            </label>
          </div>
        </div>

        <div className="ds-n-opts">
          <label className="choice">
            允许下载
            <input
              type="checkbox"
              role="switch"
              className="switch"
              checked={download}
              onChange={(e) => setDownload(e.target.checked)}
            />
          </label>
          {who === "anyone" ? (
            <label className="choice">
              加访问密码
              <input
                type="checkbox"
                role="switch"
                className="switch"
                checked={pwd}
                onChange={(e) => setPwd(e.target.checked)}
              />
            </label>
          ) : null}
          <div className={who === "anyone" && pwd ? "ds-n-reveal is-open" : "ds-n-reveal"}>
            <div inert={!(who === "anyone" && pwd)}>
              <input
                className="field"
                aria-label="访问密码"
                placeholder="留空就自动生成"
                tabIndex={who === "anyone" && pwd ? 0 : -1}
              />
            </div>
          </div>
        </div>

        <div className="ds-n-dacts">
          <button type="button" className="ds-n-sent">
            已发出 2 条链接
          </button>
          <span className="ds-n-grow" />
          <button type="button" className="btn" onClick={() => onClose(false)}>
            取消
          </button>
          <button
            type="button"
            className="btn primary"
            aria-disabled={missing || undefined}
            onClick={() => {
              if (!missing) onClose(true);
            }}
          >
            创建链接
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- 演示窗口 ---------- */

function DemoApp({
  scene,
  setScene,
  share,
  shareAsk,
  setShare,
  still,
  later,
  admin,
}: {
  scene: Scene;
  setScene: (s: Scene) => void;
  share: boolean;
  shareAsk: number;
  setShare: (v: boolean) => void;
  still: boolean;
  later: boolean;
  admin: boolean;
}) {
  const [leaving, setLeaving] = useState(false);
  const [toast, setToast] = useState(false);
  const [commenting, setCommenting] = useState(false);
  const app = useRef<HTMLDivElement>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const wasShared = useRef(false);
  useEffect(() => {
    if (share) {
      // 退场还没走完又打开：丢掉旧计时，免得新打开的被它关掉
      clearTimeout(leaveTimer.current);
      setLeaving(false);
      wasShared.current = true;
      return;
    }
    if (!wasShared.current) return;
    wasShared.current = false;
    if (!document.activeElement || document.activeElement === document.body) app.current?.focus({ preventScroll: true });
  }, [share, shareAsk]);
  useEffect(() => () => clearTimeout(leaveTimer.current), []);
  const openShare = () => {
    clearTimeout(leaveTimer.current);
    setLeaving(false);
    setShare(true);
  };
  const closeShare = (made: boolean) => {
    const done = () => {
      setShare(false);
      setLeaving(false);
      if (made) setToast(true);
    };
    if (still) done();
    else {
      setLeaving(true);
      clearTimeout(leaveTimer.current);
      leaveTimer.current = setTimeout(done, beatMs(app.current, "--sixteenth", 125));
    }
  };
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(false), 2000);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (scene !== "project") setCommenting(false);
  }, [scene]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    const typing = t.closest("input, textarea");
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") {
      if (share) closeShare(false);
      else if (commenting) setCommenting(false);
      return;
    }
    if (typing || share || scene !== "project") return;
    if (e.key === "c" || e.key === "C") {
      if (e.shiftKey) return;
      setCommenting(!commenting);
    }
    if (e.key === "S" && e.shiftKey) openShare();
  };

  const nav: { id: Scene | "home" | "ws" | "set"; label: string; icon: ReactNode }[] = [
    { id: "home", label: "首页", icon: <House aria-hidden="true" /> },
    { id: "ws", label: "工坊", icon: <Shapes aria-hidden="true" /> },
    { id: "artifacts", label: "产物", icon: <Files aria-hidden="true" /> },
    { id: "set", label: "设置", icon: <Settings aria-hidden="true" /> },
  ];

  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: 演示窗口接住 C / Esc / ⇧S 快捷键
    <div ref={app} className="ds-demo-app" tabIndex={0} onKeyDown={onKey} aria-label="Band 演示窗口" role="region">
      <nav className="ds-n-side" aria-label="演示侧栏">
        <div className="ds-n-brand">
          <WorkshopIcon icon="band:custom" size={20} tile />
          Band
        </div>
        {nav.map((n) => (
          <button
            key={n.id}
            type="button"
            className="ds-n-nav"
            aria-current={n.id === scene ? "page" : undefined}
            onClick={() => {
              if (n.id === "artifacts") setScene("artifacts");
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
            aria-current={scene === "project" && f.id === "p1" ? "page" : undefined}
            onClick={() => {
              if (f.id === "p1") setScene("project");
            }}
          >
            <WorkshopIcon icon={f.icon} size={16} tile />
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {f.name}
            </span>
          </button>
        ))}
      </nav>
      <div className="ds-n-main">
        {scene === "artifacts" ? (
          <ArtifactsPage still={still} later={later} onOpenArt={() => setScene("project")} />
        ) : (
          <ProjectPage
            admin={admin}
            onShare={openShare}
            commenting={commenting}
            setCommenting={setCommenting}
          />
        )}
        {share ? <ShareDialog leaving={leaving} onClose={closeShare} /> : null}
        {toast ? (
          <div className="ds-n-toast" role="status">
            链接已复制 · 只能看和提意见
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ---------- 页面 ---------- */

const BLOCKS: { n: string; title: string; body: ReactNode }[] = [
  {
    n: "①",
    title: "复用分层",
    body: (
      <>
        先 token，再不依赖 React 的 CSS 类（<code>.btn</code> <code>.field</code>{" "}
        <code>.choice</code>），只有带行为、状态或读屏语义的才做组件。第一批组件只有六个：对话框、选项块、按需展开、分段控件、提醒带、应用页头。
      </>
    ),
  },
  {
    n: "②",
    title: "表面四层：桌、纸、浮、罩",
    body: (
      <>
        页面是桌（<code>--bg</code>），能单独拿走的是纸（<code>--shadow-float</code>，悬停加深一档，不跳到弹层阴影），贴着按钮弹出的是浮（
        <code>--shadow-pop</code>），模态是罩（<code>--scrim</code> + <code>--r-xl</code>）。层次靠远近，不靠描边。
      </>
    ),
  },
  {
    n: "③",
    title: "节拍动效",
    body: (
      <>
        仍是 ♩ = 120。补 <code>--thirtysecond</code>（悬停出现）、<code>--sixtyfourth</code>（依次出现的间隔）、
        <code>--ease-spring</code>（一次过冲）。进快出慢；位置变化用移动；展开有高度；都能停。产物页第一版只做卡片外形、悬停与分段滑块，进文件夹展开、产物飞出、拖进文件夹放到后续（勾「含后续动效」先看）。
      </>
    ),
  },
  {
    n: "④",
    title: "页面骨架",
    body: (
      <>
        全站两种页头：应用页头（衬线标题、一行说明、右侧动作）和项目页头（三区一行 48px，提意见是唯一的墨色实心按钮）。提醒不进页头，进页头下的提醒带，同类合并、按受众过滤：插件诊断只给工坊管理员，普通成员只看到「部分功能暂不可用，请联系工坊管理员」。
      </>
    ),
  },
  {
    n: "⑤",
    title: "表单与对话框",
    body: (
      <>
        输入只有 <code>.field</code> 与 <code>.field.bare</code>，不再有浅底加底线的 <code>.fill</code>。对话框结构固定：标题与一行说明、正文、底栏（左次要入口，右取消 + 唯一主按钮）；关闭靠底栏的取消，不另加右上角 ×；对话框本身是唯一一圈边。
      </>
    ),
  },
  {
    n: "⑥",
    title: "栅格与密度",
    body: (
      <>
        两档密度：应用页舒展（行高 40、节间距 32），面板紧凑（行高 32、节间距 16）。三种列：阅读列 760、内容列 1080、满宽（项目页栏位归工坊）。卡片网格 <code>auto-fill</code>，不写死列数。
      </>
    ),
  },
];

const DRAFT_TOKENS: [string, string, string][] = [
  ["--thirtysecond", "62.5ms", "悬停出现"],
  ["--sixtyfourth", "31.25ms", "一组元素依次出现的间隔"],
  ["--ease-spring", "cubic-bezier(.3, 1.3, .5, 1)", "按下回弹、滑块停住、位置移动"],
  ["--col-read", "760px", "阅读列：表单、文档正文、长说明"],
  ["--col-content", "1080px", "内容列：应用页"],
  ["--row-roomy", "40px", "舒展密度的行高（紧凑沿用 --control-h-md）"],
];

export function DemoPage() {
  const [scene, setScene] = useState<Scene>("artifacts");
  const [share, setShare] = useState(false);
  // 每次从切换条要打开分享就加一：退场中再打开时 share 一直是 true，靠它通知窗口丢掉退场计时
  const [shareAsk, setShareAsk] = useState(0);
  const [anno, setAnno] = useState(false);
  const [later, setLater] = useState(false);
  const [admin, setAdmin] = useState(true);
  const paused = usePaused();
  const reduced = useReduced();
  const still = paused || reduced;
  const tab = share ? "share" : scene;

  return (
    <article className={`ds-article ds-wide ds-demo${anno ? " is-anno" : ""}${paused ? " is-still" : ""}`}>
      <Crumbs items={[{ label: "Band Design", to: "/" }]} current="整体演示" />
      <h1 className="ds-pagehead">
        整体演示<span className="ds-demo-draft">草案</span>
      </h1>
      <p className="ds-lede">
        顶层设计的六块放进同一个 Band 窗口里看：从产物页进项目、在文档上提意见、把产物分享出去。窗口里的东西都能点；勾上「标出六块」能看到每一处属于哪一块。新 token 与新组件还没发布，这一页先用草稿样式画。
      </p>

      <div className="ds-demo-bar">
        <Segmented
          label="演示场景"
          value={tab}
          options={[
            { value: "artifacts", label: "产物页" },
            { value: "project", label: "项目页" },
            { value: "share", label: "分享对话框" },
          ]}
          onChange={(v) => {
            if (v === "share") {
              setScene("project");
              setShare(true);
              setShareAsk((n) => n + 1);
            } else {
              setShare(false);
              setScene(v);
            }
          }}
        />
        <label className="choice">
          <input
            type="checkbox"
            className="checkbox"
            checked={anno}
            onChange={(e) => setAnno(e.target.checked)}
          />
          标出六块
        </label>
        <label className="choice">
          <input
            type="checkbox"
            className="checkbox"
            checked={later}
            onChange={(e) => setLater(e.target.checked)}
          />
          含后续动效
        </label>
        <label className="choice">
          <input
            type="checkbox"
            className="checkbox"
            checked={admin}
            onChange={(e) => setAdmin(e.target.checked)}
          />
          以工坊管理员看
        </label>
        <span className="ds-demo-grow" />
        <span className="ds-demo-hint">
          {scene === "project" && !share
            ? "按 C 提意见，点正文落标记；Esc 退出"
            : scene === "artifacts"
              ? later
                ? "点文件夹展开，切「等我评审」看产物飞出来"
                : "悬停看纸的层次，切范围看滑块"
              : "选「指定的人」看按需展开"}
        </span>
      </div>

      <DemoApp
        scene={scene}
        setScene={setScene}
        share={share}
        shareAsk={shareAsk}
        setShare={setShare}
        still={still}
        later={later}
        admin={admin}
      />

      <h2>六块骨架</h2>
      <div className="ds-demo-blocks">
        {BLOCKS.map((b) => (
          <section key={b.n} className="ds-demo-block">
            <h3>
              <i>{b.n}</i>
              {b.title}
            </h3>
            <p>{b.body}</p>
          </section>
        ))}
      </div>

      <h2>草案 token</h2>
      <p>
        只新增这六个，别的时长、阴影、颜色都用现有 token。发布后这一页改用正式包，演示不变。
      </p>
      <table className="tbl">
        <thead>
          <tr>
            <th>token</th>
            <th>值</th>
            <th>用在</th>
          </tr>
        </thead>
        <tbody>
          {DRAFT_TOKENS.map(([k, v, u]) => (
            <tr key={k}>
              <td>
                <code>{k}</code>
              </td>
              <td>
                <code>{v}</code>
              </td>
              <td>{u}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
