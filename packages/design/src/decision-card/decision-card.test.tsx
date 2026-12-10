// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DecisionCard, type DecisionOption } from "./index";

afterEach(cleanup);

const OPTIONS: DecisionOption[] = [
  { id: "a", label: "保留年付切换", description: "默认展示年付优惠价", recommended: true, meta: "改动小" },
  { id: "b", label: "拆成独立价格页", description: "月付和年付分两页呈现" },
  { id: "c", label: "暂不调整", disabled: true },
];

describe("DecisionCard", () => {
  it("单选模式选中一项后可提交，并支持数字键 1–9 快速选择", () => {
    const onSubmit = vi.fn();
    render(
      <DecisionCard
        title="定价页采用哪种结构？"
        badge="方案分岔"
        options={OPTIONS}
        onSubmit={onSubmit}
      />,
    );
    const submit = screen.getByRole("button", { name: "确认选择" }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);

    const opt1 = screen.getByRole("radio", { name: /保留年付切换/ });
    fireEvent.click(opt1);
    expect(opt1.getAttribute("aria-checked")).toBe("true");
    expect(submit.disabled).toBe(false);

    // 按数字键 2 切到第二项
    fireEvent.keyDown(opt1, { key: "2" });
    const opt2 = screen.getByRole("radio", { name: /拆成独立价格页/ });
    expect(opt2.getAttribute("aria-checked")).toBe("true");
    expect(opt1.getAttribute("aria-checked")).toBe("false");

    // 禁用项不响应快捷键 3
    fireEvent.keyDown(opt2, { key: "3" });
    expect(opt2.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(submit);
    expect(onSubmit).toHaveBeenCalledWith({ selectedIds: ["b"], customText: "" });
  });

  it("多选模式可同时选中多项并结合自填一句提交", () => {
    const onSubmit = vi.fn();
    render(
      <DecisionCard
        title="本轮需要补充哪些检查？"
        options={OPTIONS.slice(0, 2)}
        multiple
        allowCustom
        customPlaceholder="补充其他要求"
        onSubmit={onSubmit}
      />,
    );
    fireEvent.click(screen.getByRole("checkbox", { name: /保留年付切换/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /拆成独立价格页/ }));
    const input = screen.getByLabelText("补充其他要求");
    fireEvent.change(input, { target: { value: "顺便核对移动端排版" } });
    fireEvent.click(screen.getByRole("button", { name: "确认选择" }));
    expect(onSubmit).toHaveBeenCalledWith({
      selectedIds: ["a", "b"],
      customText: "顺便核对移动端排版",
    });
  });

  it("传入 resolved 后收束成紧凑一行摘要，不渲染选项", () => {
    render(
      <DecisionCard
        title="定价页采用哪种结构？"
        options={OPTIONS}
        resolved={{ label: "保留年付切换", by: "王敏 · 09:24" }}
      />,
    );
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.getByText("保留年付切换")).toBeTruthy();
    expect(screen.getByText("王敏 · 09:24")).toBeTruthy();
  });
});
