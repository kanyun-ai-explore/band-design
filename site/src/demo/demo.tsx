/**
 * 「三种骨架」窗口里集合页用的演示数据、纸与文件夹卡片、分段滑块（原「整体演示」页留下的件，页面本身已并进「页面」）。
 * 样式在 `next.css`（类名 `ds-n-` 前缀）。演示数据全部虚构。
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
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
