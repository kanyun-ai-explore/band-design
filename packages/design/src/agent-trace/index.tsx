import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { FailedDisc } from "../band-icons";
import { Icon } from "../icon";
import { useElapsed } from "../status/clock";
/**
 * AgentTrace：一回合的竖向轨迹（做完的步骤、正在做的一步与流水、上一回合的结果、交付后还在等的门禁）。
 *
 * 视图模型 `trailOf`（`trail.ts`，纯函数）把 `TurnState` 已有的 `steps` / `step` / `log` / `activity` / `usualMs`
 * 与调用方给的思考折成一条轨迹；这里只管把它画出来。只由 props 决定画什么：数据（`turn`、`thinking`）、
 * 名字（`name` / `stageName`）、已用毫秒（`elapsed`）都由调用方传进来，不读 ctx、不发请求
 * （`./components` 的前提，`components.test.ts` 守着）。
 *
 * 思考（`thinking`）：一段一行，收着时只写时长，点开才看原文。正文的读、续页、重试、复制都经 `thinkingActions`
 * 交回调用方——组件不取数、不存正文；点开时调 `open`，收起或卸下时调 `close`（退订、丢分页）。不给 `thinking`
 * 时轨迹与没有思考的版本逐像素相同（设置里关闭、发起人没收集、模型没思考都是不给）。
 *
 * 停止与重试不在这里：那是锁定插件 turn-bar 的按钮，轨迹只写状态与「去哪里点」。
 * 样式随本模块注入，类名带 `band-plugin-react-` 前缀，颜色只用 Band Design token。
 * 组件只画轨迹本身，不滚动、不带外层留白：滚动与 padding 由容器给（插件的 `.band-turn-trace`、设计站的舞台）。
 */
import type { TurnState } from "../types";
import "./agent-trace.css";
import {
  type ThinkingActions,
  type ThinkingSegment,
  type ThinkingView,
  thinkingChars,
  thinkingTime,
  thoughtOf,
} from "./thinking";
import { type ThinkRow, type TraceItem, trailOf } from "./trail";

export { LOG_TAIL, trailOf } from "./trail";
export type {
  Mark,
  SubItem,
  ThinkEntry,
  ThinkGroup,
  ThinkRow,
  TraceItem,
  Trail,
  TrailOpts,
} from "./trail";
export type {
  ThinkingActions,
  ThinkingSegment,
  ThinkingState,
  ThinkingView,
  ThoughtView,
} from "./thinking";

/** props 表用得到的名字：视图模型与类型一并从子路径导出，`AgentTrace` 只认它收到的 props。 */
export interface AgentTraceProps {
  /** `ctx.turns.state()` 读回来的回合状态：`current` 在跑、否则画 `last`；两者都没有画 `empty`。 */
  turn: TurnState;
  /** 已用毫秒；宿主没给 `startedAt` 时传 null（头部与当前步不写已用）。 */
  elapsed: number | null;
  /** agent / 成员 id → 显示名（如 `memberName(members, id)`）。 */
  name: (id: string) => string;
  /** 阶段 id → 显示名（门禁那一行写等的是哪个阶段）。 */
  stageName: (id: string) => string;
  /** 此刻在等批准的门禁阶段（已交付、还没批）；没有就不画那一行。 */
  gate?: string;
  /** `gate` 是流程的最后一个阶段（批准后就定稿）；不给按「还有下一阶段」写。 */
  gateFinal?: boolean;
  /** 一次回合都没跑过时画的东西（空态说明由调用方给）；不给就什么都不画。 */
  empty?: ReactNode;
  /** 这一回合的思考；不给时轨迹与没有思考的版本逐像素相同。 */
  thinking?: ThinkingView;
  /** 思考正文的读、续页、重试、复制：组件只回报动作，不自己取数、不存正文。 */
  thinkingActions?: ThinkingActions;
}

export function AgentTrace({
  turn,
  elapsed,
  name,
  stageName,
  gate,
  gateFinal,
  empty,
  thinking,
  thinkingActions,
}: AgentTraceProps) {
  const [subsOpen, setSubsOpen] = useState(true);
  const [allLog, setAllLog] = useState(false);
  const identity = turn.current
    ? `current:${turn.current.changeRequestId}:${turn.current.number}`
    : `last:${turn.last?.number ?? ""}:${turn.last?.at ?? ""}`;
  const [expanded, setExpanded] = useState<{
    identity: string;
    group: boolean;
    segments: readonly number[];
  }>({ identity, group: false, segments: [] });
  // 在渲染时按回合隔离，不等 effect 清理，防止新段在未点击时就挂载正文。
  const openThink = expanded.identity === identity ? expanded.segments : [];
  const groupOpen = expanded.identity === identity && expanded.group;
  const hasThinking = (thinking?.segments.length ?? 0) > 0;
  useEffect(() => {
    setExpanded((previous) =>
      previous.identity !== identity ||
      (!hasThinking && (previous.group || previous.segments.length))
        ? { identity, group: false, segments: [] }
        : previous,
    );
  }, [hasThinking, identity]);
  const uid = useId();
  const trail = trailOf(turn, {
    elapsed,
    subsOpen,
    allLog,
    name,
    stageName,
    ...(gate ? { gate } : {}),
    ...(gate && gateFinal ? { gateFinal } : {}),
    ...(thinking ? { thinking } : {}),
  });
  if (!trail) return <>{empty}</>;

  const toggleThink = (seq: number) =>
    setExpanded((previous) => {
      const segments = previous.identity === identity ? previous.segments : [];
      return {
        identity,
        group: previous.identity === identity && previous.group,
        segments: segments.includes(seq) ? segments.filter((x) => x !== seq) : [...segments, seq],
      };
    });
  const think: ThinkCtx = {
    open: openThink,
    toggle: toggleThink,
    actions: thinkingActions,
    id: (seq: number) => `${uid}-th-${seq}`,
  };
  const group: GroupCtx = {
    open: groupOpen,
    toggle: () =>
      setExpanded((previous) => ({
        identity,
        group: !groupOpen,
        segments: previous.identity === identity ? previous.segments : [],
      })),
    id: `${uid}-th-all`,
  };

  return (
    <div className="band-plugin-react-trace">
      <div className="band-plugin-react-trace-head">
        <span className="band-plugin-react-trace-head-title">{trail.title}</span>
        {trail.side && <span className="band-plugin-react-trace-count">{trail.side}</span>}
      </div>
      <ol className="band-plugin-react-trace-list">
        {trail.items.map((item) => (
          <Row
            key={item.key}
            item={item}
            subsId={`${uid}-subs`}
            onToggle={() => setSubsOpen(!subsOpen)}
            think={think}
            group={group}
          />
        ))}
      </ol>
      {trail.banner && (
        <p className="band-plugin-react-trace-banner">
          <b>{trail.banner.lead}</b>
          <span>{trail.banner.text}</span>
        </p>
      )}
      {trail.log && (
        <button
          type="button"
          className="btn ghost sm band-plugin-react-trace-more"
          aria-expanded={trail.log.open}
          onClick={() => setAllLog(!allLog)}
        >
          {trail.log.open ? "只看最近几行" : `看全部 ${trail.log.count} 行`}
        </button>
      )}
    </div>
  );
}

/** 思考的展开态与回调：整条轨迹共用一份（每段的展开与否按段号记）。 */
interface ThinkCtx {
  open: readonly number[];
  toggle: (seq: number) => void;
  actions: ThinkingActions | undefined;
  id: (seq: number) => string;
}

/** 已结束回合的思考汇总：一个开关，展开后逐段列出。 */
interface GroupCtx {
  open: boolean;
  toggle: () => void;
  id: string;
}

/** 还没开始 / 已停下的一步：标题写灰，和做完的、正在做的分开。 */
const isPending = (item: TraceItem) => item.mark === "next" || item.mark === "stopped";

/** 这一条里有没有展开着的思考：有的话整条让到右缘，「已用」只占标题那一行（390 宽正文才排得下）。 */
function hasOpenThink(think: ThinkCtx, item: TraceItem, group: GroupCtx): boolean {
  const rows: ThinkRow[] = [
    ...(item.thoughts ?? []).map((entry) => entry.row),
    ...(item.think ? [item.think] : []),
    ...(group.open ? (item.thinkingGroup?.rows ?? []) : []),
  ];
  return rows.some((row) => think.open.includes(row.segment.seq));
}

/** 这一条下面有没有流水（含思考）：收起 / 展开那一步的按钮据此决定 aria-expanded 与 ▾▸。 */
const flowOpen = (item: TraceItem) => item.subs !== undefined || item.thoughts !== undefined;

function Row({
  item,
  subsId,
  onToggle,
  think,
  group,
}: {
  item: TraceItem;
  subsId: string;
  onToggle: () => void;
  think: ThinkCtx;
  group: GroupCtx;
}) {
  const expanded = hasOpenThink(think, item, group);
  return (
    <li
      className="band-plugin-react-trace-step"
      data-state={item.mark}
      {...(expanded ? { "data-thought": "" } : {})}
    >
      <span
        className="band-plugin-react-trace-mark"
        data-mark={item.mark}
        data-quiet={item.quiet ? "" : undefined}
        aria-hidden="true"
      >
        {/* 失败画 band-icons 的实心圆标（和状态符号同一笔），其余圆点靠样式区分 */}
        {item.mark === "failed" ? <Icon icon={FailedDisc} /> : null}
      </span>
      <div className="band-plugin-react-trace-main">
        {item.think ? (
          <ThinkLine row={item.think} think={think} bare />
        ) : item.canExpand ? (
          // 只有「正在做」那一步能收起 / 展开流水（样张：「轨迹不是一个可聚焦的大块」）
          <button
            type="button"
            className="band-plugin-react-trace-toggle"
            aria-expanded={flowOpen(item)}
            {...(flowOpen(item) ? { "aria-controls": subsId } : {})}
            onClick={onToggle}
          >
            <span className="band-plugin-react-trace-step-title">{item.title}</span>
            <span className="band-plugin-react-trace-caret" aria-hidden="true">
              {flowOpen(item) ? "▾" : "▸"}
            </span>
          </button>
        ) : (
          <span
            className="band-plugin-react-trace-step-title"
            data-pending={isPending(item) || undefined}
          >
            {item.title}
            {item.badge && (
              <span className="chip plain band-plugin-react-trace-badge">{item.badge}</span>
            )}
          </span>
        )}
        {item.state && <span className="sr-only">{item.state}</span>}
        {item.detail && (
          <span
            className={`band-plugin-react-trace-detail${item.detailTone === "bad" ? " bad" : ""}`}
          >
            {item.detail}
          </span>
        )}
        {item.meta && <span className="band-plugin-react-trace-detail">{item.meta}</span>}
        {(item.subs || item.thoughts) && (
          <span className="band-plugin-react-trace-subs" id={subsId}>
            <Flow subs={item.subs} thoughts={item.thoughts} think={think} />
          </span>
        )}
        {item.thinkingGroup && (
          <span className="band-plugin-react-trace-segs">
            <span className="band-plugin-react-trace-sub">
              <span className="band-plugin-react-trace-dot" aria-hidden="true" />
              <button
                type="button"
                className="band-plugin-react-trace-think"
                aria-expanded={group.open}
                aria-controls={group.open ? group.id : undefined}
                onClick={group.toggle}
              >
                <span>
                  {item.thinkingGroup.lead}
                  {item.thinkingGroup.time !== undefined && (
                    <span className="band-plugin-react-trace-think-time">
                      {item.thinkingGroup.time}
                    </span>
                  )}
                </span>
                <span className="band-plugin-react-trace-caret" aria-hidden="true">
                  ▾
                </span>
              </button>
            </span>
            {group.open && (
              <span className="band-plugin-react-trace-segs" id={group.id} data-nested="">
                {item.thinkingGroup.rows.map((row) => (
                  <ThinkLine key={row.segment.seq} row={row} think={think} />
                ))}
              </span>
            )}
          </span>
        )}
      </div>
      {item.side && (
        // 每秒都变：不进读屏的实时播报
        <span className="band-plugin-react-trace-side" aria-hidden="true">
          {item.side}
        </span>
      )}
    </li>
  );
}

/**
 * 流水与思考按位置并排：思考也是一行流水，排在它发生的位置（`after` 是插在第几条流水之后）。
 * 没有思考时与原来的流水逐行相同（不多包一层，样式与像素都不变）。
 */
function Flow({
  subs,
  thoughts,
  think,
}: {
  subs: TraceItem["subs"];
  thoughts: TraceItem["thoughts"];
  think: ThinkCtx;
}) {
  const lines = subs ?? [];

  const line = (sub: NonNullable<TraceItem["subs"]>[number], key: string) => (
    <span key={key} className="band-plugin-react-trace-sub" data-now={sub.now ? "" : undefined}>
      <span
        className="band-plugin-react-trace-dot"
        data-now={sub.now ? "" : undefined}
        aria-hidden="true"
      />
      <span>{sub.text}</span>
    </span>
  );

  if (!thoughts || thoughts.length === 0) {
    return <>{lines.map((sub, i) => line(sub, `sub-${i}`))}</>;
  }
  // 平着插入，不多包一层（仅次于同一格网里的行与 3px 间距对两种行一视同仁）
  const out: ReactNode[] = [];
  for (let i = 0; i <= lines.length; i++) {
    for (const entry of thoughts) {
      if (entry.after !== i) continue;
      out.push(<ThinkLine key={`think-${entry.row.segment.seq}`} row={entry.row} think={think} />);
    }
    const sub = lines[i];
    if (sub) out.push(line(sub, `sub-${i}`));
  }
  return <>{out}</>;
}

/**
 * 一行思考：收着时只有按钮，点开才是正文块（正文点开前不在 DOM 里）。
 * `bare` 是不带小点和缩进的版本（这一行本身就是整条轨迹的一项，圆点在左边）。
 */
function ThinkLine({ row, think, bare }: { row: ThinkRow; think: ThinkCtx; bare?: boolean }) {
  const segment = row.segment;
  const live = segment.state === "live";
  const open = think.open.includes(segment.seq);
  const button = (
    <button
      type="button"
      className="band-plugin-react-trace-think"
      aria-expanded={open}
      aria-controls={open ? think.id(segment.seq) : undefined}
      onClick={() => think.toggle(segment.seq)}
    >
      <span>
        {row.lead}
        {row.time !== undefined ? (
          <span className="band-plugin-react-trace-think-time">{row.time}</span>
        ) : live ? (
          <LiveTime segment={segment} />
        ) : null}
      </span>
      <span className="band-plugin-react-trace-caret" aria-hidden="true">
        ▾
      </span>
    </button>
  );
  return (
    <>
      {bare ? (
        button
      ) : (
        <span className="band-plugin-react-trace-sub" data-now={live ? "" : undefined}>
          <span
            className="band-plugin-react-trace-dot"
            data-now={live ? "" : undefined}
            aria-hidden="true"
          />
          {button}
        </span>
      )}
      {open && (
        <ThoughtBlock row={row} id={think.id(segment.seq)} actions={think.actions} bare={bare} />
      )}
    </>
  );
}

/** 正在想的那一段：秒数按页面共用的表走。 */
function LiveTime({ segment }: { segment: ThinkingSegment }) {
  const ms = useElapsed(segment.startedAt);
  return <span className="band-plugin-react-trace-think-time">{thinkingTime(ms ?? 0)}</span>;
}

/**
 * 展开后的正文块：一段正文、或一句说明，底部是「显示全部」「复制」「重试」。
 * 挂上即调 `open`（读正文；正在想的段同时订阅），卸下即调 `close`（退订、丢掉没读完的分页）——
 * 收起这一步、收起汇总、整个轨迹卸下都走同一条路。
 */
function ThoughtBlock({
  row,
  id,
  actions,
  bare,
}: {
  row: ThinkRow;
  id: string;
  actions: ThinkingActions | undefined;
  bare?: boolean;
}) {
  const segment = row.segment;
  const view = thoughtOf(segment);
  const [all, setAll] = useState(false);
  const acts = useRef(actions);
  acts.current = actions;
  const seg = useRef(segment);
  seg.current = segment;
  useEffect(() => {
    acts.current?.open?.(seg.current);
    return () => acts.current?.close?.(seg.current);
  }, []);
  const clamp = view.clamp === true && !all;
  const more = clamp ? (
    <button
      type="button"
      onClick={() => {
        setAll(true);
        if (segment.more) acts.current?.more?.(seg.current);
      }}
    >
      {segment.chars !== undefined ? `显示全部（共 ${thinkingChars(segment.chars)}）` : "显示全部"}
    </button>
  ) : null;
  const retry = view.retry ? (
    <button type="button" onClick={() => acts.current?.retry?.(seg.current)}>
      重试
    </button>
  ) : null;
  const copy = view.copy ? (
    <button type="button" onClick={() => acts.current?.copy?.(seg.current)}>
      复制
    </button>
  ) : null;
  const foot =
    more || retry || copy || view.note ? (
      <div className="band-plugin-react-trace-thought-foot">
        {retry}
        {more}
        {view.note && <span className="band-plugin-react-trace-thought-note">{view.note}</span>}
        {!retry && !more && !view.note ? <span /> : null}
        {copy}
      </div>
    ) : null;
  return (
    <section
      className="band-plugin-react-trace-thought"
      id={id}
      aria-label={row.region}
      data-bare={bare ? "" : undefined}
      {...(view.busy ? { "aria-busy": true } : {})}
    >
      {view.text !== undefined ? (
        <p className="band-plugin-react-trace-thought-body" data-clamp={clamp ? "" : undefined}>
          {view.text}
          {view.live && (
            <span className="band-plugin-react-trace-thought-live" aria-hidden="true" />
          )}
        </p>
      ) : (
        <p className="band-plugin-react-trace-thought-body band-plugin-react-trace-thought-hidden">
          {view.message}
        </p>
      )}
      {foot}
    </section>
  );
}
