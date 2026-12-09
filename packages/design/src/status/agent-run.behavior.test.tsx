import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// @vitest-environment jsdom
/**
 * AgentRun 的行为用例：设计站（band-design 仓库）`components/agent-run.md`「行为」里的每一行对应本文件的一条用例，顺序一致。
 * 组件只认 props（不读 ctx），所以这里直接渲染，不装测试台；「停止」是宿主塞进来的插槽，用例里用一个按钮代替。
 */
import type { MemberView, TurnState } from "../types";
import { AgentRun, type AgentRunTurn } from "./AgentRun";

const START = "2026-11-15T00:00:00.000Z";
const MIN = 60_000;
const members: MemberView[] = [
  { actor: { kind: "human", id: "u1" }, displayName: "林远", roles: ["editor"] },
  { actor: { kind: "agent", id: "translator" }, displayName: "译者", roles: [] },
];
const turn: AgentRunTurn = {
  changeRequestId: "cr-1",
  agent: "rondo",
  startedAt: START,
  summary: "处理意见 #4",
  activity: { note: "标题字号调大一号。", action: "在改 index.html" },
  steps: [],
  step: 0,
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(Date.parse(START) + 80_000);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const status = () => screen.getByRole("status");

describe("AgentRun 行为", () => {
  it("读屏：是只读状态区（<output>），名字写「<名字>正在处理」；用时不进播报", () => {
    render(<AgentRun turn={turn} members={members} />);
    expect(status().tagName).toBe("OUTPUT");
    expect(status().getAttribute("aria-label")).toBe("Rondo正在处理");
    expect(
      status().querySelector(".band-plugin-react-status-elapsed")?.getAttribute("aria-hidden"),
    ).toBe("true");
  });

  it("名字：成员表里有就用显示名，还没有时 Rondo 写「Rondo」、其余写「Agent」加短 id", () => {
    const r = render(<AgentRun turn={{ ...turn, agent: "translator" }} members={members} />);
    expect(status().getAttribute("aria-label")).toBe("译者正在处理");
    r.rerender(<AgentRun turn={{ ...turn, agent: "helper" }} members={undefined} />);
    expect(status().getAttribute("aria-label")).toBe("Agent helper正在处理");
  });

  it("名字后的一小段：给了 `context` 写在名字后面，不给就只有名字", () => {
    const r = render(<AgentRun turn={turn} members={members} context="回合 #3" />);
    expect(status().querySelector(".band-plugin-react-status-context")?.textContent).toBe(
      "回合 #3",
    );
    r.rerender(<AgentRun turn={turn} members={members} />);
    expect(status().querySelector(".band-plugin-react-status-context")).toBeNull();
  });

  it("正文：取 `activity.note`（agent 写给成员的话）", () => {
    render(<AgentRun turn={turn} members={members} />);
    expect(status().querySelector(".band-plugin-react-status-note")?.textContent).toBe(
      "标题字号调大一号。",
    );
  });

  it("正文：旧宿主没给 `activity` 时退回回合摘要", () => {
    const { activity: _a, ...bare } = turn;
    render(<AgentRun turn={bare} members={members} />);
    expect(status().querySelector(".band-plugin-react-status-note")?.textContent).toBe(
      "处理意见 #4",
    );
  });

  it("正文：给了 `activity` 却没有 `note`，不画正文（不退回摘要，免得出现孤立的「#N」）", () => {
    render(
      <AgentRun turn={{ ...turn, activity: { action: "在改 index.html" } }} members={members} />,
    );
    expect(status().querySelector(".band-plugin-react-status-note")).toBeNull();
    expect(status().textContent).not.toContain("处理意见 #4");
  });

  it("当前动作：`activity.action` 写在正文下面一行，没有就不画", () => {
    const r = render(<AgentRun turn={turn} members={members} />);
    expect(status().querySelector(".band-plugin-react-status-action")?.textContent).toBe(
      "在改 index.html",
    );
    r.rerender(<AgentRun turn={{ ...turn, activity: { note: "好。" } }} members={members} />);
    expect(status().querySelector(".band-plugin-react-status-action")).toBeNull();
  });

  it("用时：按 `startedAt` 自己走表，每秒一格", () => {
    render(<AgentRun turn={turn} members={members} />);
    expect(status().textContent).toContain("已用 1 分 20 秒");
    act(() => {
      vi.advanceTimersByTime(5_000);
    });
    expect(status().textContent).toContain("已用 1 分 25 秒");
  });

  it("用时：没有 `startedAt`（或读不出）不显示用时", () => {
    const r = render(<AgentRun turn={{ ...turn, startedAt: undefined }} members={members} />);
    expect(status().textContent).not.toContain("已用");
    r.rerender(<AgentRun turn={{ ...turn, startedAt: "不是时间" }} members={members} />);
    expect(status().textContent).not.toContain("已用");
  });

  it("步骤：给了就列出来；已做完、正在做、还没到分别标 done / now / next，正在做的带 aria-current", () => {
    render(
      <AgentRun
        turn={{ ...turn, steps: ["读素材", "改页面", "交付"], step: 1 }}
        members={members}
      />,
    );
    const items = [...status().querySelectorAll("li")];
    expect(items.map((li) => li.getAttribute("data-state"))).toEqual(["done", "now", "next"]);
    expect(items.map((li) => li.getAttribute("aria-current"))).toEqual([null, "step", null]);
  });

  it("步骤：画成简单清单——做完的带勾与读屏「已完成」，在做什么那一句挂在正在做的那一步下面，不另起正文与动作行", () => {
    render(
      <AgentRun
        turn={{ ...turn, steps: ["读素材", "改页面", "交付"], step: 1 }}
        members={members}
      />,
    );
    const items = [...status().querySelectorAll("li")];
    expect(items[0]?.querySelector(".band-plugin-react-status-mark svg")).not.toBeNull();
    expect(items[0]?.textContent).toBe("读素材（已完成）");
    expect(items[1]?.querySelector(".band-plugin-react-status-now")?.textContent).toBe(
      "标题字号调大一号。",
    );
    expect(items[2]?.querySelector(".band-plugin-react-status-now")).toBeNull();
    expect(status().querySelector(".band-plugin-react-status-note")).toBeNull();
    expect(status().querySelector(".band-plugin-react-status-action")).toBeNull();
  });

  it("步骤：没有正文（带 say 的 agent）时，正在做的那一步下面写当前动作", () => {
    render(
      <AgentRun
        turn={{ ...turn, say: [], steps: ["读素材", "改页面"], step: 1 }}
        members={members}
      />,
    );
    expect(
      status().querySelector("[aria-current] .band-plugin-react-status-now")?.textContent,
    ).toBe("在改 index.html");
  });

  it("步骤：都做完了还在收尾（step 越界），或有人点了停止：正文与动作行照旧写，不挂进清单", () => {
    const r = render(
      <AgentRun turn={{ ...turn, steps: ["读素材", "改页面"], step: 2 }} members={members} />,
    );
    expect(status().querySelector(".band-plugin-react-status-note")?.textContent).toBe(
      "标题字号调大一号。",
    );
    expect(status().querySelector(".band-plugin-react-status-action")?.textContent).toBe(
      "在改 index.html",
    );
    expect(status().querySelector(".band-plugin-react-status-now")).toBeNull();
    r.rerender(
      <AgentRun
        turn={{ ...turn, steps: ["读素材", "改页面"], step: 1, stopping: { by: "u1" } }}
        members={members}
      />,
    );
    expect(status().querySelector(".band-plugin-react-status-note")?.textContent).toBe(
      "林远 点了停止，正在停下…",
    );
    expect(status().querySelector(".band-plugin-react-status-now")).toBeNull();
    // 立即发送停下的：宿主给的那一句换掉缺省说法（插话与排队稿）
    r.rerender(
      <AgentRun
        turn={{ ...turn, stopping: { by: "u1" } }}
        members={members}
        stopNote="林远 要先做下一条，正在停下…"
      />,
    );
    expect(status().querySelector(".band-plugin-react-status-note")?.textContent).toBe(
      "林远 要先做下一条，正在停下…",
    );
  });

  it("步骤：没有步骤不画列表", () => {
    render(<AgentRun turn={turn} members={members} />);
    expect(status().querySelector("ol")).toBeNull();
  });

  it("长回合：已用超过阈值且离最后进展也超过阈值，才写「已 N 分钟没有新进展」", () => {
    const stall = {
      lastProgressAt: new Date(Date.parse(START) + MIN).toISOString(),
      stallMs: 10 * MIN,
      noProgressMs: 5 * MIN,
    };
    const r = render(<AgentRun turn={{ ...turn, stall }} members={members} />);
    expect(status().textContent).not.toContain("没有新进展");
    act(() => {
      vi.advanceTimersByTime(19 * MIN);
    });
    expect(status().textContent).toContain("已 19 分钟没有新进展，可以继续等，也可以停下");
    r.rerender(<AgentRun turn={{ ...turn, stall, stopping: { by: "u1" } }} members={members} />);
    expect(status().textContent).not.toContain("没有新进展");
  });

  it("正在停下：正文换成「<谁> 点了停止，正在停下…」，动作行与用时照旧", () => {
    render(<AgentRun turn={{ ...turn, stopping: { by: "u1" } }} members={members} />);
    expect(status().textContent).toContain("林远 点了停止，正在停下…");
    expect(status().textContent).not.toContain("标题字号调大一号。");
    expect(status().textContent).toContain("在改 index.html");
    expect(status().textContent).toContain("已用 1 分 20 秒");
  });

  it("停止插槽：给了 `stop` 画在状态下面（不在 <output> 里面，读屏播报区之外）", () => {
    render(<AgentRun turn={turn} members={members} stop={<button type="button">停止</button>} />);
    const btn = screen.getByRole("button", { name: "停止" });
    expect(status().contains(btn)).toBe(false);
    expect(btn.parentElement?.className).toBe("band-plugin-react-status-stop");
    expect(status().nextElementSibling).toBe(btn.parentElement);
  });

  it("入口插槽：给了 `trace` 画在最下面一行（读屏播报区之外，在「停止」后面）；不给没有这一行", () => {
    const r = render(
      <AgentRun
        turn={turn}
        members={members}
        stop={<button type="button">停止</button>}
        trace={<button type="button">执行过程</button>}
      />,
    );
    const link = screen.getByRole("button", { name: "执行过程" });
    expect(status().contains(link)).toBe(false);
    expect(link.parentElement?.className).toBe("band-plugin-react-status-foot");
    expect(link.parentElement?.previousElementSibling?.className).toBe(
      "band-plugin-react-status-stop",
    );
    r.rerender(<AgentRun turn={turn} members={members} />);
    expect(r.container.querySelector(".band-plugin-react-status-foot")).toBeNull();
  });

  it("停止插槽：不给 `stop` 没有这一块", () => {
    const r = render(<AgentRun turn={turn} members={members} />);
    expect(r.container.querySelector(".band-plugin-react-status-stop")).toBeNull();
  });

  it("停止插槽：给的是 false（`can && <StopTurn/>` 的写法）等于没给：不画空块，也不标回合", () => {
    const r = render(<AgentRun turn={turn} members={members} stop={false} />);
    expect(r.container.querySelector(".band-plugin-react-status-stop")).toBeNull();
    expect(status().hasAttribute("data-band-turn-status")).toBe(false);
  });

  it("停止插槽：正在停下时不画（那句话已经说明白了）", () => {
    const r = render(
      <AgentRun
        turn={{ ...turn, stopping: { by: "u1" } }}
        members={members}
        stop={<button type="button">停止</button>}
      />,
    );
    expect(r.container.querySelector(".band-plugin-react-status-stop")).toBeNull();
  });

  it("回合标记：给了 `stop` 就在外层标 data-band-turn-status（值是回合 id），不给不标", () => {
    const r = render(<AgentRun turn={turn} members={members} stop={<i />} />);
    expect(status().getAttribute("data-band-turn-status")).toBe("cr-1");
    r.rerender(<AgentRun turn={turn} members={members} />);
    expect(status().hasAttribute("data-band-turn-status")).toBe(false);
  });

  it("回合标记：`stopOnPage` 可以单独指定（宿主因没有权限没放 `stop`，仍占住回合栏的位置）", () => {
    const r = render(<AgentRun turn={turn} members={members} stopOnPage />);
    expect(status().getAttribute("data-band-turn-status")).toBe("cr-1");
    r.rerender(<AgentRun turn={turn} members={members} stop={<i />} stopOnPage={false} />);
    expect(status().hasAttribute("data-band-turn-status")).toBe(false);
  });

  it("数据：宿主的回合状态（`TurnState.current`）不用转换就能直接传", () => {
    const current: NonNullable<TurnState["current"]> = {
      changeRequestId: "cr-2",
      number: 3,
      agent: "rondo",
      threadIds: [],
      summary: "首次产出",
      steps: ["读素材"],
      step: 0,
      log: [],
      startedAt: START,
    };
    render(<AgentRun turn={current} members={members} />);
    expect(status().textContent).toContain("首次产出");
  });

  it("带 say 的 agent（turn.say 给了，哪怕空数组）：只显示工具翻译，不写一句话；点了停止的那句照写；没给 say 照旧", () => {
    const r = render(<AgentRun turn={{ ...turn, say: [] }} members={members} />);
    expect(status().textContent).toContain("在改 index.html");
    expect(status().textContent).not.toContain("标题字号调大一号。");
    r.rerender(<AgentRun turn={{ ...turn, say: [], stopping: { by: "u1" } }} members={members} />);
    expect(status().textContent).toContain("林远 点了停止，正在停下…");
    r.rerender(<AgentRun turn={turn} members={members} />);
    expect(status().textContent).toContain("标题字号调大一号。");
  });

  it("要等多久、能不能先走：有参考写「一般约 N 分钟」，长回合加「可以先离开」；超过平时 2 倍换「比平时久」", () => {
    const wait = () => status().querySelector(".band-plugin-react-status-wait")?.textContent;
    // 已用 1 分 20 秒、平时 3 分钟：参考 + 交付后有人处理的那半句
    const r = render(<AgentRun turn={{ ...turn, usualMs: 3 * MIN }} members={members} />);
    expect(wait()).toBe("一般约 3 分钟 · 可以先离开，做好了会在「待我处理」提醒你");
    // 交付后没人要处理（自由创作）：不许诺提醒
    r.rerender(
      <AgentRun
        turn={{ ...turn, usualMs: 3 * MIN, deliveryNotifiesNobody: true }}
        members={members}
      />,
    );
    expect(wait()).toBe("一般约 3 分钟 · 可以先离开，做好了会出现在这里，首页也能看到");
    // 阶段声明的区间优先于中位数
    r.rerender(
      <AgentRun turn={{ ...turn, usualMs: 3 * MIN }} members={members} estimateMinutes={[3, 8]} />,
    );
    expect(wait()).toMatch(/^一般 3–8 分钟 · /);
    // 已用 1 分 20 秒 > 2 × 30 秒
    r.rerender(<AgentRun turn={{ ...turn, usualMs: 30_000 }} members={members} />);
    expect(wait()).toMatch(/^比平时久（通常不到 1 分钟） · 可以先离开/);
  });

  it("短回合不劝人走：参考不到 2 分钟、已用不到 1 分钟只写参考；什么都没有就不画这一行", () => {
    vi.setSystemTime(Date.parse(START) + 20_000);
    const wait = () => status().querySelector(".band-plugin-react-status-wait")?.textContent;
    const r = render(<AgentRun turn={{ ...turn, usualMs: 40_000 }} members={members} />);
    expect(wait()).toBe("一般不到 1 分钟");
    r.rerender(<AgentRun turn={turn} members={members} />);
    expect(wait()).toBeUndefined();
  });

  it("很久没进展时整行不画（「已 N 分钟没有新进展」是「比平时久」的升级，已说能继续等或停下）；正在停下时也不画", () => {
    vi.setSystemTime(Date.parse(START) + 14 * MIN);
    const stall = { lastProgressAt: START, stallMs: 10 * MIN, noProgressMs: 5 * MIN };
    const wait = () => status().querySelector(".band-plugin-react-status-wait")?.textContent;
    const r = render(<AgentRun turn={{ ...turn, usualMs: 3 * MIN, stall }} members={members} />);
    expect(status().textContent).toContain("没有新进展");
    expect(wait()).toBeUndefined();
    expect(status().textContent).not.toContain("比平时久");
    r.rerender(
      <AgentRun turn={{ ...turn, usualMs: 3 * MIN, stopping: { by: "u1" } }} members={members} />,
    );
    expect(wait()).toBeUndefined();
  });
});
