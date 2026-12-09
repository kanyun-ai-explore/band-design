/** 成员显示名的取法：`AgentRun`、`SayMessage`、`AgentAvatar` 与 `band-plugin-react` 的 `memberName` / `agentLabel` 共用这一份。 */
import { agentDisplayName, isRondoAgent } from "../display-helpers";
import type { MemberView } from "../types";

/** 不在成员表里的 agent 短 id 取前 8 个字符（与版本哈希、快照等短标识同一长度）。 */
const AGENT_SHORT_ID_MAX = 8;

function missingAgentName(id: string): string {
  if (isRondoAgent(id)) return agentDisplayName(id);
  const trimmed = id.trim();
  if (!trimmed) return "Agent";
  const short = Array.from(trimmed).slice(0, AGENT_SHORT_ID_MAX).join("");
  return `Agent ${short}`;
}

/**
 * 成员显示名：
 * - `kind === "agent"`：成员表里有这个 agent 就用它的显示名；不在成员表里时，Rondo 与已放行变体照旧按平台定名，
 *   其余写「Agent」加最多 8 字符的短 id（不出现裸 id）。
 * - 缺省（或 `kind === "human"`）：成员表里有就用显示名；不在表里时 Rondo 一类按平台定名，其余原样返回 id（人不标成 Agent）。
 */
export function memberDisplayName(
  members: readonly MemberView[] | undefined,
  id: string,
  kind?: "human" | "agent",
): string {
  if (kind === "agent") {
    const found = members
      ?.find((m) => m.actor.kind === "agent" && m.actor.id === id)
      ?.displayName.trim();
    return found || missingAgentName(id);
  }
  const found = members?.find((m) => m.actor.id === id)?.displayName.trim();
  if (found) return found;
  return isRondoAgent(id) ? agentDisplayName(id) : id;
}
