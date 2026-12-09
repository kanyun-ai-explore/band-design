/**
 * PlanList：整张计划（回合条展开，手机上流程的入口）：每个阶段一行，在跑的阶段下面列这一回合的步骤。
 * 从 layouts 的计划条搬来，只认 props。
 */
import type { ReactNode } from "react";

export interface PlanStage {
  id: string;
  name: string;
  /** run 转圈（有回合在跑），wait 静止（待评审、没有回合在跑的进行中）。 */
  mark: "ok" | "run" | "wait" | "bad" | "todo";
  /** 右边的灰字：状态词，或手机上的「v4 · 待确认」「2 个 · 已通过」。 */
  meta: string;
}

export interface PlanListProps {
  stages: readonly PlanStage[];
  /** 当前阶段的下标。 */
  current: number;
  /** 当前阶段这一回合的步骤。 */
  steps?: { list: readonly string[]; at: number } | undefined;
  onPick: (stageId: string, target: HTMLElement) => void;
  id?: string | undefined;
  /** 阶段名右边的补充，如产物入口（可选）。 */
  trailing?: (stage: PlanStage) => ReactNode;
}

export function PlanList({ stages, current, steps, onPick, id, trailing }: PlanListProps) {
  return (
    <ol className="band-turn-strip-plan" {...(id ? { id } : {})}>
      {stages.map((s, i) => (
        <li key={s.id} {...(i === current ? { "data-current": "" } : {})}>
          <button
            type="button"
            className="band-turn-strip-plan-row"
            onClick={(e) => onPick(s.id, e.currentTarget)}
          >
            <span className="band-turn-strip-dot" data-mark={s.mark} aria-hidden="true" />
            <span className="band-turn-strip-plan-name">{s.name}</span>
            <span className="band-turn-strip-plan-meta">{s.meta}</span>
            {trailing?.(s)}
          </button>
          {i === current && steps && steps.list.length > 0 && (
            <ol className="band-turn-strip-steps">
              {steps.list.map((step, k) => (
                <li
                  // biome-ignore lint/suspicious/noArrayIndexKey: 步骤文字可重复，序号就是身份
                  key={k}
                  data-mark={k < steps.at ? "ok" : k === steps.at ? "run" : "todo"}
                >
                  {step}
                </li>
              ))}
            </ol>
          )}
        </li>
      ))}
    </ol>
  );
}
