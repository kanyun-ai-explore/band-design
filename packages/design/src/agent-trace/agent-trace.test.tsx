import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act } from "react";
import { type Root, createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
// @vitest-environment jsdom
/**
 * AgentTrace 组件（`./components` 子路径）：把 `trailOf` 的视图模型画出来，交互只有两处——当前步收起 / 展开流水、
 * 「看全部 N 行」。这里测画法与交互；`trailOf` 的行为（每种状态折成什么）在 `trail.test.ts`。
 */
import type { TurnState } from "../types";
import { AgentTrace, type AgentTraceProps } from "./index";
import type { ThinkingActions, ThinkingSegment } from "./thinking";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;
let host: HTMLElement | undefined;
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
});

const at = "2026-11-09T10:00:00.000Z";

const opts = {
  elapsed: 80_000,
  name: (id: string) => (id === "rondo" ? "Rondo" : id),
  stageName: (id: string) => ({ draft: "草稿", review: "评审" })[id] ?? id,
};

async function mount(turn: TurnState, extra: Partial<AgentTraceProps> = {}): Promise<HTMLElement> {
  const el = document.createElement("div");
  host = el;
  document.body.append(el);
  root = createRoot(el);
  await act(async () => {
    root?.render(<AgentTrace turn={turn} {...opts} {...extra} />);
  });
  return el;
}

const running: TurnState = {
  current: {
    changeRequestId: "cr-1",
    number: 9,
    agent: "rondo",
    threadIds: [],
    summary: "把开场改一版",
    steps: ["读意见", "改页面", "构建"],
    step: 1,
    log: ["在读 #1 · 意见", "在改 src/Hero.vue"],
    activity: { note: "首屏换成新文案", action: "在动手处理", at },
  },
  last: null,
  queue: [],
};

describe("AgentTrace", () => {
  it("运行中：头部写回合与进度，步骤带状态，当前那一步能收起 / 展开流水", async () => {
    const el = await mount(running);
    expect(el.querySelector(".band-plugin-react-trace-head")?.textContent).toContain(
      "回合 #9 · Rondo",
    );
    expect(el.querySelector(".band-plugin-react-trace-count")?.textContent).toBe("1/3");
    const steps = [...el.querySelectorAll(".band-plugin-react-trace-step")];
    expect(steps.map((s) => s.getAttribute("data-state"))).toEqual(["done", "now", "next"]);
    // 流水就在这一步下面，细节只说 agent 那句话（动作不重复）
    expect(steps[1]?.textContent).toContain("首屏换成新文案");
    expect(steps[1]?.textContent).not.toContain("首屏换成新文案 · 在动手处理");
    const toggle = el.querySelector<HTMLButtonElement>(".band-plugin-react-trace-toggle");
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    expect(steps[1]?.textContent).toContain("在改 src/Hero.vue");
    await act(async () => toggle?.click());
    expect(el.querySelector(".band-plugin-react-trace-toggle")?.getAttribute("aria-expanded")).toBe(
      "false",
    );
    expect(el.querySelector(".band-plugin-react-trace-subs")).toBeNull();
  });

  it("没有 steps：流水就是轨迹，长流水给「看全部 N 行」，点了展开", async () => {
    const log = Array.from({ length: 9 }, (_, i) => `第 ${i} 行`);
    const current = running.current;
    if (!current) throw new Error("夹具缺 current");
    const el = await mount({ ...running, current: { ...current, steps: [], step: 0, log } });
    expect(el.querySelectorAll(".band-plugin-react-trace-step")).toHaveLength(6);
    const more = el.querySelector<HTMLButtonElement>(".band-plugin-react-trace-more");
    expect(more?.textContent).toBe("看全部 9 行");
    await act(async () => more?.click());
    expect(el.querySelectorAll(".band-plugin-react-trace-step")).toHaveLength(9);
    expect(el.querySelector(".band-plugin-react-trace-more")?.textContent).toBe("只看最近几行");
  });

  it("失败可重试：写没做完与原因，指去回合栏重试，不自己放重试按钮", async () => {
    const el = await mount({
      current: null,
      last: {
        number: 7,
        summary: "字体缺失，没导出来",
        at,
        outcome: "failed",
        reason: "字体缺失，没导出来",
        retryStage: "draft",
      },
      queue: [],
    });
    const item = el.querySelector(".band-plugin-react-trace-step");
    expect(item?.getAttribute("data-state")).toBe("failed");
    expect(item?.textContent).toContain("回合 #7 没做完");
    expect(item?.textContent).toContain("字体缺失，没导出来");
    expect(el.querySelector(".band-plugin-react-trace-banner")?.textContent).toContain(
      "在回合栏点「重试」，重跑「草稿」这一步",
    );
    expect(el.querySelector("button")).toBeNull();
  });

  it("门禁等待：交付之后写等哪个阶段批，徽标写门禁", async () => {
    const el = await mount(
      {
        current: null,
        last: { number: 8, summary: "交付 v8", at, outcome: "delivered" },
        queue: [],
      },
      { gate: "review" },
    );
    const items = [...el.querySelectorAll(".band-plugin-react-trace-step")];
    expect(items.map((s) => s.getAttribute("data-state"))).toEqual(["done", "wait"]);
    expect(items[1]?.textContent).toContain("等「评审」批准");
    expect(items[1]?.textContent).toContain("门禁");
    expect(items[1]?.textContent).toContain("批准前不进下一阶段");
  });

  it("组件只画轨迹本身：根不滚动、不带外层留白（滚动与 padding 由容器给）", async () => {
    await mount(running);
    // vitest 里 CSS import 是空模块、注入只发生在构建产物——直接读样式表原文（同一份文件随模块注入）
    const css = readFileSync(join(process.cwd(), "src/agent-trace/agent-trace.css"), "utf8")
      // 先剥掉注释，别让头注里的字（如「padding」）混进规则的断言
      .replace(/\/\*[\s\S]*?\*\//g, "");
    const rootRule = /\.band-plugin-react-trace\s*\{([^}]*)\}/.exec(css)?.[1];
    expect(rootRule, "组件根规则要在样式表里").toBeDefined();
    // 组件根只管排版：不接管滚动、不设外边距（双层容器的回归守卫）
    expect(rootRule).not.toContain("overflow");
    expect(rootRule).not.toContain("padding");
    // 调用方（插件外壳 / 设计站舞台）才是滚动容器：组件自己的类名只有这一条裸规则
    expect(css.match(/\.band-plugin-react-trace[^-{\w]/g)?.length ?? 0).toBe(1);
  });

  it("还没跑过回合：画调用方给的空态", async () => {
    const el = await mount({ current: null, last: null, queue: [] });
    expect(el.querySelector(".band-plugin-react-trace")).toBeNull();
    expect(el.textContent).toBe("");
    const withEmpty = document.createElement("div");
    host = withEmpty;
    document.body.append(withEmpty);
    root = createRoot(withEmpty);
    await act(async () => {
      root?.render(
        <AgentTrace
          turn={{ current: null, last: null, queue: [] }}
          {...opts}
          empty={<p>还没有回合</p>}
        />,
      );
    });
    expect(withEmpty.textContent).toContain("还没有回合");
  });
});

const ended = (last: TurnState["last"], extra: Partial<AgentTraceProps> = {}) =>
  mount({ current: null, last, queue: [] }, extra);

const RUNNING_IDS = {
  steps: ["读意见", "改代码", "构建"],
  step: 2,
  log: ["先看一下首屏现在的写法。", "在看 src/sections/Hero.vue", "在动手处理"],
};

/** 按钮上的字（去掉行尾那个 ▾）。 */
const label = (b: HTMLElement): string => (b.textContent ?? "").replace("▾", "").trim();

/** 收着时的一行思考：按钮、名字、aria。 */
function thinkButton(el: HTMLElement, name: string): HTMLButtonElement | undefined {
  return [...el.querySelectorAll<HTMLButtonElement>(".band-plugin-react-trace-think")].find(
    (b) => label(b) === name,
  );
}

const thinkLabels = (el: HTMLElement): string[] =>
  [...el.querySelectorAll<HTMLElement>(".band-plugin-react-trace-think")].map(label);

describe("思考：运行中", () => {
  it("想完的段排在流水里，正在想的那一行替掉「在动手处理」，都默认收着", async () => {
    const el = await mount(
      {
        current: {
          changeRequestId: "cr-1",
          number: 9,
          agent: "rondo",
          threadIds: [],
          summary: "把开场改一版",
          ...RUNNING_IDS,
          activity: { note: "首屏标题换成新文案，再构建一次看效果。", at },
        },
        last: null,
        queue: [],
      },
      {
        thinking: {
          segments: [
            { seq: 0, state: "done", ms: 9000, after: 2, step: "构建" },
            { seq: 1, state: "live", startedAt: new Date(Date.now() - 12_000).toISOString() },
          ],
        },
      },
    );
    const subs = [...el.querySelectorAll(".band-plugin-react-trace-subs > *")];
    // 「在动手处理」被正在想的那一行替掉
    expect(subs.some((n) => n.textContent?.includes("在动手处理"))).toBe(false);
    expect(thinkLabels(el)).toEqual(["思考了 9 秒", "正在思考 · 12 秒"]);
    const done = thinkButton(el, "思考了 9 秒");
    expect(done?.getAttribute("aria-expanded")).toBe("false");
    expect(done?.getAttribute("aria-controls")).toBeTruthy();
    // 正文点开前不在 DOM 里
    expect(el.querySelector(".band-plugin-react-trace-thought")).toBeNull();
  });

  it("没有 thinking：轨迹与没有思考的版本一样（没有思考按钮，也不替「在动手处理」）", async () => {
    const el = await mount({
      current: {
        changeRequestId: "cr-1",
        number: 9,
        agent: "rondo",
        threadIds: [],
        summary: "把开场改一版",
        ...RUNNING_IDS,
        activity: { note: "首屏标题换成新文案，再构建一次看效果。", at },
      },
      last: null,
      queue: [],
    });
    expect(el.querySelector(".band-plugin-react-trace-think")).toBeNull();
    expect(el.querySelector(".band-plugin-react-trace-subs")?.textContent).toContain("在动手处理");
  });

  it("点开：region 名字带「思考原文」，读写走回调，收起再收起（open / close 各一次）", async () => {
    const opened: ThinkingSegment[] = [];
    const closed: ThinkingSegment[] = [];
    const actions: ThinkingActions = {
      open: (s) => opened.push(s),
      close: (s) => closed.push(s),
    };
    const el = await mount(
      {
        current: {
          changeRequestId: "cr-1",
          number: 9,
          agent: "rondo",
          threadIds: [],
          summary: "把开场改一版",
          ...RUNNING_IDS,
        },
        last: null,
        queue: [],
      },
      {
        thinking: { segments: [{ seq: 0, state: "done", ms: 9000, after: 3 }] },
        thinkingActions: actions,
      },
    );
    const button = thinkButton(el, "思考了 9 秒");
    await act(async () => button?.click());
    const region = el.querySelector(".band-plugin-react-trace-thought");
    // <section aria-label> 本身就是一个 region（不用再写 role）
    expect(region?.tagName).toBe("SECTION");
    expect(region?.getAttribute("aria-label")).toBe("思考原文：9 秒");
    expect(region?.textContent).toContain("正在读取思考…");
    expect(region?.hasAttribute("aria-busy")).toBe(true);
    expect(opened.map((s) => s.seq)).toEqual([0]);
    expect(button?.getAttribute("aria-expanded")).toBe("true");
    await act(async () => button?.click());
    expect(el.querySelector(".band-plugin-react-trace-thought")).toBeNull();
    expect(closed.map((s) => s.seq)).toEqual([0]);
  });

  it("整个轨迹卸下：开着的段也调 close（浮层关闭即退订）", async () => {
    const closed: number[] = [];
    const el = await mount(
      {
        current: {
          changeRequestId: "cr-1",
          number: 9,
          agent: "rondo",
          threadIds: [],
          summary: "把开场改一版",
          ...RUNNING_IDS,
        },
        last: null,
        queue: [],
      },
      {
        thinking: { segments: [{ seq: 3, state: "done", ms: 9000, after: 3 }] },
        thinkingActions: { close: (s) => closed.push(s.seq) },
      },
    );
    await act(async () => thinkButton(el, "思考了 9 秒")?.click());
    await act(async () => root?.unmount());
    expect(closed).toEqual([3]);
  });
});

describe("思考：正文的十四态", () => {
  const liveTurn = {
    current: {
      changeRequestId: "cr-1",
      number: 9,
      agent: "rondo",
      threadIds: [],
      summary: "把开场改一版",
      steps: ["构建"],
      step: 0,
      log: ["在看 src/sections/Hero.vue", "在动手处理"],
      startedAt: at,
      activity: { note: "首屏标题换成新文案", at },
    },
    last: null,
    queue: [],
  } satisfies TurnState;

  it("读取中：一句话 + aria-busy，没有底部按钮", async () => {
    const el = await mount(liveTurn, {
      thinking: {
        segments: [
          {
            seq: 0,
            state: "live",
            startedAt: new Date(Date.now() - 80_000).toISOString(),
            read: "loading",
          },
        ],
      },
    });
    await act(async () =>
      el.querySelector<HTMLButtonElement>(".band-plugin-react-trace-think")?.click(),
    );
    const region = el.querySelector(".band-plugin-react-trace-thought");
    expect(region?.getAttribute("aria-label")).toBe("思考原文：进行中");
    expect(region?.hasAttribute("aria-busy")).toBe(true);
    expect(region?.textContent).toContain("正在读取思考…");
    expect(region?.querySelector("button")).toBeNull();
  });

  it("读到实时正文：正文 + 末尾呼吸点，没有复制（进行中的段不给复制）", async () => {
    const el = await mount(liveTurn, {
      thinking: {
        segments: [{ seq: 0, state: "live", startedAt: at, body: "构建出了一个警告……" }],
      },
    });
    await act(async () =>
      el.querySelector<HTMLButtonElement>(".band-plugin-react-trace-think")?.click(),
    );
    const region = el.querySelector(".band-plugin-react-trace-thought");
    expect(region?.textContent).toContain("构建出了一个警告");
    expect(region?.querySelector(".band-plugin-react-trace-thought-live")).not.toBeNull();
    expect(region?.querySelector("button")).toBeNull();
  });

  it("读取失败：无法读取此段思考。+ 重试，点了走回调", async () => {
    let retried: number | undefined;
    const el = await ended(
      { number: 12, summary: "交付 v4", at, outcome: "delivered" },
      {
        thinking: { segments: [{ seq: 0, state: "done", ms: 5000, read: "failed" }] },
        thinkingActions: {
          retry: (s) => {
            retried = s.seq;
          },
        },
      },
    );
    // 先点开汇总，再点开那一段
    await act(async () =>
      el.querySelector<HTMLButtonElement>(".band-plugin-react-trace-think")?.click(),
    );
    await act(async () =>
      el.querySelectorAll<HTMLButtonElement>(".band-plugin-react-trace-think")[1]?.click(),
    );
    const retry = el.querySelector<HTMLButtonElement>(
      ".band-plugin-react-trace-thought-foot button",
    );
    expect(el.querySelector(".band-plugin-react-trace-thought")?.textContent).toContain(
      "无法读取此段思考。",
    );
    expect(retry?.textContent).toBe("重试");
    await act(async () => retry?.click());
    expect(retried).toBe(0);
  });

  it("很长：收成 9 行（data-clamp），底部「显示全部（共 2.4 万字）」与「复制」，点了展开并续页", async () => {
    const body = Array.from({ length: 12 }, (_, i) => `第 ${i} 行`).join("\n");
    let more = 0;
    let copied = 0;
    const el = await ended(
      { number: 12, summary: "交付 v4", at, outcome: "delivered" },
      {
        thinking: {
          segments: [{ seq: 0, state: "done", ms: 185_000, body, more: true, chars: 24_000 }],
        },
        thinkingActions: {
          more: () => {
            more += 1;
          },
          copy: () => {
            copied += 1;
          },
        },
      },
    );
    await act(async () =>
      el.querySelector<HTMLButtonElement>(".band-plugin-react-trace-think")?.click(),
    );
    await act(async () =>
      el.querySelectorAll<HTMLButtonElement>(".band-plugin-react-trace-think")[1]?.click(),
    );
    const p = el.querySelector(".band-plugin-react-trace-thought-body");
    expect(p?.hasAttribute("data-clamp")).toBe(true);
    const buttons = [
      ...el.querySelectorAll<HTMLButtonElement>(".band-plugin-react-trace-thought-foot button"),
    ];
    expect(buttons.map((b) => b.textContent)).toEqual(["显示全部（共 2.4 万字）", "复制"]);
    await act(async () => buttons[0]?.click());
    expect(
      el.querySelector(".band-plugin-react-trace-thought-body")?.hasAttribute("data-clamp"),
    ).toBe(false);
    expect(more).toBe(1);
    const copy = [
      ...el.querySelectorAll<HTMLButtonElement>(".band-plugin-react-trace-thought-foot button"),
    ].at(-1);
    await act(async () => copy?.click());
    expect(copied).toBe(1);
  });

  it("无法显示 / 过期：一句话，没有复制按钮", async () => {
    const el = await ended(
      { number: 12, summary: "交付 v4", at, outcome: "delivered" },
      {
        thinking: {
          segments: [
            { seq: 0, state: "withheld" },
            { seq: 1, state: "expired" },
          ],
        },
      },
    );
    // 汇总那一行收着；点开后是两段
    expect(thinkLabels(el)).toEqual(["思考 2 段，共 0 秒"]);
    await act(async () =>
      el.querySelector<HTMLButtonElement>(".band-plugin-react-trace-think")?.click(),
    );
    expect(thinkLabels(el)).toEqual(["思考 2 段，共 0 秒", "思考了 0 秒", "思考了 0 秒"]);
    await act(async () =>
      el.querySelectorAll<HTMLButtonElement>(".band-plugin-react-trace-think")[1]?.click(),
    );
    expect(el.querySelector(".band-plugin-react-trace-thought")?.textContent).toContain(
      "此段思考无法显示：模型仅提供了加密内容，或内容不适合显示。",
    );
    expect(
      el.querySelector(".band-plugin-react-trace-thought")?.querySelector("button"),
    ).toBeNull();
    await act(async () =>
      el.querySelectorAll<HTMLButtonElement>(".band-plugin-react-trace-think")[2]?.click(),
    );
    const regions = [...el.querySelectorAll(".band-plugin-react-trace-thought")];
    expect(regions).toHaveLength(2);
    expect(regions[1]?.textContent).toContain("此段思考已超过保留期，内容已删除。");
  });
});

describe("思考：已结束的回合", () => {
  it("「回合 #12 已交付」下面一行「思考 3 段，共 1 分 12 秒」，收着；点开按步骤列出各段", async () => {
    const el = await ended(
      { number: 12, summary: "交付 v4 · 回执 1 条", at, outcome: "delivered" },
      {
        thinking: {
          segments: [
            { seq: 0, state: "done", ms: 14_000, step: "读意见" },
            { seq: 1, state: "done", ms: 41_000, step: "改代码", body: "三个按钮……" },
            { seq: 2, state: "done", ms: 17_000, step: "自检" },
          ],
        },
      },
    );
    const summary = el.querySelector<HTMLButtonElement>(".band-plugin-react-trace-think");
    expect(summary && label(summary)).toBe("思考 3 段，共 1 分 12 秒");
    expect(summary?.getAttribute("aria-expanded")).toBe("false");
    await act(async () => summary?.click());
    expect(thinkLabels(el)).toEqual([
      "思考 3 段，共 1 分 12 秒",
      "读意见时 · 思考了 14 秒",
      "改代码时 · 思考了 41 秒",
      "自检时 · 思考了 17 秒",
    ]);
    await act(async () =>
      el.querySelectorAll<HTMLButtonElement>(".band-plugin-react-trace-think")[2]?.click(),
    );
    const region = el.querySelector(".band-plugin-react-trace-thought");
    expect(region?.getAttribute("aria-label")).toBe("思考原文：改代码时，41 秒");
    expect(region?.textContent).toContain("三个按钮");
  });

  it("被切的那一段：正文照常，底下写「之后的思考超出本回合的保存上限，未保存。」", async () => {
    const el = await ended(
      { number: 9, summary: "交付 v4", at, outcome: "delivered" },
      {
        thinking: {
          segments: [{ seq: 0, state: "truncated", ms: 185_000, body: "构建报错：…" }],
        },
      },
    );
    await act(async () =>
      el.querySelector<HTMLButtonElement>(".band-plugin-react-trace-think")?.click(),
    );
    await act(async () =>
      el.querySelectorAll<HTMLButtonElement>(".band-plugin-react-trace-think")[1]?.click(),
    );
    const foot = el.querySelector(".band-plugin-react-trace-thought-foot");
    expect(foot?.textContent).toContain("之后的思考超出本回合的保存上限，未保存。");
    expect(foot?.querySelector(".band-plugin-react-trace-thought-note")).not.toBeNull();
  });
});

describe("思考：不对既有调用方产生影响", () => {
  it("给一个空的 thinking：与没给时逐元素一致", async () => {
    const base = {
      current: {
        changeRequestId: "cr-1",
        number: 9,
        agent: "rondo",
        threadIds: [],
        summary: "把开场改一版",
        ...RUNNING_IDS,
        activity: { note: "首屏标题换成新文案", at },
      },
      last: null,
      queue: [],
    } satisfies TurnState;
    // 两个根各有各的 useId 前缀：比对前把它们抹掉
    const norm = (html: string) => html.replace(/_r_[a-z0-9]+_/g, "_r_");
    const withoutThinking = await mount(base);
    const html1 = norm(withoutThinking.innerHTML);
    await act(async () => root?.unmount());
    host?.remove();
    const withEmpty = await mount(base, { thinking: { segments: [] } });
    expect(norm(withEmpty.innerHTML)).toBe(html1);
  });

  it("触屏样式在：整行可点 44 高、▾ 24 见方、正文块底部按钮 44（样式表原文断言）", async () => {
    await mount(running);
    const css = readFileSync(
      join(process.cwd(), "src/agent-trace/agent-trace.css"),
      "utf8",
    ).replace(/\/\*[\s\S]*?\*\//g, "");
    const coarse = /@media\s*\(\s*pointer:\s*coarse\s*\)\s*\{([\s\S]*?)\n\}/.exec(css)?.[1];
    expect(coarse, "触屏那一段要在样式表里").toBeDefined();
    expect(coarse).toContain("min-height: var(--control-h-lg");
    expect(coarse).toContain("width: 24px");
    expect(coarse).toContain("height: 24px");
    expect(coarse).toContain("font-size: 16px");
  });
});
