import type { MemberView } from "./types";

/** @ 候选：人在前、Agent 在后，按显示名或 id 前缀匹配。 */
export function mentionCandidates<M extends MemberView = MemberView>(
  members: readonly M[],
  query: string,
): M[] {
  const q = query.toLowerCase();
  const hit = (m: M) =>
    m.displayName.toLowerCase().startsWith(q) || m.actor.id.toLowerCase().startsWith(q);
  return [
    ...members.filter((m) => m.actor.kind === "human" && hit(m)),
    ...members.filter((m) => m.actor.kind === "agent" && hit(m)),
  ];
}
