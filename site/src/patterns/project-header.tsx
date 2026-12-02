/**
 * 项目页头（/patterns/project-header，草案）：只用「页面模式」那一层拼出来的项目页头与 Context 页头。
 * 骨架（48 高、三区、按主区宽度四档）是已经定下的那一份，这里补具体的东西：
 * 每样动作放外面还是「⋯」、提意见按下去以后怎样、版本按钮通到哪、从 Context 怎么回到项目。
 * 外壳、窗口缩放、页头面包屑、四档容器查询都直接用 patterns.tsx / patterns.css，不另画。
 */
import { Crumbs } from "../crumbs";
import { Avatar, WorkshopIcon } from "band-design";
import {
  Bell,
  Ellipsis,
  FileText,
  GitBranch,
  History,
  Layers,
  Link,
  MessageSquarePlus,
  Settings,
  Smartphone,
  SquareArrowOutUpRight,
  Upload,
  Users,
  Workflow,
  X,
} from "lucide-react";
import { type KeyboardEvent, type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { ARTS, FileCard, Segmented } from "../demo/demo";
import "../demo/next.css";
import "./patterns.css";
import "./project-header.css";
import { usePaused } from "../embeds/motion";
import { href } from "../routes";
import { MenuBtn, PageHead, Shell, Stage, WIDTHS, type Width, tierOf } from "./patterns";

type Tier = "宽" | "中" | "窄" | "手机";
type Page = "project" | "context";

/* ---------- 三版文案：变更历史与「显示改动」用 ---------- */

type Ver = {
  n: number;
  who: string;
  agent?: boolean;
  when: string;
  day: string;
  note: string;
  name?: string;
  plus: number;
  minus: number;
  lines: { main: string; sub: string; act: string };
};
const VERS: Ver[] = [
  {
    n: 3,
    who: "Rondo",
    agent: true,
    when: "21:40",
    day: "今天",
    note: "按两条意见改了副标题",
    plus: 1,
    minus: 1,
    lines: { main: "一起把春天读完", sub: "四月 · 每周六 14:00 · 三楼阅览室", act: "扫码报名，每期 40 个名额" },
  },
  {
    n: 2,
    who: "林夏",
    when: "20:30",
    day: "今天",
    note: "手改了主标题和行动",
    name: "给主编看的版本",
    plus: 2,
    minus: 2,
    lines: { main: "一起把春天读完", sub: "每个周六下午，三楼阅览室", act: "扫码报名，每期 40 个名额" },
  },
  {
    n: 1,
    who: "Rondo",
    agent: true,
    when: "18:02",
    day: "昨天",
    note: "第一稿",
    plus: 0,
    minus: 0,
    lines: { main: "春天，来读书吧", sub: "每个周六下午，三楼阅览室", act: "扫码报名" },
  },
];
const LABEL = { main: "主标题", sub: "副标题", act: "行动" } as const;

/* ---------- 「⋯」：放不下的和不常用的，按档位多出几项 ---------- */

type Item = { label: string; hint?: string; icon: ReactNode; onSelect?: () => void };

function moreItems(tier: Tier, page: Page, onContext?: () => void): Item[] {
  if (page === "context")
    return [
      { label: "复制 Context 链接", icon: <Link aria-hidden="true" /> },
      { label: "项目设置", icon: <Settings aria-hidden="true" /> },
    ];
  const folded: Item[] = [];
  if (tier === "手机") folded.push({ label: "Context", hint: "产物、文件、记忆", icon: <Layers aria-hidden="true" />, onSelect: onContext });
  if (tier !== "宽") folded.push({ label: "成员 5", hint: "林夏、周屿、Rondo 和另外 2 位", icon: <Users aria-hidden="true" /> });
  return [
    ...folded,
    { label: "手机评审页", icon: <Smartphone aria-hidden="true" /> },
    { label: "单独打开这份产物", hint: "地址可以发给别的成员", icon: <SquareArrowOutUpRight aria-hidden="true" /> },
    { label: "复制项目链接", icon: <Link aria-hidden="true" /> },
    { label: "分支 band/spring-poster", hint: "点一下复制", icon: <GitBranch aria-hidden="true" /> },
    { label: "项目设置", icon: <Settings aria-hidden="true" /> },
  ];
}

function MoreMenu({ items, onClose }: { items: Item[]; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  // 用键盘或选了一项关菜单时，焦点回到「更多」按钮
  const back = () => ref.current?.parentElement?.querySelector<HTMLElement>(":scope > button")?.focus();
  useEffect(() => {
    const close = (e: globalThis.MouseEvent) => {
      if (!ref.current?.parentElement?.contains(e.target as Node)) onClose();
    };
    // 菜单开着时 Esc 先关菜单：window 捕获阶段先于工作台的 document 监听，标 defaultPrevented 让工作台跳过；不拦别的层
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      back();
      onClose();
    };
    document.addEventListener("mousedown", close);
    window.addEventListener("keydown", esc, true);
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", esc, true);
    };
  }, [onClose]);
  // 打开时焦点落在第一项；上下键、Home / End 在项之间移动
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, []);
  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const all = [...(ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const i = all.indexOf(document.activeElement as HTMLElement);
    const to =
      e.key === "ArrowDown" ? (i + 1) % all.length
      : e.key === "ArrowUp" ? (i - 1 + all.length) % all.length
      : e.key === "Home" ? 0
      : e.key === "End" ? all.length - 1
      : -1;
    if (to < 0) return;
    e.preventDefault();
    all[to]?.focus();
  };
  return (
    <div ref={ref} className="ds-n-menu ds-ph-menu" role="menu" onKeyDown={move}>
      {items.map((it) => (
        <button
          key={it.label}
          type="button"
          role="menuitem"
          onClick={() => {
            back();
            onClose();
            it.onSelect?.();
          }}
        >
          <span className="ds-ph-mi">
            {it.icon}
            <span>
              {it.label}
              {it.hint ? <small>{it.hint}</small> : null}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

/* ---------- 项目页头：三区，档位只靠 patterns.css 的容器查询收 ---------- */

function ProjectHead({
  tier,
  compact,
  openDrawer,
  viewing,
  latest,
  history,
  onHistory,
  commenting,
  onComment,
  open,
  bump,
  onBumped,
  side,
  setSide,
  onContext,
  onCloseHistory,
}: {
  tier: Tier;
  compact: boolean;
  openDrawer: () => void;
  viewing: number;
  latest: number;
  history: boolean;
  onHistory: () => void;
  commenting: boolean;
  onComment: () => void;
  open: number;
  bump: boolean;
  onBumped: () => void;
  side: "none" | "flow" | "right";
  setSide: (s: "none" | "flow" | "right") => void;
  onContext: () => void;
  onCloseHistory: () => void;
}) {
  const [menu, setMenu] = useState(false);
  return (
    <header className="ds-pm-wbhead" data-skel="项目页头 48">
      <div className="ds-pm-z id" data-skel="身份">
        <MenuBtn show={compact} onClick={openDrawer} />
        <nav className="crumbs ds-pm-wbcrumb" aria-label="位置">
          <ol>
            <li className="ws">
              <a href="#ws" title="海报工坊 · 设计组维护" onClick={(e) => e.preventDefault()}>
                <WorkshopIcon icon="genre:jazz" size={20} tile />
                <span className="ds-pm-wsname">海报工坊</span>
              </a>
            </li>
            <li>
              <span aria-current="page" className="ds-pm-pname" title="春季读书会海报">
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
        <button
          type="button"
          className={viewing !== latest ? "btn ghost ds-pm-ver is-old" : "btn ghost ds-pm-ver"}
          aria-expanded={history}
          aria-haspopup="dialog"
          title="变更历史"
          onClick={onHistory}
        >
          <History aria-hidden="true" />
          <span className="t1">海报文案</span>
          <span className="t1">·</span>
          <span>第 {viewing} 版</span>
        </button>
        <button
          type="button"
          className="chip s-open ds-pm-approve"
          onClick={() => {
            if (side !== "right") onCloseHistory();
            setSide(side === "right" ? "none" : "right");
          }}
        >
          等你批准
        </button>
        <button
          type="button"
          className={commenting ? "btn ghost ds-pm-primary ds-ph-cmt is-on" : "btn primary ds-pm-primary ds-ph-cmt"}
          aria-pressed={commenting}
          title={commenting ? "完成（Esc）" : "提意见（C）"}
          onClick={onComment}
        >
          <MessageSquarePlus aria-hidden="true" />
          <span className="ds-pm-primary-t">{commenting ? "完成" : "提意见"}</span>
          {commenting ? (
            <span className="kbd ds-ph-esc">Esc</span>
          ) : open ? (
            <span className={bump ? "badge warn ds-ph-bump" : "badge warn"} onAnimationEnd={onBumped}>
              {open}
            </span>
          ) : null}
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
        <span className="ds-pm-more">
          <button
            type="button"
            className="iconbtn"
            aria-label="更多"
            aria-haspopup="menu"
            aria-expanded={menu}
            onClick={() => setMenu((v) => !v)}
          >
            <Ellipsis aria-hidden="true" />
          </button>
          {menu ? <MoreMenu items={moreItems(tier, "project", onContext)} onClose={() => setMenu(false)} /> : null}
        </span>
      </div>
    </header>
  );
}

/* ---------- 工作台：页头 + 提醒带 + 面板；正文可以落意见、看旧版 ---------- */

/** 意见标记：横向记成纸宽的比例（换宽度时跟着纸走），纵向记离正文顶的像素（纸变高变矮不漂）；v 是落在哪一版 */
type Pin = { fx: number; y: number; n: number; v: number };

function Workbench({
  active,
  tier,
  compact,
  openDrawer,
  onContext,
}: {
  active: boolean;
  tier: Tier;
  compact: boolean;
  openDrawer: () => void;
  onContext: () => void;
}) {
  const [side, setSide] = useState<"none" | "flow" | "right">("none");
  const [tab, setTab] = useState<"doc" | "flow" | "right">("doc");
  const [history, setHistory] = useState(false);
  const [latest, setLatest] = useState(3);
  const [viewing, setViewing] = useState(3);
  const [marks, setMarks] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [restored, setRestored] = useState<{ to: number; from: number } | null>(null);
  const [commenting, setCommenting] = useState(false);
  const [pins, setPins] = useState<Pin[]>([]);
  // 草稿落下时就记住落在哪一版，之后切版本也不改
  const [draft, setDraft] = useState<{ x: number; y: number; v: number } | null>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  // 刚发布的那一次数字滚一拍；动画放完就清掉，进出评论模式不重放
  const [bump, setBump] = useState(false);
  const docin = useRef<HTMLDivElement>(null);
  const hist = useRef<HTMLElement>(null);
  // 变更历史是对话框：打开时焦点移进去，读屏和键盘从这里开始
  useEffect(() => {
    if (history) hist.current?.focus();
  }, [history]);
  const open = 2 + pins.length;

  const toggleComment = () => {
    // 进评论模式时作品必须看得见：手机档切回作品 tab、收起滑出的栏
    if (!commenting) {
      setTab("doc");
      setSide("none");
      // 手机上变更历史铺满作品区，进评论模式时先收起它（正在看的那一版保留）
      if (tier === "手机") setHistory(false);
    }
    setCommenting((c) => !c);
    setDraft(null);
    setGhost(null);
    setBump(false);
  };
  // 换档时只收起滑出的栏、回到作品 tab；意见、正在看的版本都留着，方便同一个状态跨宽度对比
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只在档位变时收
  useEffect(() => {
    setSide("none");
    setTab("doc");
    setDraft(null);
    setGhost(null);
  }, [tier]);
  useEffect(() => {
    // 去了 Context 页时工作台还挂着（回来停在原处），快捷键不归它
    if (!active) return;
    const key = (e: globalThis.KeyboardEvent) => {
      // 只认演示窗口里的按键（焦点在窗口里，或没有焦点落在页面别的控件上）；别的层已处理的 Esc 不再管
      if (e.defaultPrevented) return;
      const t = e.target as HTMLElement;
      if (t !== document.body && !t.closest(".ds-pm-win")) return;
      // 输入框里打字不触发 C；Esc 在评论框里也生效
      // 菜单开着时按键归菜单
      const typing = t.closest('input, textarea, select, [contenteditable], [role="menu"]');
      if ((e.key === "c" || e.key === "C") && !e.metaKey && !e.ctrlKey && !e.altKey && !typing) toggleComment();
      if (e.key === "Escape") {
        if (draft) setDraft(null);
        else if (commenting) {
          setCommenting(false);
          setGhost(null);
        }
        else if (history) closeHistory();
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  });

  const closeHistory = () => {
    // 关掉后焦点回到打开它的「第 N 版」按钮
    if (history) requestAnimationFrame(() => document.querySelector<HTMLElement>('.ds-pm-win [aria-haspopup="dialog"]')?.focus());
    setHistory(false);
    setViewing(latest);
    setConfirm(false);
  };
  // 换了正在看的版本，没发出去的草稿作废（它是落在原来那一版上的）
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只在版本变时清
  useEffect(() => {
    setDraft(null);
  }, [viewing]);
  const at = (e: MouseEvent<HTMLDivElement>) => {
    const r = docin.current?.getBoundingClientRect();
    const k = (docin.current?.offsetWidth ?? 1) / (r?.width || 1);
    return r ? { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k } : null;
  };
  const place = (e: MouseEvent<HTMLDivElement>) => {
    if (!commenting || draft) return;
    if ((e.target as HTMLElement).closest(".ds-n-cbox")) return;
    const xy = at(e);
    setDraft(xy ? { ...xy, v: viewing } : null);
    setGhost(null);
  };

  const v = VERS.find((x) => x.n === viewing) ?? (VERS[0] as Ver);
  const prev = VERS.find((x) => x.n === viewing - 1);
  const old = viewing !== latest;
  const diff = (history || old) && marks && prev;
  const line = (k: keyof typeof LABEL) => {
    const a = prev?.lines[k];
    const b = v.lines[k];
    const changed = diff && a !== b;
    return (
      <li key={k} className={changed ? "ds-ph-chg" : undefined}>
        <strong>{LABEL[k]}</strong>：
        {changed ? (
          <>
            <del>{a}</del> <ins>{b}</ins>
          </>
        ) : (
          b
        )}
      </li>
    );
  };

  return (
    <div className="ds-pm-wb" data-pattern="workbench">
      <ProjectHead
        tier={tier}
        compact={compact}
        openDrawer={openDrawer}
        viewing={viewing}
        latest={latest}
        history={history}
        onHistory={() => {
          if (history) closeHistory();
          else {
            // 变更历史和滑出的批准栏占同一个位置，开一个就收另一个
            setSide("none");
            // 手机上历史铺满作品区，打开时退出评论模式、丢掉没落下的标记
            if (tier === "手机") {
              setCommenting(false);
              setDraft(null);
              setGhost(null);
            }
            setHistory(true);
          }
        }}
        commenting={commenting}
        onComment={toggleComment}
        open={open}
        bump={bump}
        onBumped={() => setBump(false)}
        side={side}
        setSide={setSide}
        onContext={onContext}
        onCloseHistory={() => {
          // 去批准栏只是腾位置：收起历史，正在看的那一版留着
          setHistory(false);
          setConfirm(false);
        }}
      />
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
        <main className="ds-n-panel ds-pm-p doc" data-skel="作品">
          {old || history ? (
            <div className="ds-ph-viewbar">
              <span className="ds-ph-viewbar-t">
                <b>{old ? `正在看第 ${v.n} 版` : `第 ${v.n} 版 · 最新`}</b>
                <span className="muted">{old ? " · 只读" : ""}</span>
              </span>
              <span className="ds-pm-grow" />
              {prev ? (
                <label className="choice sm">
                  <input
                    type="checkbox"
                    role="switch"
                    className="switch"
                    checked={marks}
                    onChange={(e) => setMarks(e.target.checked)}
                  />
                  显示改动
                </label>
              ) : null}
              {old ? (
                <>
                  <button
                    type="button"
                    className="btn ghost sm"
                    onClick={() => {
                      setViewing(latest);
                      setConfirm(false);
                    }}
                  >
                    回到最新
                  </button>
                  <button type="button" className="btn ghost sm" onClick={() => setConfirm(true)}>
                    恢复到这一版
                  </button>
                </>
              ) : null}
              {old && confirm ? (
                <div className="ds-ph-confirm">
                  <span>最新会指向第 {v.n} 版，第 {latest} 版仍然保留，随时能切回去。</span>
                  <button type="button" className="btn ghost sm" onClick={() => setConfirm(false)}>
                    取消
                  </button>
                  <button
                    type="button"
                    className="btn sm"
                    onClick={() => {
                      setRestored({ to: v.n, from: latest });
                      setLatest(v.n);
                      setConfirm(false);
                    }}
                  >
                    确认恢复
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: 评论模式下点正文落标记；键盘用户用划选后的「提意见」 */}
          <div
            ref={docin}
            className={commenting ? "ds-pm-doc ds-ph-doc is-commenting" : "ds-pm-doc ds-ph-doc"}
            onClick={place}
            onMouseMove={(e) => (commenting && !draft ? setGhost(at(e)) : null)}
            onMouseLeave={() => setGhost(null)}
          >
            <div className="ds-n-mark">
              <i>2</i>文案 · <b>待评审</b>
            </div>
            <h2>海报文案</h2>
            <p className="ds-pm-docinfo">
              {v.who} · {v.day} {v.when} · 第 {v.n} 版{old ? " · 只读" : ""}
            </p>
            <h3>想要的感觉</h3>
            <p>
              安静、不催促。像周末午后路过阅览室
              <span className="ds-pm-pinat">
                <span className="ds-n-pin open">1</span>
              </span>
              ，看见有人在窗边读书，于是也想坐下来。画面留白多，字少。
            </p>
            <h3>三段文案</h3>
            <ul>{(["main", "sub", "act"] as const).map(line)}</ul>
            {pins
              .filter((p) => p.v === viewing)
              .map((p) => (
                <span
                  key={p.n}
                  className="ds-n-pin open"
                  style={{ left: `${p.fx * 100}%`, top: p.y }}
                >
                  {p.n + 2}
                </span>
              ))}
            {ghost ? <span className="ds-n-pin draft ds-ph-ghost" style={{ left: ghost.x, top: ghost.y }} /> : null}
            {draft ? (
              <>
                <span className="ds-n-pin draft" style={{ left: draft.x, top: draft.y }}>
                  {open + 1}
                </span>
                <div
                  className="ds-n-cbox"
                  style={{
                    left: Math.max(8, Math.min(draft.x + 10, (docin.current?.clientWidth ?? 600) - 272)),
                    // 落在纸的下沿时评论框翻到标记上方，不被裁掉
                    top:
                      draft.y + 8 + 150 > (docin.current?.clientHeight ?? 0) ? Math.max(8, draft.y - 158) : draft.y + 8,
                  }}
                >
                  <small>
                    第 {open + 1} 条意见 · 落在第 {draft.v} 版
                  </small>
                  <textarea aria-label="意见" placeholder="说说这里哪里要改" defaultValue="副标题的时间写具体一点？" />
                  <div className="ds-n-cbox-acts">
                    <button type="button" className="btn sm" onClick={() => setDraft(null)}>
                      取消
                    </button>
                    <button
                      type="button"
                      className="btn sm primary"
                      onClick={() => {
                        const w = docin.current?.clientWidth || 1;
                        setPins((ps) => [...ps, { fx: draft.x / w, y: draft.y, n: ps.length + 1, v: draft.v }]);
                        setDraft(null);
                        setCommenting(false);
                        setBump(true);
                      }}
                    >
                      发布
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </main>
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
        {history ? (
          <section ref={hist} className="ds-ph-history" role="dialog" aria-label="变更历史" tabIndex={-1}>
            <div className="ds-ph-history-h">
              <b>变更历史</b>
              <span className="muted">3 版</span>
              <span className="ds-pm-grow" />
              <button type="button" className="iconbtn" aria-label="关闭" onClick={closeHistory}>
                <X aria-hidden="true" />
              </button>
            </div>
            <div className="ds-ph-history-list">
              {restored ? (
                <p className="ds-ph-event">
                  你把最新恢复到第 {restored.to} 版（之前是第 {restored.from} 版）· 刚刚
                </p>
              ) : null}
              {VERS.map((x, i) => (
                <div key={x.n}>
                  {i === 0 || VERS[i - 1]?.day !== x.day ? <p className="ds-ph-day">{x.day}</p> : null}
                  <button
                    type="button"
                    className="ds-ph-vrow"
                    aria-current={viewing === x.n}
                    onClick={() => {
                      setViewing(x.n);
                      setConfirm(false);
                    }}
                  >
                    <span className="l1">
                      <b>第 {x.n} 版</b>
                      {latest === x.n ? <span className="ds-n-state ok">最新</span> : null}
                      <span className="ds-pm-grow" />
                      <time>{x.when}</time>
                    </span>
                    {x.name ? <span className="nm">{x.name}</span> : null}
                    <span className="who">
                      <Avatar id={x.agent ? "rondo" : "u-lin"} name={x.who} agent={x.agent} size="sm" />
                      {x.who} · {x.note}
                    </span>
                    {x.plus || x.minus ? (
                      <span className="delta">
                        <span className="p">+{x.plus} 行</span>
                        <span className="m">−{x.minus} 行</span>
                      </span>
                    ) : (
                      <span className="delta muted">最早的一版</span>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </section>
        ) : null}
        {side !== "none" ? (
          <button type="button" className="ds-pm-scrim in-panels" aria-label="收起" onClick={() => setSide("none")} />
        ) : null}
      </div>
      <nav className="ds-pm-tabbar" aria-label="面板">
        {(
          [
            ["flow", "流程"],
            ["doc", "作品"],
            ["right", "批准"],
          ] as const
        ).map(([k, t]) => (
          <button
            key={k}
            type="button"
            aria-pressed={tab === k}
            onClick={() => {
              // 手机上变更历史铺满作品区，切 tab 先收起它（正在看的那一版保留）
              setHistory(false);
              setConfirm(false);
              setTab(k);
            }}
          >
            {t}
          </button>
        ))}
      </nav>
    </div>
  );
}

/* ---------- Context 页：集合页骨架，面包屑带回项目 ---------- */

function ContextPage({ compact, openDrawer, onBack }: { compact: boolean; openDrawer: () => void; onBack: () => void }) {
  const [menu, setMenu] = useState(false);
  const arts = ARTS.filter((a) => a.folder === "p1");
  return (
    <div className="ds-pm-page" data-pattern="collection">
      <div className="ds-pm-col">
        <PageHead
          menu={<MenuBtn show={compact} onClick={openDrawer} />}
          crumbs={[{ label: "海报工坊" }, { label: "春季读书会海报", onClick: onBack }]}
          title="Context"
          desc="这个项目的产物、文件和记忆。Agent 每个回合都读得到。"
          actions={
            <>
              <button type="button" className="btn primary ds-pm-primary">
                <Upload size={16} aria-hidden="true" />
                <span className="ds-pm-primary-t">添加文件</span>
              </button>
              <span className="ds-pm-more">
                <button
                  type="button"
                  className="iconbtn"
                  aria-label="更多"
                  aria-haspopup="menu"
                  aria-expanded={menu}
                  onClick={() => setMenu((v) => !v)}
                >
                  <Ellipsis aria-hidden="true" />
                </button>
                {menu ? <MoreMenu items={moreItems("宽", "context")} onClose={() => setMenu(false)} /> : null}
              </span>
            </>
          }
        />
        <section className="ds-pm-sec">
          <div className="ds-pm-sechead">
            <h2>产物</h2>
          </div>
          <div className="ds-pm-grid">
            {arts.map((a) => (
              <div key={a.id} className="ds-pm-card">
                <FileCard a={a} onOpen={() => {}} />
              </div>
            ))}
          </div>
        </section>
        <section className="ds-pm-sec">
          <div className="ds-pm-sechead">
            <h2>文件与记忆</h2>
          </div>
          <div className="ds-ph-ctxrows">
            {[
              ["去年的海报.png", "林夏 · 11-18"],
              ["阅览室照片.jpg", "周屿 · 11-18"],
              ["主标题 7 字以内，语气安静", "记忆 · Rondo 每回合都读"],
            ].map(([t, m]) => (
              <div key={t} className="ds-ph-ctxrow">
                <FileText aria-hidden="true" />
                <b>{t}</b>
                <small>{m}</small>
              </div>
            ))}
          </div>
        </section>
        <p className="ds-ph-note">Context 页的内容由 Context 那一页设计，这里只看页头和怎么回到项目。</p>
      </div>
    </div>
  );
}

/* ---------- 页面 ---------- */

const VISIBLE: [string, string, string][] = [
  ["项目名", "面包屑最后一段，页面唯一的标题，截断，最少 96", "不收"],
  ["提意见", "当前产物区最右，页头唯一的墨色按钮，位置固定", "不收不挪；手机只留图标和数"],
  ["第 N 版", "当前产物区，透明底，点开变更历史", "窄档起不写产物名"],
  ["⋯", "最右", "不收"],
  ["工坊", "面包屑第一段，20 的底板加名字，点它回工坊", "中档只剩底板，手机去掉"],
  ["成员头像", "身份区末尾，最多 3 个加「+N」", "中档起收进 ⋯「成员 5」"],
  ["Context", "项目区，透明底，图标加字", "中档只剩图标，手机收进 ⋯"],
  ["等你批准", "布局里的批准面板被收起时出现，琥珀 chip，点开批准", "中档出现，手机由底部「批准」代替"],
  ["流程", "布局里的流程栏被收起时出现，图标按钮", "窄档出现，手机由底部「流程」代替"],
];
const FOLDED: [string, string][] = [
  ["手机评审页", "只在发给评审人之前看一眼"],
  ["单独打开这份产物", "要把一份产物单独发给别人时用"],
  ["复制项目链接", "偶尔用；以前是面包屑里一个看不出用途的小图标"],
  ["分支名", "开发者信息，多数人用不上；点一下复制"],
  ["项目设置", "建项目时设一次"],
];

export function ProjectHeaderPage() {
  const [width, setWidth] = useState<Width>(() =>
    typeof window !== "undefined" && window.innerWidth < 700 ? 390 : 1440,
  );
  const [page, setPage] = useState<Page>("project");
  const [skel, setSkel] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const paused = usePaused();
  const compact = width <= 860;
  const t = tierOf(width);
  const tier = t.tier as Tier;
  useEffect(() => {
    if (!compact) setDrawer(false);
  }, [compact]);
  return (
    <article className={`ds-article ds-wide ds-demo ds-pm ds-ph${skel ? " is-skel" : ""}${paused ? " is-still" : ""}`}>
      <Crumbs
        items={[
          { label: "Band Design", to: "/" },
          { label: "页面模式", to: "/patterns" },
        ]}
        current="项目页头"
      />
      <h1 className="ds-pagehead">
        项目页头<span className="ds-demo-draft">草案</span>
      </h1>
      <p className="ds-lede">
        工作台骨架里的项目页头，只用页面模式那一层拼：一行 48，身份、当前产物、项目三个区，按主区宽度分四档收。这一页补具体的东西：每样动作放外面还是「⋯」，提意见按下去以后怎样，「第 N 版」通到哪，从 Context 怎么回到项目。
      </p>

      <div className="ds-demo-bar ds-pm-bar">
        <Segmented
          label="页面"
          value={page}
          options={[
            { value: "project", label: "项目页" },
            { value: "context", label: "Context 页" },
          ]}
          onChange={setPage}
        />
        <Segmented
          label="窗口宽度"
          value={`${width}` as `${Width}`}
          options={WIDTHS}
          onChange={(v) => setWidth(Number(v) as Width)}
        />
        <label className="choice">
          <input type="checkbox" className="checkbox" checked={skel} onChange={(e) => setSkel(e.target.checked)} />
          标出骨架
        </label>
        <span className="ds-demo-grow" />
        <span className="ds-pm-readout">
          主区 {t.main}px · <b>{t.tier}</b>档
        </span>
      </div>
      <Stage width={width}>
        {/* 侧栏里只有项目那一行在这页有去处：点它回到项目页 */}
        <Shell
          width={width}
          pattern="workbench"
          setPattern={(p) => p === "workbench" && setPage("project")}
          drawer={drawer}
          setDrawer={setDrawer}
        >
          {/* 去 Context 时工作台不卸载，回来还停在刚才那一版、意见都在 */}
          <div className="ds-ph-keep" hidden={page !== "project"}>
            <Workbench
              active={page === "project"}
              tier={tier}
              compact={compact}
              openDrawer={() => setDrawer(true)}
              onContext={() => setPage("context")}
            />
          </div>
          {page === "context" ? (
            <ContextPage compact={compact} openDrawer={() => setDrawer(true)} onBack={() => setPage("project")} />
          ) : null}
        </Shell>
      </Stage>
      <p className="ds-pm-hint">
        {page === "project"
          ? "点「提意见」或按 C，在正文上点一下落标记；点「第 3 版」看变更历史，选第 2 版看改动；点「⋯」看收进去的东西；点「Context」进去，再点面包屑里的项目名回来。窗口里的侧栏只演示外壳，这一页只有项目那一行能点。"
          : "Context 是集合页骨架：面包屑「海报工坊 › 春季读书会海报」，点项目名回到项目，回来时还在刚才那份产物上。390 宽时面包屑只剩「‹ 春季读书会海报」。"}
      </p>

      <div className="ds-pm-two">
        <section>
          <h2 className="ds-pm-h2">放在外面</h2>
          <table className="ds-pm-table">
            <thead>
              <tr>
                <th>东西</th>
                <th>放在</th>
                <th>窄的时候</th>
              </tr>
            </thead>
            <tbody>
              {VISIBLE.map((r) => (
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
        <section>
          <h2 className="ds-pm-h2">一直在「⋯」里</h2>
          <table className="ds-pm-table">
            <thead>
              <tr>
                <th>东西</th>
                <th>为什么不放外面</th>
              </tr>
            </thead>
            <tbody>
              {FOLDED.map((r) => (
                <tr key={r[0]}>
                  <td>
                    <b>{r[0]}</b>
                  </td>
                  <td>{r[1]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="ds-pm-note">
            判据：每次进项目都要看或要点的放外面，一周用不了几次的进「⋯」。被档位收起的东西排在「⋯」最上面，顺序和它在页头里的顺序一样。提醒不进页头，进下面的提醒带。
          </p>
        </section>
      </div>

      <h2 className="ds-pm-h2">提意见</h2>
      <p className="ds-pm-lead">
        原则 2：提意见是全局交互，固定在当前产物区最右，任何宽度不收不挪。它用现成的 <code>.btn.primary</code>，靠「页头里唯一的墨色按钮」突出；没处理的意见数用 <code>.badge.warn</code>，和正文里待处理的意见标记同一个琥珀色。
      </p>
      <ul className="ds-pm-bullets">
        <li>
          <b>按下去</b>：进评论模式，按钮退成透明底的「完成」加 <span className="kbd">Esc</span>。墨色让给正文里正在落的标记，按钮这时只是出口，一页仍然只有一个墨色的东西。
        </li>
        <li>
          <b>在正文上</b>：鼠标跟着一个半透明的草稿标记，点一下落下，评论框贴着标记弹出；发布后标记变琥珀，按钮回到墨色，数字从下面滚进来一拍。
        </li>
        <li>
          <b>键盘</b>：C 进出评论模式，Esc 依次关评论框、退出评论模式、关变更历史。提示里写着快捷键。
        </li>
        <li>
          <b>看旧版本时</b>：照常能提，意见钉在正在看的那一版上，评论框里写明「落在第 N 版」。
        </li>
        <li>
          <b>没权限</b>：不画这个按钮，位置留给左边的东西。
        </li>
      </ul>

      <h2 className="ds-pm-h2">第 N 版 → 变更历史</h2>
      <p className="ds-pm-lead">
        原来页头里的版本下拉和「对比」合成一个透明底按钮「海报文案 · 第 3 版」。点开是一张从右边浮起的变更历史，按天分组，每行写谁、备注、改了几行。点一版，正文就在原处换成那一版、只读，默认标出它比上一版改了什么；顶上一条写清正在看哪一版，可以回到最新或恢复到这一版。恢复只移动最新指针，不新建版本，之后的版本都还在。这是 Quiet.md、飞书、Google Docs 同一个做法，也是原则 2「看旧版就在正文里看」。
      </p>
    </article>
  );
}
