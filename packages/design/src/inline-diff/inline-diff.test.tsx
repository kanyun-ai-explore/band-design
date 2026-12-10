// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ChangeSummary,
  type ChangeSummaryItem,
  type DiffChange,
  InlineDiff,
  diffText,
} from "./index";

afterEach(cleanup);

describe("diffText（纯分词差异计算）", () => {
  it("中英文混合散文能按字词精准标出删除与新增", () => {
    const tokens = diffText("面向教研团队的 3 天免费试用", "面向教研团队的 14 天全功能试用");
    expect(tokens.some((t) => t.kind === "same" && t.text.includes("面向教研团队"))).toBe(true);
    expect(tokens.some((t) => t.kind === "del" && t.text.includes("3"))).toBe(true);
    expect(tokens.some((t) => t.kind === "add" && t.text.includes("14"))).toBe(true);
    expect(tokens.some((t) => t.kind === "del" && t.text === "免费")).toBe(true);
    expect(tokens.some((t) => t.kind === "add" && t.text === "全功能")).toBe(true);
  });

  it("完全相同的两段文字只返回一个 same 片段", () => {
    expect(diffText("保持不变", "保持不变")).toEqual([{ kind: "same", text: "保持不变" }]);
  });
});

const CHANGES: DiffChange[] = [
  {
    id: "c1",
    location: "第 1 段 · 标题副文案",
    note: "按意见 #3 调整试用口径",
    before: "提供 7 天免费试用，随时取消。",
    after: "提供 14 天完整试用，到期前三天提醒。",
  },
  {
    id: "c2",
    location: "第 3 段 · 退款条款",
    before: "年付订单不支持中途退款。",
    after: "年付订单 14 天内可全额退款。",
    resolution: "accepted",
  },
];

describe("InlineDiff", () => {
  it("inline 模式用 del 和 ins 标记待确认改动的增删部分", () => {
    const { container } = render(<InlineDiff changes={CHANGES} />);
    expect(screen.getByText("共 2 处 · 待确认 1")).toBeTruthy();
    expect(container.querySelector("del.band-idiff-del")?.textContent).toContain("7");
    expect(container.querySelector("ins.band-idiff-add")?.textContent).toContain("14");
    expect(screen.getByText("已采纳")).toBeTruthy();
  });

  it("compare 模式分栏展示改前与改后", () => {
    render(<InlineDiff changes={[CHANGES[0]!]} mode="compare" />);
    expect(screen.getByText("改前")).toBeTruthy();
    expect(screen.getByText("改后")).toBeTruthy();
  });

  it("通过 renderActions 插槽承接宿主采纳/忽略动作", () => {
    const onAccept = vi.fn();
    render(
      <InlineDiff
        changes={[CHANGES[0]!]}
        renderActions={(c) => (
          <button type="button" onClick={() => onAccept(c.id)}>
            采纳
          </button>
        )}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "采纳" }));
    expect(onAccept).toHaveBeenCalledWith("c1");
  });

  it("空列表展示 empty 占位", () => {
    render(<InlineDiff changes={[]} empty="两版完全一致" />);
    expect(screen.getByText("两版完全一致")).toBeTruthy();
  });
});

describe("ChangeSummary", () => {
  const items: ChangeSummaryItem[] = [
    { id: "s1", name: "PricingTable.tsx", kind: "added", detail: "新增年付切换", added: 184, removed: 0 },
    { id: "s2", name: "套餐月费", kind: "modified", before: "¥199", after: "¥229" },
  ];

  it("汇总行数统计并展示改前→改后与点击回调", () => {
    const onSelect = vi.fn();
    render(<ChangeSummary items={items} version="v3 → v4" onSelect={onSelect} />);
    expect(screen.getByText("v3 → v4")).toBeTruthy();
    expect(screen.getByText("2 项")).toBeTruthy();
    expect(screen.getByText("¥199")).toBeTruthy();
    expect(screen.getByText("¥229")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /PricingTable\.tsx/ }));
    expect(onSelect).toHaveBeenCalledWith(items[0]);
  });
});
