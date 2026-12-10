// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AwaySummary, type AwaySummaryItem, sortAwayItems } from "./index";

afterEach(cleanup);

const ITEMS: AwaySummaryItem[] = [
  { id: "d1", kind: "done", text: "生成了定价页 v4", sub: "Rondo · 08:40", actionLabel: "查看" },
  { id: "f1", kind: "failed", text: "测试环境部署超时", sub: "Cloud · 09:05", actionLabel: "重试" },
  { id: "n1", kind: "needs", text: "PR #482 等待合并批准", sub: "总控助手 · 09:20", actionLabel: "去确认" },
];

describe("sortAwayItems", () => {
  it("固定按 needs -> failed -> done 排序", () => {
    expect(sortAwayItems(ITEMS).map((x) => x.id)).toEqual(["n1", "f1", "d1"]);
  });
});

describe("AwaySummary", () => {
  it("按优先级渲染条目并支持点击跳转", () => {
    const onSelect = vi.fn();
    render(<AwaySummary items={ITEMS} since="过去 3 小时" onSelect={onSelect} />);
    const buttons = screen.getAllByRole("button");
    // 第 1 个是「知道了」，随后 3 条按 needs -> failed -> done 排列
    expect(buttons[1]?.textContent).toContain("PR #482 等待合并批准");
    expect(buttons[2]?.textContent).toContain("测试环境部署超时");
    expect(buttons[3]?.textContent).toContain("生成了定价页 v4");

    fireEvent.click(buttons[1]!);
    expect(onSelect).toHaveBeenCalledWith(ITEMS[2]);
  });

  it("点「知道了」折成单行分隔线，再点可重新展开", () => {
    const onDismissChange = vi.fn();
    render(<AwaySummary items={ITEMS} onDismissChange={onDismissChange} />);
    fireEvent.click(screen.getByRole("button", { name: "知道了" }));
    expect(onDismissChange).toHaveBeenCalledWith(true);
    expect(screen.queryByText("PR #482 等待合并批准")).toBeNull();

    const reopen = screen.getByRole("button", { name: /你离开期间（3 项）· 展开/ });
    fireEvent.click(reopen);
    expect(onDismissChange).toHaveBeenCalledWith(false);
    expect(screen.getByText("PR #482 等待合并批准")).toBeTruthy();
  });
});
