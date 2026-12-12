import { describe, expect, it } from "vitest";
import type { TurnState } from "../types";
import {
  THINKING_EXPIRED,
  THINKING_FAILED,
  THINKING_HIDDEN,
  THINKING_READING,
  THINKING_TRUNCATED,
  THINKING_WITHHELD,
  type ThinkingView,
  thinkingChars,
  thinkingLead,
  thinkingRegion,
  thinkingSummaryLead,
  thinkingTime,
  thoughtOf,
} from "./thinking";
import { type TrailOpts, trailOf } from "./trail";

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

const thinking = (...segments: ThinkingView["segments"]): ThinkingView => ({ segments });

describe("时长与字数的写法", () => {
  it("分钟以上秒补两位（照原件「3 分 05 秒」），小时进位", () => {
    expect(thinkingTime(9_000)).toBe("9 秒");
    expect(thinkingTime(76_000)).toBe("1 分 16 秒");
    expect(thinkingTime(185_000)).toBe("3 分 05 秒");
    expect(thinkingTime(3_600_000)).toBe("1 小时");
    expect(thinkingTime(3_900_000)).toBe("1 小时 5 分");
  });

  it("字数过万写成「2.4 万字」，不到一万写「N 字」", () => {
    expect(thinkingChars(24_000)).toBe("2.4 万字");
    expect(thinkingChars(9_800)).toBe("9800 字");
  });
});

describe("一行思考的文案（14 态原件）", () => {
  it("收着时：想完了「思考了 」，正在想「正在思考 · 」，逐段带步骤名", () => {
    expect(thinkingLead({ seq: 0, state: "done", ms: 9000 })).toBe("思考了 ");
    expect(thinkingLead({ seq: 0, state: "live", startedAt: at })).toBe("正在思考 · ");
    expect(thinkingLead({ seq: 0, state: "done", ms: 41_000, step: "改代码" }, true)).toBe(
      "改代码时 · 思考了 ",
    );
    // 对不到步骤就不写步骤
    expect(thinkingLead({ seq: 0, state: "done", ms: 41_000 }, true)).toBe("思考了 ");
  });

  it("已结束的回合汇总那一行写「思考 3 段，共」", () => {
    expect(thinkingSummaryLead(3)).toBe("思考 3 段，共 ");
  });

  it("正文区域的读屏名字：已结束的汇总逐段带步骤与时长，进行中只写时长，正在想写「进行中」", () => {
    expect(
      thinkingRegion({ seq: 0, state: "done", ms: 41_000, step: "改代码" }, "41 秒", true),
    ).toBe("思考原文：改代码时，41 秒");
    // 进行中的回合不写步骤名（原件 test/page-texts/long.txt：「思考原文：3 分 05 秒」）
    expect(thinkingRegion({ seq: 0, state: "done", ms: 185_000, step: "构建" }, "3 分 05 秒")).toBe(
      "思考原文：3 分 05 秒",
    );
    expect(thinkingRegion({ seq: 0, state: "live", startedAt: at }, "")).toBe("思考原文：进行中");
  });
});

describe("展开后正文块的样子（状态到界面的映射）", () => {
  it("已过保留期：一句话，没有复制", () => {
    const view = thoughtOf({ seq: 0, state: "expired" });
    expect(view.message).toBe(THINKING_EXPIRED);
    expect(view.copy).toBeUndefined();
  });

  it("无法显示：模型只给了加密内容", () => {
    expect(thoughtOf({ seq: 0, state: "withheld" }).message).toBe(THINKING_WITHHELD);
  });

  it("读取失败：一句话 + 重试", () => {
    const view = thoughtOf({ seq: 0, state: "done", ms: 1000, read: "failed" });
    expect(view.message).toBe(THINKING_FAILED);
    expect(view.retry).toBe(true);
  });

  it("读取中：一句话，正文块带 aria-busy", () => {
    const view = thoughtOf({ seq: 0, state: "done", ms: 1000, read: "loading" });
    expect(view.message).toBe(THINKING_READING);
    expect(view.busy).toBe(true);
  });

  it("读到正文：画正文、给复制；被隐去的行原样在文本里", () => {
    const view = thoughtOf({
      seq: 0,
      state: "done",
      ms: 41_000,
      body: `第一行\n${THINKING_HIDDEN}\n第三行`,
    });
    expect(view.text).toContain(THINKING_HIDDEN);
    expect(view.copy).toBe(true);
    expect(view.clamp).toBeUndefined();
  });

  it("正在想：正文末尾一个呼吸点，正在进行的不给复制", () => {
    const view = thoughtOf({ seq: 0, state: "live", startedAt: at, body: "在想" });
    expect(view.live).toBe(true);
    expect(view.copy).toBeUndefined();
  });

  it("被切的那一段：正文照常读，底下写「之后的思考超出本回合的保存上限，未保存。」", () => {
    const view = thoughtOf({ seq: 0, state: "truncated", ms: 5000, body: "被切之前" });
    expect(view.text).toBe("被切之前");
    expect(view.note).toBe(THINKING_TRUNCATED);
    expect(view.copy).toBe(true);
  });

  it("被切之后的段只留时长：点开是同一句", () => {
    const view = thoughtOf({ seq: 1, state: "truncated", ms: 52_000 });
    expect(view.message).toBe(THINKING_TRUNCATED);
    expect(view.copy).toBeUndefined();
  });

  it("超过 9 行：先收着渐隐，给「显示全部」", () => {
    const body = Array.from({ length: 10 }, (_, i) => `第 ${i} 行`).join("\n");
    expect(thoughtOf({ seq: 0, state: "done", ms: 5000, body }).clamp).toBe(true);
    // 正好 9 行不收
    const nine = Array.from({ length: 9 }, (_, i) => `第 ${i} 行`).join("\n");
    expect(thoughtOf({ seq: 0, state: "done", ms: 5000, body: nine }).clamp).toBeUndefined();
  });

  it("还有下一页：没到 9 行也给「显示全部」", () => {
    expect(thoughtOf({ seq: 0, state: "done", ms: 5000, body: "一页", more: true }).clamp).toBe(
      true,
    );
  });

  it("被切的那一段不按行数收（保存下来的就是全部，只有还有下一页才给「显示全部」）", () => {
    const body = Array.from({ length: 30 }, (_, i) => `第 ${i} 行`).join("\n");
    expect(thoughtOf({ seq: 0, state: "truncated", ms: 5000, body }).clamp).toBeUndefined();
    expect(thoughtOf({ seq: 0, state: "truncated", ms: 5000, body, more: true }).clamp).toBe(true);
  });
});

describe("运行中的回合：思考是流水里的一行", () => {
  it("有 steps：想完的段排在它的位置，正在想的那一行排在最后", () => {
    const trail = trailOf(
      running({
        steps: ["读意见", "改代码", "构建"],
        step: 2,
        log: ["先看一下首屏的写法。", "在看 src/sections/Hero.vue", "在改 src/sections/Hero.vue"],
      }),
      opts({
        thinking: thinking(
          { seq: 0, state: "done", ms: 9000, after: 1, step: "构建" },
          { seq: 1, state: "live", startedAt: at, after: 3, step: "构建" },
        ),
      }),
    );
    const now = trail?.items[2];
    expect(now?.thoughts?.map((x) => x.after)).toEqual([1, 3]);
    expect(now?.thoughts?.[0]?.row.lead).toBe("思考了 ");
    expect(now?.thoughts?.[0]?.row.time).toBe("9 秒");
    expect(now?.thoughts?.[1]?.row.lead).toBe("正在思考 · ");
    // 正在想的段没有固定时长（秒数由界面走表）
    expect(now?.thoughts?.[1]?.row.time).toBeUndefined();
  });

  it("没有 thinking：轨迹与原来逐项相同（不多包一层、不多一条）", () => {
    const turn = running({ steps: ["读意见", "改代码"], step: 1, log: ["在读 #1"] });
    const trail = trailOf(turn, opts());
    expect(trail?.items[0]?.thoughts).toBeUndefined();
    expect(trail?.items[1]?.subs?.map((s) => s.text)).toEqual(["在读 #1"]);
    expect(trail?.items[1]?.thoughts).toBeUndefined();
  });

  it("正在想的那一行替掉末尾笼统的「在动手处理」", () => {
    const trail = trailOf(
      running({
        steps: ["构建"],
        step: 0,
        log: ["在看 src/sections/Hero.vue", "在动手处理"],
      }),
      opts({
        thinking: thinking({ seq: 0, state: "live", startedAt: at, after: 1 }),
      }),
    );
    const subs = trail?.items[0]?.subs?.map((s) => s.text);
    expect(subs).toEqual(["在看 src/sections/Hero.vue"]);
    expect(trail?.items[0]?.thoughts?.map((x) => x.row.lead)).toEqual(["正在思考 · "]);
  });

  it("没有 steps：思考本身也是轨迹的一项，圆点跟着状态", () => {
    const trail = trailOf(
      running({ log: ["在读 #1"] }),
      opts({
        thinking: thinking(
          { seq: 0, state: "done", ms: 9000, after: 1 },
          { seq: 1, state: "live", startedAt: at, after: 1 },
        ),
      }),
    );
    expect(trail?.items.map((i) => i.think !== undefined)).toEqual([false, true, true]);
    expect(trail?.items[1]?.mark).toBe("done");
    expect(trail?.items[2]?.mark).toBe("now");
  });

  it("只有思考、没有流水：也画（不再退回一行摘要）", () => {
    const trail = trailOf(
      running({ summary: "把开场改一版" }),
      opts({ thinking: thinking({ seq: 0, state: "live", startedAt: at }) }),
    );
    expect(trail?.items).toHaveLength(1);
    expect(trail?.items[0]?.think?.lead).toBe("正在思考 · ");
    expect(trail?.items[0]?.quiet).toBeUndefined();
  });

  it("当前步的流水收起时，思考也一起收起（它是流水里的一行）", () => {
    const trail = trailOf(
      running({ steps: ["构建"], step: 0, log: ["在读 #1"] }),
      opts({
        subsOpen: false,
        thinking: thinking({ seq: 0, state: "done", ms: 9000, after: 1 }),
      }),
    );
    expect(trail?.items[0]?.canExpand).toBe(true);
    expect(trail?.items[0]?.subs).toBeUndefined();
    expect(trail?.items[0]?.thoughts).toBeUndefined();
  });

  it("正在想时「现在」那一行不静音（有看得见的东西）", () => {
    const trail = trailOf(
      running({ steps: ["构建"], step: 0 }),
      opts({ thinking: thinking({ seq: 0, state: "live", startedAt: at }) }),
    );
    expect(trail?.items[0]?.quiet).toBeUndefined();
  });
});

describe("已结束的回合：汇总一行，点开逐段列出", () => {
  it("交付那一行下面写「思考 3 段，共 1 分 12 秒」，逐段带步骤名", () => {
    const trail = trailOf(
      ended({ number: 12, summary: "交付 v4 · 回执 1 条", at, outcome: "delivered" }),
      opts({
        thinking: thinking(
          { seq: 0, state: "done", ms: 14_000, step: "读意见" },
          { seq: 1, state: "done", ms: 41_000, step: "改代码" },
          { seq: 2, state: "done", ms: 17_000, step: "自检" },
        ),
      }),
    );
    const group = trail?.items[0]?.thinkingGroup;
    expect(group?.lead).toBe("思考 3 段，共 ");
    expect(group?.time).toBe("1 分 12 秒");
    expect(group?.rows.map((r) => `${r.lead}${r.time}`)).toEqual([
      "读意见时 · 思考了 14 秒",
      "改代码时 · 思考了 41 秒",
      "自检时 · 思考了 17 秒",
    ]);
    expect(group?.rows[1]?.region).toBe("思考原文：改代码时，41 秒");
  });

  it("没有思考：交付那一行下面什么都不多", () => {
    const trail = trailOf(
      ended({ number: 12, summary: "交付 v4", at, outcome: "delivered" }),
      opts(),
    );
    expect(trail?.items[0]?.thinkingGroup).toBeUndefined();
  });

  it("没做完的回合也写汇总（红字原因下面）", () => {
    const trail = trailOf(
      ended({
        number: 7,
        summary: "失败",
        at,
        outcome: "failed",
        reason: "字体缺失",
      }),
      opts({ thinking: thinking({ seq: 0, state: "done", ms: 5000 }) }),
    );
    expect(trail?.items[0]?.thinkingGroup?.time).toBe("5 秒");
  });
});
