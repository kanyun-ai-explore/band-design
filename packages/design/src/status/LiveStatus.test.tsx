// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LiveStatus } from "./LiveStatus";

afterEach(cleanup);

describe("LiveStatus：单一去重读屏播报源（覆盖要求 ③）", () => {
  it("静态重绘与同状态重复渲染不重复触发播报；只有状态真正变化时才播一次", () => {
    const announced: string[] = [];
    const { rerender } = render(
      <LiveStatus message="已收到表单，正在排队等待接手" onAnnounce={(m) => announced.push(m)} />,
    );
    const regions = screen.getAllByRole("status");
    expect(regions).toHaveLength(1);
    const live = regions[0];
    expect(live?.textContent).toBe("已收到表单，正在排队等待接手");
    expect(live?.getAttribute("data-band-announce-count")).toBe("1");
    expect(announced).toEqual(["已收到表单，正在排队等待接手"]);

    // 静态重绘、仅首尾空白不同或父组件走表重渲：不重复播报
    rerender(
      <LiveStatus message="已收到表单，正在排队等待接手" onAnnounce={(m) => announced.push(m)} />,
    );
    rerender(
      <LiveStatus
        message="  已收到表单，正在排队等待接手  "
        onAnnounce={(m) => announced.push(m)}
      />,
    );
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(live?.getAttribute("data-band-announce-count")).toBe("1");
    expect(announced).toEqual(["已收到表单，正在排队等待接手"]);

    // 状态真正切到「Band 确认接手」：仅新增一次播报
    rerender(
      <LiveStatus message="Rondo 已确认接手，正在制作" onAnnounce={(m) => announced.push(m)} />,
    );
    expect(live?.textContent).toBe("Rondo 已确认接手，正在制作");
    expect(live?.getAttribute("data-band-announce-count")).toBe("2");
    expect(announced).toEqual(["已收到表单，正在排队等待接手", "Rondo 已确认接手，正在制作"]);
  });

  it("空消息不触发播报，不留下多余读屏节点", () => {
    const onAnnounce = vi.fn();
    render(<LiveStatus message="" onAnnounce={onAnnounce} />);
    const live = screen.getByRole("status");
    expect(live.textContent).toBe("");
    expect(live.getAttribute("data-band-announce-count")).toBe("0");
    expect(onAnnounce).not.toHaveBeenCalled();
  });

  it("announceOnly 嵌在可见 output[aria-live=off] 旁：不重复套 role=status，且仍是唯一有效播报源", () => {
    const announced: string[] = [];
    const { container, rerender } = render(
      <>
        <LiveStatus
          message="Rondo 没能做出第一版"
          announceOnly
          onAnnounce={(m) => announced.push(m)}
        />
        <output aria-live="off">
          <b>Rondo 没能做出第一版</b>
        </output>
      </>,
    );
    expect(screen.getAllByRole("status")).toHaveLength(1);
    const activeLive = container.querySelectorAll(
      '[aria-live="polite"], [aria-live="assertive"], output:not([aria-live="off"])',
    );
    expect(activeLive).toHaveLength(1);
    expect(activeLive[0]?.getAttribute("data-band-announce-count")).toBe("1");

    rerender(
      <>
        <LiveStatus
          message="Rondo 没能做出第一版"
          announceOnly
          onAnnounce={(m) => announced.push(m)}
        />
        <output aria-live="off">
          <b>Rondo 没能做出第一版</b>
        </output>
      </>,
    );
    expect(activeLive[0]?.getAttribute("data-band-announce-count")).toBe("1");
    expect(announced).toEqual(["Rondo 没能做出第一版"]);
  });
});
