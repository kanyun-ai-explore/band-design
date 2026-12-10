// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionLedger, type LedgerEntry, computeUndoImpact } from "./index";

afterEach(cleanup);

const ENTRIES: LedgerEntry[] = [
  {
    id: "post",
    action: "在 #发布通知 发了上线公告",
    system: "通知",
    at: "09:24",
    reversible: false,
    dependsOn: ["deploy"],
  },
  {
    id: "deploy",
    action: "部署到预览环境",
    target: "pricing-v2",
    system: "Cloud",
    at: "09:23",
    dependsOn: ["merge"],
  },
  {
    id: "merge",
    action: "合并 PR #482",
    target: "pricing-v2",
    system: "Git",
    at: "09:20",
    change: ["pricing-v2", "main"],
  },
];

describe("computeUndoImpact", () => {
  it("区分可逆连带撤销项与外部不可逆下游项", () => {
    const impact = computeUndoImpact(ENTRIES, "merge");
    expect(impact.undoIds).toEqual(["merge", "deploy"]);
    expect(impact.blockedIds).toEqual(["post"]);
  });

  it("不可逆项本身返回空影响集合", () => {
    expect(computeUndoImpact(ENTRIES, "post")).toEqual({ undoIds: [], blockedIds: [] });
  });
});

describe("ActionLedger", () => {
  it("点击撤销先高亮受影响项并原地确认，确认后回传全部可逆 id", () => {
    const onUndo = vi.fn();
    render(<ActionLedger entries={ENTRIES} agent="总控助手" onUndo={onUndo} />);

    expect(screen.getByText("不可撤销")).toBeTruthy();

    // 点击「合并 PR #482」行的撤销按钮（第 2 个撤销按钮）
    const undoButtons = screen.getAllByRole("button", { name: "撤销" });
    fireEvent.click(undoButtons[1]!);

    expect(screen.getByText("将连带撤销")).toBeTruthy();
    expect(screen.getByText("外部不可逆")).toBeTruthy();
    expect(onUndo).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "确认撤销" }));
    expect(onUndo).toHaveBeenCalledWith(["merge", "deploy"]);
  });

  it("已撤销条目展示重做按钮并支持回调", () => {
    const onRedo = vi.fn();
    render(<ActionLedger entries={ENTRIES} undoneIds={["deploy"]} onRedo={onRedo} />);
    expect(screen.getByText("3 项改动 · 已撤销 1")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "重做" }));
    expect(onRedo).toHaveBeenCalledWith("deploy");
  });
});
