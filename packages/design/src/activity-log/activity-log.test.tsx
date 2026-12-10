// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActivityLog, type ActivityAgent, type ActivityEntry, agentMarkCells, layoutActivityLog } from "./index";

afterEach(cleanup);

const AGENTS: ActivityAgent[] = [
  { id: "pm", name: "总控助手", runtime: "Local" },
  { id: "checkout", name: "支付执行者", runtime: "Cloud · 4C8G" },
  { id: "copy", name: "文案执行者", runtime: "SSH · node-2" },
];

const SAMPLE: ActivityEntry[] = [
  {
    id: "e1",
    group: "计划",
    kind: "read",
    agent: "pm",
    action: "读取了需求文档",
    chip: { label: "定价页需求.md" },
    at: "09:12",
  },
  {
    id: "e2",
    group: "计划",
    kind: "tool",
    agent: "pm",
    action: "将支付与文案两项子任务交给并行执行者",
    at: "09:14",
  },
  {
    id: "e3",
    group: "构建",
    kind: "edit",
    agent: "checkout",
    thread: "checkout",
    action: "更新了套餐配置",
    chip: { label: "checkout.ts" },
    after: "+62 -8",
    at: "09:15",
  },
  {
    id: "e4",
    group: "构建",
    kind: "message",
    agent: "copy",
    thread: "copy",
    action: "补充了年付切换说明",
    quote: "保留了年付优惠切换，并把省下的金额放在主价旁。",
    at: "09:16",
  },
  {
    id: "e5",
    group: "验证",
    kind: "tool",
    agent: "pm",
    merges: ["checkout", "copy"],
    action: "合并两路改动到",
    chip: { label: "PR #482", href: "#pr-482" },
    at: "09:18",
  },
  {
    id: "e6",
    group: "验证",
    kind: "test",
    agent: "pm",
    action: "运行了回归检查",
    badge: { label: "12/12 通过", tone: "ok" },
    at: "09:19",
  },
];

describe("layoutActivityLog（纯视图模型）", () => {
  it("子线程首次出现时分叉出独立轨道，merges 时平滑合回主轨并回收列号", () => {
    const layout = layoutActivityLog(SAMPLE, AGENTS);
    expect(layout.laneCount).toBe(3);
    expect(layout.rows.map((r) => r.lane)).toEqual([0, 0, 1, 2, 0, 0]);
    expect(layout.edges.filter((e) => e.kind === "fork")).toHaveLength(2);
    expect(layout.edges.filter((e) => e.kind === "merge")).toHaveLength(2);
    // 同组不重复出阶段标题
    expect(layout.rows.map((r) => r.showGroup)).toEqual([true, false, true, false, true, false]);
  });

  it("合入后再开新支线会复用已回收的轨道列号", () => {
    const entries: ActivityEntry[] = [
      ...SAMPLE,
      { id: "e7", kind: "edit", agent: "copy", thread: "docs", action: "更新说明" },
    ];
    const layout = layoutActivityLog(entries, AGENTS);
    expect(layout.laneCount).toBe(3);
    expect(layout.rows.at(-1)?.lane).toBe(1);
  });

  it("像素标记按 id 稳定且左右对称", () => {
    const a = agentMarkCells("pm");
    const b = agentMarkCells("pm");
    expect(a).toEqual(b);
    expect(a).toHaveLength(9);
    expect(a[0]).toBe(a[2]);
    expect(a[3]).toBe(a[5]);
    expect(a[6]).toBe(a[8]);
    expect(a.filter(Boolean).length).toBeGreaterThanOrEqual(4);
  });
});

describe("ActivityLog", () => {
  it("渲染标题、任务副标题、条数汇总与阶段分组", () => {
    render(<ActivityLog entries={SAMPLE} agents={AGENTS} task="上线定价页" />);
    expect(screen.getByRole("region", { name: "执行记录：上线定价页" })).toBeTruthy();
    expect(screen.getByText("6 条记录")).toBeTruthy();
    expect(screen.getByText("计划")).toBeTruthy();
    expect(screen.getByText("构建")).toBeTruthy();
    expect(screen.getByText("验证")).toBeTruthy();
    expect(screen.getByText("12/12 通过")).toBeTruthy();
    expect(screen.getByText("Cloud · 4C8G")).toBeTruthy();
  });

  it("存在 running 条目时头部切换为「运行中」并标记运行行", () => {
    const runningEntries: ActivityEntry[] = [
      { id: "r1", kind: "tool", agent: "pm", action: "正在生成预览", status: "running" },
    ];
    const { container } = render(<ActivityLog entries={runningEntries} agents={AGENTS} />);
    expect(screen.getByText("运行中")).toBeTruthy();
    expect(container.querySelector('.band-alog-row[data-tone="running"]')).toBeTruthy();
  });

  it("空列表展示 empty 占位", () => {
    render(<ActivityLog entries={[]} empty="还没有执行记录。" />);
    expect(screen.getByText("还没有执行记录。")).toBeTruthy();
  });

  it("需要确认的条目通过插槽渲染宿主按钮；落定 answer 后隐藏按钮只留回执", () => {
    const onApprove = vi.fn();
    const askEntry: ActivityEntry = {
      id: "ask-1",
      kind: "ask",
      agent: "pm",
      action: "准备发布新版",
      quote: "12 项检查全部通过，是否现在发布？",
    };
    const { rerender } = render(
      <ActivityLog
        entries={[askEntry]}
        agents={AGENTS}
        renderActions={(e) =>
          e.kind === "ask" ? (
            <button type="button" onClick={onApprove}>
              批准发布
            </button>
          ) : null
        }
      />,
    );
    const btn = screen.getByRole("button", { name: "批准发布" });
    fireEvent.click(btn);
    expect(onApprove).toHaveBeenCalledTimes(1);

    rerender(
      <ActivityLog
        entries={[{ ...askEntry, answer: "你已批准发布" }]}
        agents={AGENTS}
        renderActions={() => <button type="button">批准发布</button>}
      />,
    );
    expect(screen.queryByRole("button", { name: "批准发布" })).toBeNull();
    expect(screen.getByText("你已批准发布")).toBeTruthy();
  });

  it("可点击 chip 触发回调", () => {
    const onPick = vi.fn();
    render(
      <ActivityLog
        entries={[
          {
            id: "c1",
            kind: "read",
            action: "打开",
            chip: { label: "讲义.md", onClick: onPick },
          },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "讲义.md" }));
    expect(onPick).toHaveBeenCalledTimes(1);
  });
});
