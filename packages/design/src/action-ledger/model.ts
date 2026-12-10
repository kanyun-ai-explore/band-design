import type { ReactNode } from "react";

/** 账本中的一条写操作记录。 */
export interface LedgerEntry {
  id: string;
  /** 动作名称（如「合并代码改动」「部署预览环境」「发送群通知」）。 */
  action: string;
  /** 作用对象（如「定价页 v2」「#launch」）。 */
  target?: string;
  /** 目标系统或运行载体名（如「GitHub」「Worktree」「Cloud」「通知渠道」）。 */
  system: string;
  icon?: ReactNode;
  /** 时刻说明（如「09:23」「3 分钟前」）。 */
  at?: string;
  /** 前后值变化：`[改前, 改后]`。 */
  change?: readonly [string, string];
  /** 一句话补充说明。 */
  detail?: string;
  /** 是否可撤销；`false` 表示外部已发生、无法自动撤回的副作用。默认 `true`。 */
  reversible?: boolean;
  /** 本操作依赖的前置操作 id 列表：撤销前置项时会级联影响本项。 */
  dependsOn?: readonly string[];
}

export interface UndoImpact {
  /** 会随本次操作一并撤销的条目 id（包含目标自身及所有可逆下游依赖）。 */
  undoIds: string[];
  /** 依赖目标但标记为 `reversible: false`、无法自动撤回的条目 id。 */
  blockedIds: string[];
}

/**
 * 纯函数级联影响计算：给定要撤销的 `targetId` 与当前已撤销集合 `undoneIds`，
 * 遍历所有依赖图下游节点，区分「将连带撤销」与「外部不可逆」。
 */
export function computeUndoImpact(
  entries: readonly LedgerEntry[],
  targetId: string,
  undoneIds: ReadonlySet<string> = new Set(),
): UndoImpact {
  const byId = new Map(entries.map((e) => [e.id, e]));
  const target = byId.get(targetId);
  if (!target || target.reversible === false || undoneIds.has(targetId)) {
    return { undoIds: [], blockedIds: [] };
  }

  // 构建正向依赖邻接表：dep -> dependents
  const dependents = new Map<string, string[]>();
  for (const e of entries) {
    if (!e.dependsOn) continue;
    for (const dep of e.dependsOn) {
      const list = dependents.get(dep);
      if (list) list.push(e.id);
      else dependents.set(dep, [e.id]);
    }
  }

  const visited = new Set<string>([targetId]);
  const queue: string[] = [targetId];
  const undoIds: string[] = [targetId];
  const blockedIds: string[] = [];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const nextId of dependents.get(cur) ?? []) {
      if (visited.has(nextId) || undoneIds.has(nextId)) continue;
      visited.add(nextId);
      const node = byId.get(nextId);
      if (!node) continue;
      if (node.reversible === false) {
        blockedIds.push(nextId);
      } else {
        undoIds.push(nextId);
        queue.push(nextId);
      }
    }
  }

  return { undoIds, blockedIds };
}
