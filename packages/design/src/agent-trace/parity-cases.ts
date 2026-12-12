import type { AgentTraceProps } from "./index";

const at = "2026-01-01T00:00:00Z";
const current = {
  changeRequestId: "request-a",
  number: 2,
  agent: "rondo",
  threadIds: [],
  summary: "生成示例页面",
  steps: ["读取材料", "生成页面", "检查结果"],
  step: 1,
  log: ["读取示例", "生成预览"],
  activity: { action: "检查预览", at },
};
const last = { number: 1, summary: "已交付", at, outcome: "delivered" as const };
const log = Array.from({ length: 10 }, (_, i) => `示例流水 ${i}`);
const running = (extra: Partial<typeof current> = {}) => ({
  current: { ...current, ...extra },
  last: null,
  queue: [],
});
const ended = (extra: Partial<NonNullable<AgentTraceProps["turn"]["last"]>> = {}) => ({
  current: null,
  last: { ...last, ...extra },
  queue: [],
});

/** 虚构输入；无思考时覆盖轨迹的原有结构分支。 */
export const parityCases: Record<
  string,
  Pick<AgentTraceProps, "turn" | "elapsed" | "gate" | "gateFinal">
> = {
  empty: { turn: { current: null, last: null, queue: [] }, elapsed: null },
  summary: { turn: running({ steps: [], log: [], activity: undefined }), elapsed: null },
  shortLog: { turn: running({ steps: [] }), elapsed: 12_000 },
  longLog: { turn: running({ steps: [], log }), elapsed: 12_000 },
  runningSteps: { turn: running(), elapsed: 12_000 },
  finishing: { turn: running({ step: 3 }), elapsed: 12_000 },
  stopping: {
    turn: { ...running(), current: { ...current, stopping: { by: "member-a" } } },
    elapsed: 12_000,
  },
  slow: { turn: { ...running(), current: { ...current, usualMs: 1000 } }, elapsed: 120_000 },
  delivered: { turn: ended(), elapsed: null },
  gate: { turn: ended(), elapsed: null, gate: "review", gateFinal: true },
  failed: {
    turn: ended({ outcome: "failed", reason: "示例读取失败", retryStage: "draft" }),
    elapsed: null,
  },
  stopped: { turn: ended({ outcome: "failed", stoppedBy: "member-a" }), elapsed: null },
  returned: { turn: ended({ outcome: "failed", handBack: ["thread-a"] }), elapsed: null },
  endedLog: { turn: ended({ log }), elapsed: null },
};

export const parityNames = {
  name: (id: string) => (id === "rondo" ? "Rondo" : "示例成员"),
  stageName: () => "示例阶段",
};
