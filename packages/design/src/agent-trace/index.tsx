import { type ReactNode, useId, useState } from "react";
import { FailedDisc } from "../band-icons";
import { Icon } from "../icon";
/**
 * AgentTrace：一回合的竖向轨迹（做完的步骤、正在做的一步与流水、上一回合的结果、交付后还在等的门禁）。
 *
 * 视图模型 `trailOf`（`trail.ts`，纯函数）把 `TurnState` 已有的 `steps` / `step` / `log` / `activity` / `usualMs`
 * 折成一条轨迹；这里只管把它画出来。只由 props 决定画什么：数据（`turn`）、名字（`name` / `stageName`）、
 * 已用毫秒（`elapsed`）都由调用方传进来，不读 ctx、不发请求（`./components` 的前提，`components.test.ts` 守着）。
 *
 * 停止与重试不在这里：那是锁定插件 turn-bar 的按钮，轨迹只写状态与「去哪里点」。
 * 样式随本模块注入，类名带 `band-plugin-react-` 前缀，颜色只用 Band Design token。
 * 组件只画轨迹本身，不滚动、不带外层留白：滚动与 padding 由容器给（插件的 `.band-turn-trace`、设计站的舞台）。
 */
import type { TurnState } from "../types";
import "./agent-trace.css";
import { type TraceItem, trailOf } from "./trail";

export { LOG_TAIL, trailOf } from "./trail";
export type { Mark, SubItem, TraceItem, Trail, TrailOpts } from "./trail";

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
}

export function AgentTrace({
  turn,
  elapsed,
  name,
  stageName,
  gate,
  gateFinal,
  empty,
}: AgentTraceProps) {
  const [subsOpen, setSubsOpen] = useState(true);
  const [allLog, setAllLog] = useState(false);
  const uid = useId();
  const trail = trailOf(turn, {
    elapsed,
    subsOpen,
    allLog,
    name,
    stageName,
    ...(gate ? { gate } : {}),
    ...(gate && gateFinal ? { gateFinal } : {}),
  });
  if (!trail) return <>{empty}</>;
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

/** 还没开始 / 已停下的一步：标题写灰，和做完的、正在做的分开。 */
const isPending = (item: TraceItem) => item.mark === "next" || item.mark === "stopped";

function Row({
  item,
  subsId,
  onToggle,
}: { item: TraceItem; subsId: string; onToggle: () => void }) {
  return (
    <li className="band-plugin-react-trace-step" data-state={item.mark}>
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
        {item.canExpand ? (
          // 只有「正在做」那一步能收起 / 展开流水（样张：「轨迹不是一个可聚焦的大块」）
          <button
            type="button"
            className="band-plugin-react-trace-toggle"
            aria-expanded={item.subs !== undefined}
            {...(item.subs !== undefined ? { "aria-controls": subsId } : {})}
            onClick={onToggle}
          >
            <span className="band-plugin-react-trace-step-title">{item.title}</span>
            <span className="band-plugin-react-trace-caret" aria-hidden="true">
              {item.subs !== undefined ? "▾" : "▸"}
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
        <span className="sr-only">{item.state}</span>
        {item.detail && (
          <span
            className={`band-plugin-react-trace-detail${item.detailTone === "bad" ? " bad" : ""}`}
          >
            {item.detail}
          </span>
        )}
        {item.meta && <span className="band-plugin-react-trace-detail">{item.meta}</span>}
        {item.subs && (
          <span className="band-plugin-react-trace-subs" id={subsId}>
            {item.subs.map((sub, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: 流水只追加，同一句可以重复，顺序就是身份。
                key={i}
                className="band-plugin-react-trace-sub"
                data-now={sub.now ? "" : undefined}
              >
                <span
                  className="band-plugin-react-trace-dot"
                  data-now={sub.now ? "" : undefined}
                  aria-hidden="true"
                />
                <span>{sub.text}</span>
              </span>
            ))}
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
