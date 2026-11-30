/**
 * 组件总览：按类分组的卡片墙。每张卡里是这个组件的第一个示例（真组件，缩小画在卡里），整张卡是链接。
 * 顶上一排分组筛选与搜索（按中文名、英文名、一句话），⌘K 是同一份数据的命令面板。
 * 卡里的组件只是缩略图：设 inert，不进 Tab 顺序、不抢点击（链接里不能套可交互元素）。
 * 卡片墙下面是覆盖与缺口表（gap-table）：对照参考站的全清单，能按分组与状态筛，数据见 gaps.ts。
 */
import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from "react";
import { LISTED, matches } from "../docs";
import { type GapTableRow, gapTable } from "../gap-table";
import { GAP_GROUPS } from "../gaps";
import { Live } from "../live";
import { GROUPS } from "../registry";
import { href } from "../routes";

export function ComponentsOverview() {
  const [group, setGroup] = useState<string>("all");
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const k = q.trim().toLowerCase();
    return LISTED.filter(
      ({ entry, doc }) => (group === "all" || entry.group.id === group) && matches(entry, doc, q),
    );
  }, [group, q]);
  return (
    <article className="ds-article ds-wide">
      <header className="ds-overhead">
        <h1>组件</h1>
        <p className="ds-lede">
          Band 的界面零件：插件、工坊、宿主共用一套。每个都能点开看活的示例、状态、API
          和代码；写插件的 agent 用每页的「复制给 agent」，或读{" "}
          <a href={href("/components.json")}>components.json</a>。
        </p>
      </header>
      <div className="ds-filterbar">
        {/* biome-ignore lint/a11y/useSemanticElements: 一组切换按钮，不是表单 */}
        <div className="seg" role="group" aria-label="按分组看">
          <button type="button" aria-pressed={group === "all"} onClick={() => setGroup("all")}>
            全部
          </button>
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              aria-pressed={group === g.id}
              onClick={() => setGroup(g.id)}
            >
              {g.zh}
            </button>
          ))}
        </div>
        <input
          className="field ds-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="按名字或用途找，比如 输入、Avatar"
          aria-label="搜索组件"
        />
      </div>
      {GROUPS.map((g) => {
        const items = shown.filter((x) => x.entry.group.id === g.id);
        if (items.length === 0) return null;
        return (
          <section key={g.id} className="ds-group" aria-labelledby={`g-${g.id}`}>
            <h2 id={`g-${g.id}`}>{g.zh}</h2>
            <div className="ds-cards">
              {items.map(({ entry, doc }) => {
                const ex = doc.examples[0];
                return (
                  // 卡片是容器、链接拉满整卡：缩略图里的活示例可能自带链接（Markdown），链接里不能再套链接
                  <div key={entry.slug} className="ds-card ds-card-stretch">
                    <Thumb>
                      {ex ? (
                        <Live
                          example={ex.kind === "html" ? { ...ex, rows: ex.rows.slice(0, 3) } : ex}
                          captions={false}
                        />
                      ) : null}
                    </Thumb>
                    <div className="ds-cardtext">
                      <span className="ds-cardname">
                        <a className="ds-card-link" href={href(`/components/${entry.slug}`)}>
                          {doc.title}
                        </a>
                        {entry.name !== doc.title ? <code>{entry.name}</code> : null}
                      </span>
                      <span className="ds-cardsum">{doc.summary}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      {shown.length === 0 ? (
        <p className="ds-muted">没有叫「{q}」的组件。试试英文名，或按 ⌘K。</p>
      ) : null}
      <GapSection />
    </article>
  );
}

const GAP_STATUS_ZH = { page: "有页面", planned: "计划", skip: "不做" } as const;
const GAP_STATUSES = [
  ["all", "全部"],
  ["page", "有页面"],
  ["planned", "计划"],
  ["skip", "不做"],
] as const;
/** 表默认只铺开前几行：全表近两百行，一屏铺完就把上面的卡片墙推出视口了。 */
const GAP_ROWS_SHOWN = 30;

/** 覆盖与缺口：卡片墙下面一块可筛的表，要一眼能比。 */
function GapSection() {
  const [status, setStatus] = useState<(typeof GAP_STATUSES)[number][0]>("all");
  const [group, setGroup] = useState("all");
  const [open, setOpen] = useState(false);
  const rows = useMemo(() => gapTable(), []);
  const groups = useMemo(() => GAP_GROUPS, []);
  const groupZh = useMemo(() => new Map(GAP_GROUPS.map((g) => [g.id, g.zh])), []);
  const counts = useMemo(() => {
    const c = { page: 0, planned: 0, skip: 0 };
    for (const r of rows) c[r.status] += 1;
    return c;
  }, [rows]);
  const filtered = rows.filter(
    (r) => (status === "all" || r.status === status) && (group === "all" || r.groupId === group),
  );
  const shown = open ? filtered : filtered.slice(0, GAP_ROWS_SHOWN);
  return (
    <section className="ds-gaps" aria-labelledby="gaps">
      <h2 id="gaps">覆盖与缺口</h2>
      <p className="ds-gapsum">
        对照参考站的全清单共 {rows.length} 项：有页面 {counts.page} / 计划 {counts.planned} / 不做{" "}
        {counts.skip}。有页面 = 站点上已有这一页（点名字进页）；计划 =
        规划里排了批次，批次列同时标在已有页面的行上，表示还要补的活；不做 = 按 Band
        的场景明确不做。
      </p>
      <div className="ds-filterbar">
        {/* biome-ignore lint/a11y/useSemanticElements: 一组切换按钮，不是表单 */}
        <div className="seg" role="group" aria-label="按状态看">
          {GAP_STATUSES.map(([v, zh]) => (
            <button key={v} type="button" aria-pressed={status === v} onClick={() => setStatus(v)}>
              {zh}
            </button>
          ))}
        </div>
        <select
          className="field ds-gapgroup"
          value={group}
          onChange={(e) => setGroup(e.target.value)}
          aria-label="按分组看"
        >
          <option value="all">全部分组</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.zh}
            </option>
          ))}
        </select>
      </div>
      <div className="ds-tablewrap ds-gaptable">
        <table className="ds-table">
          <thead>
            <tr>
              <th scope="col">组件</th>
              <th scope="col">分组</th>
              <th scope="col">状态</th>
              <th scope="col">批次</th>
              <th scope="col">ui-sdk</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r: GapTableRow) => (
              <tr key={r.name}>
                <td>{r.href ? <a href={href(r.href)}>{r.name}</a> : r.name}</td>
                <td>{groupZh.get(r.groupId) ?? r.groupId}</td>
                <td>
                  <span className={`ds-gapstat ds-gapstat-${r.status}`}>
                    {GAP_STATUS_ZH[r.status]}
                  </span>
                </td>
                <td>{r.batch ?? "—"}</td>
                <td>{r.uiSdk ? <code>{r.uiSdk}</code> : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length > GAP_ROWS_SHOWN ? (
        <button type="button" className="btn ds-gapmore" onClick={() => setOpen((v) => !v)}>
          {open ? "收起" : `显示全部 ${filtered.length} 行`}
        </button>
      ) : null}
    </section>
  );
}

/** 卡片里的缩略：真组件按原尺寸画，再整体缩到放得下（不放大），大件（发送框、意见卡）不被裁掉。 */
function Thumb({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const b = box.current;
    const i = inner.current;
    if (!b || !i) return;
    const fit = () => {
      const pad = 32;
      const s = Math.min(
        1,
        (b.clientWidth - pad) / Math.max(1, i.scrollWidth),
        (b.clientHeight - pad) / Math.max(1, i.scrollHeight),
      );
      setScale(Math.max(0.15, Math.round(s * 100) / 100));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(b);
    ro.observe(i);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="ds-thumb" ref={box} inert>
      <div className="ds-thumb-inner" ref={inner} style={{ transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}
