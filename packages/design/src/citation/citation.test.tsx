// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Citation, type CitationSource, SourceList, splitHighlight } from "./index";

afterEach(cleanup);

const SOURCES: CitationSource[] = [
  {
    id: "s1",
    title: "退款与续费规则.md",
    location: "第 3.2 条",
    excerpt: "年付订单开通 14 天内支持全额退款，逾期按剩余整月折算。",
    match: "14 天内支持全额退款",
  },
  {
    id: "s2",
    title: "价格页草稿.md",
    location: "备注栏",
    excerpt: "未查到关于企业定制版折扣上限的明确约定。",
    status: "missing",
  },
];

describe("splitHighlight", () => {
  it("将命中词句切分为安全文本段", () => {
    expect(splitHighlight("开通 14 天内退款", "14 天内")).toEqual([
      { text: "开通 ", hit: false },
      { text: "14 天内", hit: true },
      { text: "退款", hit: false },
    ]);
  });
});

describe("Citation & SourceList", () => {
  it("角标支持点击联动与 missing 警示语义", () => {
    const onClick = vi.fn();
    render(
      <>
        <Citation label="1" sourceTitle="退款与续费规则.md" active onClick={onClick} />
        <Citation label="2" sourceTitle="价格页草稿.md" missing />
      </>,
    );
    const c1 = screen.getByRole("button", { name: /引用 1：退款与续费规则\.md/ });
    expect(c1.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(c1);
    expect(onClick).toHaveBeenCalledTimes(1);

    const c2 = screen.getByRole("button", { name: /未在源文档找到依据/ });
    expect(c2.hasAttribute("data-missing")).toBe(true);
  });

  it("SourceList 高亮命中词句、标出原文未提及并支持点击选中", () => {
    const onSelect = vi.fn();
    const { container } = render(
      <SourceList sources={SOURCES} activeId="s1" onSelect={onSelect} />,
    );
    expect(container.querySelector("mark.band-slist-mark")?.textContent).toBe("14 天内支持全额退款");
    expect(screen.getByText("原文未提及")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /价格页草稿\.md/ }));
    expect(onSelect).toHaveBeenCalledWith(SOURCES[1]);
  });
});
