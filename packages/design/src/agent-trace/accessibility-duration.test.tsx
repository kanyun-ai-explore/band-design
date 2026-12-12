// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { AgentTrace } from "./index";
import { parityCases, parityNames } from "./parity-cases";
import type { ThinkingView } from "./thinking";
import { trailOf } from "./trail";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const ended = {
  current: null,
  last: { number: 1, summary: "已结束", at: "2026-01-01T00:00:03Z", outcome: "delivered" as const },
  queue: [],
};
const options = {
  elapsed: null,
  name: (id: string) => id,
  stageName: (id: string) => id,
  subsOpen: true,
  allLog: false,
};
it.each([undefined, Number.NaN, Number.POSITIVE_INFINITY, -1])(
  "未知时长%s不伪造0秒，过期与无法显示的段仍保留",
  (ms) => {
    const thinking: ThinkingView = {
      segments: [
        { seq: 0, state: "expired", ms },
        { seq: 1, state: "withheld", ms },
      ],
    };
    const group = trailOf(ended, { ...options, thinking })?.items.find(
      (item) => item.thinkingGroup,
    )?.thinkingGroup;
    expect(group?.lead).toBe("思考 2 段");
    expect(group?.time).toBeUndefined();
    expect(group?.rows.map((row) => [row.segment.state, row.lead, row.time, row.region])).toEqual([
      ["expired", "思考", undefined, "思考原文"],
      ["withheld", "思考", undefined, "思考原文"],
    ]);
  },
);
it("已知0毫秒不当作未知；部分未知时只显示已知段的时长而不冒充总时长", () => {
  const thinking: ThinkingView = {
    segments: [
      { seq: 0, state: "done", ms: 0 },
      { seq: 1, state: "withheld" },
    ],
  };
  const group = trailOf(ended, { ...options, thinking })?.items.find(
    (item) => item.thinkingGroup,
  )?.thinkingGroup;
  expect(group?.time).toBeUndefined();
  expect(group?.lead).toBe("思考 2 段");
  expect(group?.rows[0]?.time).toBe("0 秒");
  expect(group?.rows[1]?.time).toBeUndefined();
});
it.each(["current", "ended"])("%s的aria-controls只在目标已挂载时出现，收起再移除", async (mode) => {
  const host = document.createElement("div");
  const root = createRoot(host);
  const thinking: ThinkingView = {
    segments: [{ seq: 0, state: "done", ms: 1000, body: "虚构示例" }],
  };
  try {
    const turn = mode === "current" ? parityCases.runningSteps?.turn : ended;
    if (!turn) throw new Error("missing fixture");
    await act(async () =>
      root.render(<AgentTrace {...options} {...parityNames} turn={turn} thinking={thinking} />),
    );
    const button = host.querySelector<HTMLButtonElement>(".band-plugin-react-trace-think");
    expect(button?.getAttribute("aria-controls")).toBeNull();
    await act(async () => button?.click());
    expect(
      Array.from(host.querySelectorAll("[id]")).some(
        (node) => node.id === button?.getAttribute("aria-controls"),
      ),
    ).toBe(true);
    if (mode === "ended") {
      const child = host.querySelector<HTMLButtonElement>(
        "[data-nested] .band-plugin-react-trace-think",
      );
      expect(child?.getAttribute("aria-controls")).toBeNull();
      await act(async () => child?.click());
      expect(
        Array.from(host.querySelectorAll("[id]")).some(
          (node) => node.id === child?.getAttribute("aria-controls"),
        ),
      ).toBe(true);
    }
    await act(async () => button?.click());
    expect(button?.getAttribute("aria-controls")).toBeNull();
  } finally {
    await act(async () => root.unmount());
  }
});
