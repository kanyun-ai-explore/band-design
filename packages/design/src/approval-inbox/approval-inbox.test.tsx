// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApprovalInbox, type ApprovalInboxItem, groupInboxItems } from "./index";

afterEach(cleanup);

const ITEMS: ApprovalInboxItem[] = [
  {
    id: "i1",
    title: "合并 PR #482 到 main",
    description: "定价页年付切换与币种格式修复，12/12 检查通过。",
    status: "waiting",
    source: "PM · 定价页",
    runtime: "Cloud · 4C8G",
    risk: "high",
    time: "2 分钟前",
    metrics: ["4 个文件", "+190 -8"],
    preview: "合并后将触发生产环境发布流水线。",
    steps: [
      { label: "完成 checkout.ts 与文案修改", time: "09:16" },
      { label: "回归测试 12/12 通过", time: "09:21" },
    ],
  },
  {
    id: "i2",
    title: "同步 SSH 节点依赖缓存",
    description: "在 gpu-02 上更新测试夹具。",
    status: "running",
    source: "执行者 · 依赖维护",
    runtime: "SSH · gpu-02",
    time: "进行中 1m",
  },
  {
    id: "i3",
    title: "课件第 3 章合规核查",
    status: "failed",
    source: "合规审",
    time: "8 分钟前",
    preview: "检测到 2 处未标明来源的数据引用。",
  },
  {
    id: "i4",
    title: "生成周报摘要 v4",
    status: "done",
    source: "Rondo",
    time: "25 分钟前",
  },
];

describe("groupInboxItems", () => {
  it("把 waiting 与 failed 归入 needs，running 和 done 各自归桶", () => {
    const b = groupInboxItems(ITEMS);
    expect(b.needs.map((x) => x.id)).toEqual(["i1", "i3"]);
    expect(b.running.map((x) => x.id)).toEqual(["i2"]);
    expect(b.done.map((x) => x.id)).toEqual(["i4"]);
  });
});

describe("ApprovalInbox", () => {
  it("支持按状态筛选并原地展开步骤与宿主动作插槽", () => {
    const onApprove = vi.fn();
    render(
      <ApprovalInbox
        items={ITEMS}
        renderActions={(item) =>
          item.status === "waiting" ? (
            <button type="button" onClick={() => onApprove(item.id)}>
              批准合并
            </button>
          ) : null
        }
      />,
    );

    expect(screen.getByText("2 项需要你")).toBeTruthy();

    // 切到「进行中」只显示运行中的条目
    fireEvent.click(screen.getByRole("tab", { name: /进行中/ }));
    expect(screen.getByText("同步 SSH 节点依赖缓存")).toBeTruthy();
    expect(screen.queryByText("合并 PR #482 到 main")).toBeNull();

    // 切回「需要你」并点击展开
    fireEvent.click(screen.getByRole("tab", { name: /需要你/ }));
    const rowBtn = screen.getByRole("button", { name: /合并 PR #482 到 main/ });
    expect(rowBtn.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(rowBtn);
    expect(rowBtn.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("合并后将触发生产环境发布流水线。")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "批准合并" }));
    expect(onApprove).toHaveBeenCalledWith("i1");
  });

  it("支持切换到三列看板视图", () => {
    render(<ApprovalInbox items={ITEMS} />);
    fireEvent.click(screen.getByRole("tab", { name: "看板" }));
    expect(screen.getByText("需要你")).toBeTruthy();
    expect(screen.getByText("进行中")).toBeTruthy();
    expect(screen.getByText("已完成")).toBeTruthy();
    expect(screen.getByText("生成周报摘要 v4")).toBeTruthy();
  });
});
