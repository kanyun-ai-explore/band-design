// @vitest-environment jsdom
/**
 * SegmentedControl 的行为：单选语义、方向键、点击、禁用、图标模式的读屏名。键盘与点击走 `../overlays/test-driver`
 * （ui-sdk 只认可信事件）。jsdom 没有布局，滑块的位置变量不在这里测，归真浏览器的核对。
 */
import { act, cleanup, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { SegmentedControl } from "./SegmentedControl";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

type Scope = "all" | "review" | "star";
const OPTIONS = [
  { value: "all", label: "全部" },
  { value: "review", label: "等我评审" },
  { value: "star", label: "收藏", disabled: false },
] as const;

function Harness({
  onChange,
  disabledStar,
}: { onChange?: (v: Scope) => void; disabledStar?: boolean }) {
  const [v, setV] = useState<Scope>("all");
  return (
    <SegmentedControl<Scope>
      label="范围"
      value={v}
      options={OPTIONS.map((o) => (o.value === "star" ? { ...o, disabled: disabledStar } : o))}
      onChange={(next) => {
        setV(next);
        onChange?.(next);
      }}
    />
  );
}

describe("SegmentedControl 行为", () => {
  it("读屏：一组单选，名字是 label，当前项 aria-checked", async () => {
    render(<Harness />);
    await d.settle();
    const group = screen.getByRole("radiogroup", { name: "范围" });
    expect(group).toBeTruthy();
    expect(screen.getByRole("radio", { name: "全部" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: "收藏" }).getAttribute("aria-checked")).toBe("false");
  });

  it("点击：选中被点的那项，回调一次", async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await d.settle();
    await d.click(screen.getByRole("radio", { name: "等我评审" }));
    expect(onChange).toHaveBeenCalledWith("review");
    expect(screen.getByRole("radio", { name: "等我评审" }).getAttribute("aria-checked")).toBe(
      "true",
    );
  });

  it("键盘：一组只占一个 Tab 站（选中项），方向键移动并选中", async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await d.settle();
    const all = screen.getByRole("radio", { name: "全部" });
    expect(all.tabIndex).toBe(0);
    expect(screen.getByRole("radio", { name: "等我评审" }).tabIndex).toBe(-1);
    act(() => all.focus());
    await d.keys("ArrowRight");
    expect(onChange).toHaveBeenLastCalledWith("review");
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "等我评审" }));
  });

  it("禁用项：方向键跳过", async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} disabledStar />);
    await d.settle();
    act(() => screen.getByRole("radio", { name: "全部" }).focus());
    await d.keys("ArrowRight", "ArrowRight");
    // 收藏被禁用：从「等我评审」再往右绕回「全部」
    expect(onChange).toHaveBeenLastCalledWith("all");
  });

  it("图标模式：只画图标，读屏名仍是选项的字", async () => {
    render(
      <SegmentedControl
        label="视图"
        value="grid"
        display="icon"
        options={[
          { value: "grid", label: "网格", icon: <svg aria-hidden="true" /> },
          { value: "list", label: "列表", icon: <svg aria-hidden="true" /> },
        ]}
        onChange={() => {}}
      />,
    );
    await d.settle();
    expect(screen.getByRole("radio", { name: "列表" })).toBeTruthy();
    expect(screen.queryByText("列表")).toBeNull();
  });
});
