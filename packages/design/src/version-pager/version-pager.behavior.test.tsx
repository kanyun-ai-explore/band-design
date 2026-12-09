// @vitest-environment jsdom
/**
 * VersionPager 的行为：不到两版不画；箭头翻一版、到头 aria-disabled 仍可聚焦；聚焦在组里时 ← → 翻；
 * 看旧版时出「最新版本 …」并变墨；版本历史图标把自己交回去当锚点。点击与按键走 `../overlays/test-driver`（ui-sdk 只认可信事件）。
 */
import { act, cleanup, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { VersionPager } from "./VersionPager";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

function Harness({
  start = 13,
  onHistory,
  compact,
}: { start?: number; onHistory?: (a: HTMLElement) => void; compact?: boolean }) {
  const [i, setI] = useState(start);
  return (
    <VersionPager
      count={13}
      index={i}
      label={`v${i}`}
      onChange={setI}
      describe={(n) => `v${n} · Rondo`}
      latest={i === 13 ? undefined : { label: "v13", onSelect: () => setI(13) }}
      onHistory={onHistory}
      compact={compact}
    />
  );
}

/** 版本号那一格的全部文字（「v13」「 / 13」分两段写） */
const num = () => document.querySelector(".band-vpager-num")?.textContent;

describe("VersionPager 行为", () => {
  it("只有一版：整组不画", () => {
    const { container } = render(
      <VersionPager count={1} index={1} label="v1" onChange={() => {}} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("箭头翻一版；到最新时「下一版」aria-disabled 但仍可聚焦，版本号写「v13 / 13」", async () => {
    render(<Harness />);
    await d.settle();
    const next = screen.getByRole("button", { name: "下一版" });
    expect(next.getAttribute("aria-disabled")).toBe("true");
    expect(num()).toBe("v13 / 13");
    await d.click(screen.getByRole("button", { name: "上一版" }));
    expect(num()).toBe("v12 / 13");
    expect(next.getAttribute("aria-disabled")).not.toBe("true");
  });

  it("版本号不按先后连着排：只写版本号，一共几版放悬停", () => {
    render(<VersionPager count={3} index={3} label="v4" showCount={false} onChange={() => {}} />);
    const num = document.querySelector(".band-vpager-num");
    expect(num?.textContent).toBe("v4");
    expect(num?.getAttribute("title")).toBe("共 3 个版本");
  });

  it("看旧版：左边出「最新版本 v13」，点了回到最新、链接收起", async () => {
    render(<Harness start={9} />);
    await d.settle();
    expect(document.querySelector(".band-vpager.is-old")).toBeTruthy();
    await d.click(screen.getByRole("button", { name: "最新版本 v13" }));
    expect(num()).toBe("v13 / 13");
    expect(screen.queryByRole("button", { name: "最新版本 v13" })).toBeNull();
    expect(document.querySelector(".band-vpager.is-old")).toBeNull();
  });

  it("聚焦在组里时 ← → 翻；到头不再翻", async () => {
    render(<Harness start={2} />);
    await d.settle();
    act(() => screen.getByRole("button", { name: "上一版" }).focus());
    await d.keys("ArrowLeft");
    expect(num()).toBe("v1 / 13");
    await d.keys("ArrowLeft");
    expect(num()).toBe("v1 / 13");
    await d.keys("ArrowRight", "ArrowRight");
    expect(num()).toBe("v3 / 13");
  });

  it("版本历史图标：把自己交回去当锚点；不给回调就不画", async () => {
    const onHistory = vi.fn();
    const { unmount } = render(<Harness onHistory={onHistory} />);
    await d.settle();
    const btn = screen.getByRole("button", { name: "版本历史" });
    await d.click(btn);
    expect(onHistory).toHaveBeenCalledWith(btn);
    unmount();
    render(<Harness />);
    await d.settle();
    expect(screen.queryByRole("button", { name: "版本历史" })).toBeNull();
  });

  it("工具栏一格（compact）：版本号就是开版本历史的按钮，不另画历史图标；看旧版写「· 非最新」，不出「最新版本」", async () => {
    const onHistory = vi.fn();
    render(<Harness compact onHistory={onHistory} />);
    await d.settle();
    expect(document.querySelector(".band-vpager-history")).toBeNull();
    const btn = screen.getByRole("button", { name: /^v13，共 13 个版本/ });
    expect(btn.textContent).toBe("v13 / 13");
    await d.click(btn);
    expect(onHistory).toHaveBeenCalledWith(btn);
    await d.click(screen.getByRole("button", { name: "上一版" }));
    const old = screen.getByRole("button", { name: /^v12，非最新/ });
    expect(old.textContent).toBe("v12 · 非最新");
    expect(screen.queryByRole("button", { name: "最新版本 v13" })).toBeNull();
    // 按钮的读屏名换了不会念：另有一格 polite 播报
    expect(document.querySelector("output.sr-only[aria-live=polite]")?.textContent).toBe(
      "v12，非最新",
    );
  });

  it("工具栏一格还没借到版本历史：版本号只展示，看旧版照样写「· 非最新」", async () => {
    render(<Harness compact />);
    await d.settle();
    expect(num()).toBe("v13 / 13");
    await d.click(screen.getByRole("button", { name: "上一版" }));
    expect(num()).toBe("v12 · 非最新");
    expect(screen.queryByRole("button", { name: "最新版本 v13" })).toBeNull();
  });
});
