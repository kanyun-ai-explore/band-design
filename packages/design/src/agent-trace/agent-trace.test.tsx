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
import { AgentTrace } from "./index";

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

async function mount(turn: TurnState, gate?: string): Promise<HTMLElement> {
  const el = document.createElement("div");
  host = el;
  document.body.append(el);
  root = createRoot(el);
  await act(async () => {
    root?.render(<AgentTrace turn={turn} {...opts} {...(gate ? { gate } : {})} />);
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
      "review",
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
