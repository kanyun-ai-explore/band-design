import type { TurnState } from "./types";

/**
 * 上一回合没做成的原因：回合栏「回合 #N 没做完」后面那一句人话，取宿主给的 `last.reason`（旧宿主不填，见 protocol/CHANGELOG）。交付了、人停下的、
 * 没有回合、宿主没记下原因（或是旧宿主）都返回 undefined，调用方只说没做成，不留空的「：」。
 * 主区的第一版说明和回执缺失的提示共用这一个，别再各写一份。
 */
export function failureReason(last: TurnState["last"]): string | undefined {
  if (!last || last.outcome !== "failed" || last.stoppedBy) return undefined;
  return last.reason;
}
