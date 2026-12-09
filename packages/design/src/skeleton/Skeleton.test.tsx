// @vitest-environment jsdom
/** 加载骨架：延迟显示的时间规则（200ms 内不画、画了至少留 400ms）、区域读屏、文本行长短不一。 */
import { act, cleanup, render, renderHook } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Pending, Skeleton, SkeletonLines, SkeletonListItem, SkeletonRegion } from "./Skeleton";
import { useDelayedVisible } from "./delayed";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** 画出来（看得见）的骨架条：不在 Pending 延迟期的占位（`.band-skel-hold`，看不见）里。 */
const shown = (root: ParentNode) =>
  [...root.querySelectorAll(".band-skel")].filter((el) => !el.closest(".band-skel-hold"));

const tick = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

describe("useDelayedVisible", () => {
  it("等待短于 200ms：一直不显示", () => {
    const { result, rerender } = renderHook(({ p }) => useDelayedVisible(p), {
      initialProps: { p: true },
    });
    expect(result.current).toBe(false);
    tick(199);
    expect(result.current).toBe(false);
    rerender({ p: false });
    tick(1000);
    expect(result.current).toBe(false);
  });

  it("等待超过 200ms 才显示；显示后至少停 400ms", () => {
    const { result, rerender } = renderHook(({ p }) => useDelayedVisible(p), {
      initialProps: { p: true },
    });
    tick(200);
    expect(result.current).toBe(true);
    tick(100);
    rerender({ p: false }); // 显示了 100ms 就读完：还要再留 300ms
    tick(299);
    expect(result.current).toBe(true);
    tick(1);
    expect(result.current).toBe(false);
  });

  it("阈值可调", () => {
    const { result } = renderHook(() => useDelayedVisible(true, { delay: 50 }));
    tick(49);
    expect(result.current).toBe(false);
    tick(1);
    expect(result.current).toBe(true);
  });
});

describe("Pending", () => {
  it("等待中先不画内容也不画骨架，超过阈值画骨架，读完再换内容", () => {
    const view = (pending: boolean) => (
      <Pending pending={pending} fallback={<SkeletonLines lines={2} />} label="正在读取意见…">
        <p>正文</p>
      </Pending>
    );
    const { container, rerender } = render(view(true));
    expect(shown(container)).toHaveLength(0);
    // 前 200ms 不画骨架，但读屏听到一句读取中（sr-only 文本）
    expect(container.textContent).toBe("正在读取意见…");
    tick(200);
    expect(shown(container)).toHaveLength(2);
    expect(container.querySelector(".band-skel-hold")).toBeNull();
    expect(container.querySelector("output .sr-only")?.textContent).toBe("正在读取意见…");
    rerender(view(false));
    tick(400);
    expect(container.querySelector(".band-skel")).toBeNull();
    expect(container.textContent).toBe("正文");
  });

  it("延迟期先按骨架的形状占住位置（看不见），骨架出现时版面结构不变", () => {
    const { container } = render(
      <Pending pending fallback={<SkeletonLines lines={3} />} label="正在读取文件">
        <p>正文</p>
      </Pending>,
    );
    const hold = container.querySelector(".band-skel-hold");
    // 占位在区域里、读屏忽略，三行条都在（只是看不见）
    expect(hold?.closest("output.band-skel-region")).not.toBeNull();
    expect(hold?.getAttribute("aria-hidden")).toBe("true");
    expect(hold?.querySelectorAll(".band-skel")).toHaveLength(3);
    expect(shown(container)).toHaveLength(0);
    tick(200);
    // 画出来的是同一个区域容器里的同一份骨架
    expect(container.querySelector("output.band-skel-region .band-skel-lines")).not.toBeNull();
    expect(shown(container)).toHaveLength(3);
  });

  it("逐区域挂载（读完就卸载）：骨架出现后内容一到立刻撤，只有延迟没有最短停留", () => {
    const Region = ({ done }: { done: boolean }) =>
      done ? <p>正文</p> : <Pending pending fallback={<Skeleton />} />;
    const { container, rerender } = render(<Region done={false} />);
    tick(250);
    expect(shown(container)).not.toHaveLength(0);
    rerender(<Region done={true} />);
    expect(container.querySelector(".band-skel")).toBeNull();
    expect(container.textContent).toBe("正文");
  });

  it("读得快：从头到尾没出现过骨架", () => {
    const { container, rerender } = render(
      <Pending pending={true} fallback={<Skeleton />}>
        <p>正文</p>
      </Pending>,
    );
    tick(100);
    rerender(
      <Pending pending={false} fallback={<Skeleton />}>
        <p>正文</p>
      </Pending>,
    );
    expect(container.querySelector(".band-skel")).toBeNull();
    expect(container.textContent).toBe("正文");
  });
});

describe("骨架基元", () => {
  it("条是装饰（aria-hidden），区域是一句 status（<output>）", () => {
    const html = renderToStaticMarkup(
      <SkeletonRegion label="正在读取产物…">
        <Skeleton shape="block" height={120} width="70%" />
      </SkeletonRegion>,
    );
    expect(html).toContain("<output");
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('<span class="sr-only">正在读取产物…</span>');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("height:120px");
    expect(html).toContain("width:70%");
  });

  it("文本行长短不一，最后一行比第一行短", () => {
    const html = renderToStaticMarkup(<SkeletonLines lines={4} />);
    const widths = [...html.matchAll(/width:(\d+)%/g)].map((m) => Number(m[1]));
    expect(widths.length).toBe(4);
    expect(new Set(widths).size).toBeGreaterThan(2);
    expect(widths.at(-1)).toBeLessThan(widths[0] ?? 0);
  });

  it("列表项：头像可关、行数可调", () => {
    const withAvatar = renderToStaticMarkup(<SkeletonListItem lines={3} />);
    expect(withAvatar).toContain("band-skel-avatar");
    expect(withAvatar.match(/band-skel-line(?!s)/g)?.length).toBe(3);
    expect(renderToStaticMarkup(<SkeletonListItem avatar={false} />)).not.toContain(
      "band-skel-avatar",
    );
  });
});

describe("PlaceholderSkeleton（贡献的占位形状）", () => {
  it("四种形状各画对应的骨架，读屏只听到一句；delayed 交给 CSS 延迟", async () => {
    const { PlaceholderSkeleton } = await import("./Placeholder");
    const shapes = {
      lines: ".band-skel-lines",
      list: ".band-skel-item",
      media: ".band-skel-media",
      form: ".band-sf-load-row",
    } as const;
    for (const [shape, selector] of Object.entries(shapes)) {
      const { container, unmount } = render(
        <PlaceholderSkeleton
          shape={shape as keyof typeof shapes}
          label="正在打开合规清单…"
          delayed
        />,
      );
      expect(container.querySelector(selector)).not.toBeNull();
      expect(container.querySelector(".band-skel-placeholder.is-delayed")).not.toBeNull();
      expect(container.querySelector(".sr-only")?.textContent).toBe("正在打开合规清单…");
      unmount();
    }
  });
});
