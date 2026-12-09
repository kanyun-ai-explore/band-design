import { describe, expect, it } from "vitest";
import type { TurnState } from "../types";
import { LOG_TAIL, type TrailOpts, trailOf } from "./trail";

const at = "2026-11-09T10:00:00.000Z";
const opts = (o: Partial<TrailOpts> = {}): TrailOpts => ({
  elapsed: 80_000,
  subsOpen: true,
  allLog: false,
  name: (id) => (id === "rondo" ? "Rondo" : id),
  stageName: (id) => ({ draft: "草稿", review: "评审" })[id] ?? id,
  ...o,
});

const running = (t: Partial<NonNullable<TurnState["current"]>> = {}) =>
  ({
    current: {
      changeRequestId: "cr-1",
      number: 9,
      agent: "rondo",
      threadIds: [],
      summary: "把开场改一版",
      steps: [],
      step: 0,
      log: [],
      startedAt: at,
      ...t,
    },
    last: null,
    queue: [],
  }) satisfies TurnState;

const ended = (last: TurnState["last"]) => ({ current: null, last, queue: [] }) satisfies TurnState;

describe("运行中", () => {
  it("有 steps：做完 / 正在做 / 还没开始，头部写进度；正在做那一步带在做什么与已用", () => {
    const trail = trailOf(
      running({
        steps: ["读意见", "改页面", "构建"],
        step: 1,
        activity: { note: "正在改首屏", action: "在改 src/Hero.vue", at },
      }),
      opts(),
    );
    expect(trail?.title).toBe("回合 #9 · Rondo");
    expect(trail?.side).toBe("1/3");
    expect(trail?.items.map((i) => i.mark)).toEqual(["done", "now", "next"]);
    expect(trail?.items[1]?.title).toBe("改页面");
    expect(trail?.items[1]?.detail).toBe("正在改首屏 · 在改 src/Hero.vue");
    expect(trail?.items[1]?.side).toBe("已用 1 分 20 秒");
    expect(trail?.items[2]?.state).toBe("还没开始");
  });

  it("有 steps：流水（整回合的）挂在正在做的那一步下面，最后一行标成现在", () => {
    const trail = trailOf(
      running({ steps: ["读意见", "改页面"], step: 0, log: ["在读 #1", "在改 src/Hero.vue"] }),
      opts(),
    );
    expect(trail?.items[0]?.canExpand).toBe(true);
    expect(trail?.items[0]?.subs?.map((s) => s.text)).toEqual(["在读 #1", "在改 src/Hero.vue"]);
    expect(trail?.items[0]?.subs?.at(-1)?.now).toBe(true);
    // 收起来时不带子步，但还能再展开
    const closed = trailOf(
      running({ steps: ["读意见", "改页面"], step: 0, log: ["在读 #1"] }),
      opts({ subsOpen: false }),
    );
    expect(closed?.items[0]?.subs).toBeUndefined();
    expect(closed?.items[0]?.canExpand).toBe(true);
  });

  it("没有 steps、activity 也没有：退回一行摘要，不空转（圆点不呼吸）", () => {
    const trail = trailOf(running({ summary: "把开场改一版" }), opts());
    expect(trail?.items).toHaveLength(1);
    expect(trail?.items[0]?.title).toBe("把开场改一版");
    expect(trail?.items[0]?.quiet).toBe(true);
    expect(trail?.items[0]?.state).toBe("在跑");
    expect(trail?.side).toBe("已用 1 分 20 秒");
  });

  it("没有 steps 但有 activity：一条「现在」，安静点换成会呼吸的圈", () => {
    const trail = trailOf(
      running({ activity: { note: "在读需求", action: "在读 README.md", at } }),
      opts(),
    );
    expect(trail?.items[0]?.mark).toBe("now");
    expect(trail?.items[0]?.quiet).toBeUndefined();
    expect(trail?.items[0]?.title).toBe("在读需求 · 在读 README.md");
  });

  it("没有 steps：流水本身就是轨迹，最后一行是现在；超过几行时先给尾巴并报总数", () => {
    const log = Array.from({ length: LOG_TAIL + 3 }, (_, i) => `第 ${i} 行`);
    const trail = trailOf(
      running({ log, activity: { note: "在读脚本", action: "在动手处理", at } }),
      opts(),
    );
    expect(trail?.items).toHaveLength(LOG_TAIL);
    expect(trail?.items.at(-1)?.title).toBe(`第 ${LOG_TAIL + 2} 行`);
    expect(trail?.items.at(-1)?.mark).toBe("now");
    expect(trail?.items.at(-1)?.detail).toBe("在读脚本");
    expect(trail?.log).toEqual({ count: LOG_TAIL + 3, open: false });
    // 展开：全部行都在，头部的开关跟着翻
    const all = trailOf(running({ log }), opts({ allLog: true }));
    expect(all?.items).toHaveLength(LOG_TAIL + 3);
    expect(all?.log).toEqual({ count: LOG_TAIL + 3, open: true });
  });

  it("没有 steps，最后一行流水下面写 agent 那句话；比平时久也写在这里", () => {
    const trail = trailOf(
      running({
        log: ["在读 #1", "在动手处理"],
        usualMs: 30_000,
        activity: { note: "首屏换成新文案", action: "在动手处理", at },
      }),
      opts({ elapsed: 400_000 }),
    );
    expect(trail?.items.at(-1)?.title).toBe("在动手处理");
    expect(trail?.items.at(-1)?.detail).toBe("首屏换成新文案 · 比平时久（通常不到 1 分钟）");
  });

  it("用的时间不到平时的两倍：不写「比平时久」", () => {
    const trail = trailOf(
      running({ usualMs: 60_000, activity: { note: "在改首屏", at } }),
      opts({ elapsed: 90_000 }),
    );
    expect(trail?.items[0]?.detail ?? "").not.toContain("比平时久");
  });

  it("超过平时的两倍：写「比平时久（通常约 X）」", () => {
    const trail = trailOf(
      running({ usualMs: 180_000, activity: { note: "在改首屏", at } }),
      opts({ elapsed: 400_000 }),
    );
    expect(trail?.items[0]?.detail).toContain("比平时久（通常约 3 分）");
  });

  it("宿主没给 startedAt：不写已用", () => {
    const trail = trailOf(running({ activity: { note: "在读需求", at } }), opts({ elapsed: null }));
    expect(trail?.side).toBeUndefined();
    expect(trail?.items[0]?.title).toBe("在读需求");
    expect(trail?.items[0]?.detail).toBeUndefined();
  });
});

describe("上一回合结束了", () => {
  it("没做完：红点写原因，说明指去回合栏重试，并写出重跑的是哪个阶段", () => {
    const trail = trailOf(
      ended({
        number: 7,
        summary: "字体缺失，没导出来",
        at,
        outcome: "failed",
        reason: "字体缺失，没导出来",
        retryStage: "draft",
      }),
      opts(),
    );
    expect(trail?.title).toBe("上一回合");
    expect(trail?.items[0]?.mark).toBe("failed");
    expect(trail?.items[0]?.title).toBe("回合 #7 没做完");
    expect(trail?.items[0]?.detail).toBe("字体缺失，没导出来");
    expect(trail?.banner).toEqual({
      lead: "可以重试",
      text: "在回合栏点「重试」，重跑「草稿」这一步。",
    });
  });

  it("自动重试停下了：说明写「自动重试停下了」", () => {
    const trail = trailOf(
      ended({
        number: 7,
        summary: "失败",
        at,
        outcome: "failed",
        retryStage: "draft",
        autoStalled: true,
      }),
      opts(),
    );
    expect(trail?.banner?.lead).toBe("自动重试停下了");
  });

  it("是人停下的：写「停下了回合 #N」，不是失败、也不指去重试", () => {
    const trail = trailOf(
      ended({ number: 7, summary: "林然 停下了这一回合", at, outcome: "failed", stoppedBy: "lin" }),
      opts(),
    );
    expect(trail?.items[0]?.mark).toBe("stopped");
    expect(trail?.items[0]?.title).toBe("lin 停下了回合 #7");
    expect(trail?.items[0]?.detailTone).toBeUndefined();
    expect(trail?.banner).toBeUndefined();
  });

  it("意见回到了待处理又没有重试：说明写去哪交回", () => {
    const trail = trailOf(
      ended({ number: 7, summary: "失败", at, outcome: "failed", handBack: ["t-1"] }),
      opts(),
    );
    expect(trail?.banner?.text).toContain("再交给 Agent");
  });

  it("交付了、有门禁在等：最后一行是虚线等待 + 门禁徽标", () => {
    const trail = trailOf(
      ended({ number: 8, summary: "交付 v8", at, outcome: "delivered" }),
      opts({ gate: "review" }),
    );
    expect(trail?.items.map((i) => i.mark)).toEqual(["done", "wait"]);
    expect(trail?.items[1]?.title).toBe("等「评审」批准");
    expect(trail?.items[1]?.badge).toBe("门禁");
    expect(trail?.items[1]?.detail).toBe("批准前不进下一阶段");
  });

  it("等批准的是最后一个阶段：写批准即定稿，不说下一阶段", () => {
    const trail = trailOf(
      ended({ number: 8, summary: "交付 v8", at, outcome: "delivered" }),
      opts({ gate: "review", gateFinal: true }),
    );
    expect(trail?.items[1]?.detail).toBe("批准即定稿");
  });

  it("交付了、没有门禁在等：只有一行已交付", () => {
    const trail = trailOf(
      ended({ number: 8, summary: "交付 v8", at, outcome: "delivered" }),
      opts(),
    );
    expect(trail?.items).toHaveLength(1);
    expect(trail?.items[0]?.mark).toBe("done");
    expect(trail?.items[0]?.title).toBe("回合 #8 已交付");
    expect(trail?.items[0]?.detail).toBe("交付 v8");
  });
});

describe("还没跑过回合", () => {
  it("current 与 last 都没有：不给轨迹（界面画空态）", () => {
    expect(trailOf({ current: null, last: null, queue: [] }, opts())).toBeUndefined();
  });
});

describe("有人点了停止", () => {
  it("正在停下时写「<名字> 点了停止，正在停下…」，不接着说在做什么", () => {
    const trail = trailOf(
      running({
        steps: ["读意见", "改页面"],
        step: 1,
        stopping: { by: "lin" },
        activity: { note: "在改首屏", at },
      }),
      opts(),
    );
    expect(trail?.items[1]?.detail).toBe("lin 点了停止，正在停下…");
  });
});

describe("边界用例补充（一）", () => {
  it("失败但没记下原因：不把占位（summary）当原因写进红字", () => {
    const trail = trailOf(
      ended({ number: 7, summary: "原因不明", at, outcome: "failed", retryStage: "draft" }),
      opts(),
    );
    expect(trail?.items[0]?.detail).toBeUndefined();
    expect(trail?.items[0]?.detailTone).toBeUndefined();
  });

  it("有 steps 时流水也支持「看全部 N 行」：收着给尾巴，展开给全部", () => {
    const log = Array.from({ length: LOG_TAIL + 2 }, (_, i) => `第 ${i} 行`);
    const turn = running({ steps: ["读意见", "改页面"], step: 0, log });
    const tail = trailOf(turn, opts());
    expect(tail?.items[0]?.subs).toHaveLength(LOG_TAIL);
    expect(tail?.log).toEqual({ count: LOG_TAIL + 2, open: false });
    const all = trailOf(turn, opts({ allLog: true }));
    expect(all?.items[0]?.subs).toHaveLength(LOG_TAIL + 2);
    expect(all?.log).toEqual({ count: LOG_TAIL + 2, open: true });
  });

  it("每一步都做完了、回合还没收尾（step 越过最后一步）：补一条「现在」，带上在做什么与用时", () => {
    const trail = trailOf(
      running({
        steps: ["读意见", "改页面"],
        step: 2,
        activity: { note: "在收尾", action: "在写回执", at },
      }),
      opts(),
    );
    expect(trail?.items.map((i) => i.mark)).toEqual(["done", "done", "now"]);
    expect(trail?.items[2]?.title).toBe("在收尾 · 在写回执");
    expect(trail?.items[2]?.side).toBe("已用 1 分 20 秒");
  });
});

describe("有 steps、但 activity 与流水都空", () => {
  it("当前步知道是哪一步、但不知道在做什么：圆点不呼吸（不空转）", () => {
    const trail = trailOf(running({ steps: ["读意见", "改页面"], step: 1 }), opts());
    expect(trail?.items[1]?.mark).toBe("now");
    expect(trail?.items[1]?.quiet).toBe(true);
  });

  it("没有 steps 也没有流水、只有人在点停止：照旧不静音（和 steps 模式一个口径）", () => {
    const trail = trailOf(running({ summary: "把开场改一版", stopping: { by: "lin" } }), opts());
    expect(trail?.items[0]?.mark).toBe("now");
    expect(trail?.items[0]?.quiet).toBeUndefined();
    expect(trail?.items[0]?.title).toContain("点了停止");
  });

  it("有人在点停止时照旧写那句话，不静音", () => {
    const trail = trailOf(
      running({ steps: ["读意见", "改页面"], step: 1, stopping: { by: "lin" } }),
      opts(),
    );
    expect(trail?.items[1]?.quiet).toBeUndefined();
  });
});

describe("边界用例补充（二）", () => {
  it("steps 模式：当前步的流水收起时不放「看全部 N 行」（点了也不会有变化）", () => {
    const log = Array.from({ length: LOG_TAIL + 2 }, (_, i) => `第 ${i} 行`);
    const trail = trailOf(
      running({ steps: ["读意见", "改页面"], step: 0, log }),
      opts({ subsOpen: false }),
    );
    expect(trail?.log).toBeUndefined();
    expect(trail?.items[0]?.subs).toBeUndefined();
  });

  it("收尾那条「现在」没有子步：也不放「看全部 N 行」", () => {
    const log = Array.from({ length: LOG_TAIL + 2 }, (_, i) => `第 ${i} 行`);
    const trail = trailOf(running({ steps: ["读意见"], step: 1, log }), opts());
    expect(trail?.log).toBeUndefined();
  });

  it("没有 steps 也没有 activity：仍是 now 的圆点，只是不呼吸（不是「还没开始」的点型）", () => {
    const trail = trailOf(running({ summary: "把开场改一版" }), opts());
    expect(trail?.items[0]?.mark).toBe("now");
    expect(trail?.items[0]?.quiet).toBe(true);
    expect(trail?.items[0]?.state).toBe("在跑");
  });
});

describe("收尾那条「现在」和另外两处一个口径", () => {
  it("每一步做完、收尾时什么都没有：不呼吸、标题退回摘要", () => {
    const trail = trailOf(running({ summary: "把开场改一版", steps: ["读意见"], step: 1 }), opts());
    const wrap = trail?.items.at(-1);
    expect(wrap?.key).toBe("wrap-up");
    expect(wrap?.mark).toBe("now");
    expect(wrap?.quiet).toBe(true);
    expect(wrap?.title).toBe("把开场改一版");
  });

  it("收尾时有人在点停止：写那句话，不静音", () => {
    const trail = trailOf(running({ steps: ["读意见"], step: 1, stopping: { by: "lin" } }), opts());
    const wrap = trail?.items.at(-1);
    expect(wrap?.title).toBe("lin 点了停止，正在停下…");
    expect(wrap?.quiet).toBeUndefined();
  });
});

describe("结束的回合写用时", () => {
  it("交付的回合：摘要下面写「用时 X」", () => {
    const trail = trailOf(
      ended({ number: 8, summary: "交付 v8", at, outcome: "delivered", totalMs: 192_000 }),
      opts(),
    );
    expect(trail?.items[0]?.meta).toBe("用时 3 分 12 秒");
    expect(trail?.items[0]?.detail).toBe("交付 v8");
  });

  it("没做完的回合：红字原因，用时单独一行", () => {
    const trail = trailOf(
      ended({
        number: 7,
        summary: "没做完",
        at,
        outcome: "failed",
        reason: "字体缺失",
        totalMs: 40_000,
      }),
      opts(),
    );
    expect(trail?.items[0]?.detail).toBe("字体缺失");
    expect(trail?.items[0]?.detailTone).toBe("bad");
    expect(trail?.items[0]?.meta).toBe("用时 40 秒");
  });

  it("旧宿主没给 totalMs：不写用时", () => {
    const trail = trailOf(
      ended({ number: 8, summary: "交付 v8", at, outcome: "delivered" }),
      opts(),
    );
    expect(trail?.items[0]?.meta).toBeUndefined();
  });
});

describe("当前步的细节不与流水重复", () => {
  it("流水就在下面时，细节只写 agent 那句话", () => {
    const trail = trailOf(
      running({
        steps: ["读意见", "改页面"],
        step: 1,
        log: ["在读 #1", "在动手处理"],
        activity: { note: "标题字重加到 700", action: "在动手处理", at },
      }),
      opts(),
    );
    expect(trail?.items[1]?.detail).toBe("标题字重加到 700");
  });

  it("没有流水时把动作也写上", () => {
    const trail = trailOf(
      running({
        steps: ["读意见", "改页面"],
        step: 1,
        activity: { note: "标题字重加到 700", action: "在动手处理", at },
      }),
      opts(),
    );
    expect(trail?.items[1]?.detail).toBe("标题字重加到 700 · 在动手处理");
  });
});

describe("上一回合带着流水", () => {
  const log = ["在读 #1", "在改 src/Hero.vue", "在动手处理"];

  it("没做完：流水逐行画在前面，最后一条是没做完与原因", () => {
    const trail = trailOf(
      ended({ number: 7, summary: "超时", reason: "超时", at, outcome: "failed", log }),
      opts(),
    );
    expect(trail?.items.map((i) => [i.mark, i.title])).toEqual([
      ["done", "在读 #1"],
      ["done", "在改 src/Hero.vue"],
      ["done", "在动手处理"],
      ["failed", "回合 #7 没做完"],
    ]);
    expect(trail?.items.at(-1)?.detail).toBe("超时");
    expect(trail?.log).toBeUndefined();
  });

  it("流水超过尾巴行数：先给最后几行并报总数，展开给全部", () => {
    const long = Array.from({ length: LOG_TAIL + 3 }, (_, i) => `第 ${i + 1} 步`);
    const last = { number: 7, summary: "超时", at, outcome: "failed" as const, log: long };
    const folded = trailOf(ended(last), opts());
    expect(folded?.items).toHaveLength(LOG_TAIL + 1);
    expect(folded?.items[0]?.title).toBe("第 4 步");
    expect(folded?.log).toEqual({ count: long.length, open: false });
    const all = trailOf(ended(last), opts({ allLog: true }));
    expect(all?.items).toHaveLength(long.length + 1);
    expect(all?.log).toEqual({ count: long.length, open: true });
  });

  it("交付了的回合同样带流水，门禁那一行还在最后", () => {
    const trail = trailOf(
      ended({ number: 8, summary: "交付 v8", at, outcome: "delivered", log }),
      opts({ gate: "review" }),
    );
    expect(trail?.items.map((i) => i.mark)).toEqual(["done", "done", "done", "done", "wait"]);
    expect(trail?.items[3]?.title).toBe("回合 #8 已交付");
  });
});
