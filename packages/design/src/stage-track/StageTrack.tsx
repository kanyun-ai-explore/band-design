import { FLOW_NOW_WORD, flowText } from "../display-helpers";
import type { ProjectFlow } from "../types";
import "./stage-track.css";

type Position = Pick<ProjectFlow, "stages" | "step" | "steps" | "offset">;

const CELL_WORD: Record<ProjectFlow["stages"][number]["state"], string> = {
  done: "已通过",
  gate: "待本人处理",
  wait: "待他人处理",
  run: "运行中",
  bad: "失败",
  todo: "未开始",
};

export interface StageTrackProps {
  flow: ProjectFlow;
  size?: "sm" | "md";
  /** 最多显示的小节数；缺省 sm 6 格、md 8 格。 */
  max?: number;
}

function currentCell(flow: Position) {
  return flow.stages[flow.step - flow.offset - 1];
}

/** 项目进度由服务端投影；组件只选择显示窗口，不重算阶段状态。 */
export function StageTrack({ flow, size = "md", max }: StageTrackProps) {
  return (
    <Track
      position={flow}
      size={size}
      limit={max ?? (size === "sm" ? 6 : 8)}
      complete={flow.now === "done"}
      status={FLOW_NOW_WORD[flow.now]}
      text={flowText(flow)}
    />
  );
}

/** 当前阶段与状态，也可只写状态（项目卡和窄栏）。由同一处的进度图提供读屏名称。 */
export function StageWord({
  flow,
  statusOnly = false,
}: { flow: ProjectFlow; statusOnly?: boolean }) {
  const cell = currentCell(flow);
  return (
    <span className="band-score-word" aria-hidden="true">
      {!statusOnly && flow.now !== "done" && cell ? `${cell.label} · ` : null}
      <Status state={cell?.state}>{FLOW_NOW_WORD[flow.now]}</Status>
    </span>
  );
}

/** 事项的阶段不一定是项目当前阶段；只描述已有事项，不生成 ProjectFlow.now。 */
export function ItemStageTrack({ position, status }: { position: Position; status: string }) {
  const index = position.step - position.offset - 1;
  const cell = position.stages[index];
  if (!cell) return null;
  const head = `第 ${position.step} 步，共 ${position.steps} 步：${cell.label}，${status}`;
  const others = position.stages.flatMap((s, i) =>
    i === index ? [] : [`${s.label} ${CELL_WORD[s.state]}`],
  );
  return (
    <Track
      position={position}
      size="sm"
      limit={6}
      status={status}
      text={others.length ? `${head}。${others.join("；")}` : head}
    />
  );
}

function Status({
  state,
  children,
}: {
  state: ProjectFlow["stages"][number]["state"] | undefined;
  children: string;
}) {
  return <span data-score-word={state}>{children}</span>;
}

function Track({
  position,
  size,
  limit,
  complete,
  status,
  text,
}: {
  position: Position;
  size: "sm" | "md";
  limit: number;
  complete?: boolean;
  status: string;
  text: string;
}) {
  const { stages, offset, step, steps } = position;
  if (!stages.length) return null;
  const count = Math.min(stages.length, Math.max(1, Math.floor(limit) || 1));
  const current = step - offset - 1;
  const start = Math.min(stages.length - count, Math.max(0, current - Math.floor(count / 2)));
  return (
    <span className="band-score" data-size={size} role="img" aria-label={text}>
      {offset + start > 0 && <span className="band-score-more">+{offset + start}</span>}
      <span className="band-score-bars">
        {stages.slice(start, start + count).map((cell, i) => {
          const isNow = !complete && start + i === current;
          const word = isNow ? status : CELL_WORD[cell.state];
          const absolute = offset + start + i + 1;
          return (
            <span
              className="band-score-measure"
              data-state={cell.state}
              data-now={isNow || undefined}
              data-final={(complete && absolute === steps) || undefined}
              title={`${cell.label} · ${word}`}
              key={absolute}
            >
              <span className="band-score-staff">
                <span className="band-score-line" />
                <span className="band-score-bar" />
                {cell.state === "run" && <span className="band-score-playhead" />}
                {(cell.state === "gate" || cell.state === "wait") && (
                  <span className="glyph needs band-score-hold" />
                )}
                {cell.state === "bad" && <span className="glyph failed band-score-failure" />}
              </span>
              {size === "md" && (
                <small className="band-score-caption">
                  <span>{cell.label}</span>
                  {isNow && <Status state={cell.state}>{word}</Status>}
                </small>
              )}
            </span>
          );
        })}
      </span>
    </span>
  );
}
