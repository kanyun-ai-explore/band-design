import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
// @vitest-environment jsdom
import type { ProjectFlow } from "../types";
import { StageTrack, StageWord } from "./StageTrack";

afterEach(cleanup);

const review: ProjectFlow = {
  stages: [
    { label: "设计", state: "done" },
    { label: "制作", state: "wait" },
    { label: "说明", state: "todo" },
  ],
  step: 2,
  steps: 3,
  offset: 0,
  now: "review",
  by: ["陈静"],
};

describe("StageTrack", () => {
  it("展现他人评审与未开始的差别，阶段名及状态只念一次", () => {
    const { container } = render(
      <>
        <StageTrack flow={review} />
        <StageWord flow={review} />
      </>,
    );
    const score = screen.getByRole("img", {
      name: "第 2 步，共 3 步：制作，待评审（处理人：陈静）。设计 已通过；说明 未开始",
    });
    expect(score.querySelector('[data-state="wait"][data-now] .glyph.needs')).not.toBeNull();
    expect(score.querySelector('[data-state="todo"] .glyph')).toBeNull();
    expect(score.querySelector("small")?.textContent).toBe("设计");
    expect(container.querySelector('.band-score-word[aria-hidden="true"]')?.textContent).toBe(
      "制作 · 待评审",
    );
  });

  it.each([
    ["sm", 6, 8],
    ["md", 8, 7],
  ] as const)("%s 在服务端窗口内再裁，保留完整步数与当前格", (size, limit, hidden) => {
    const flow = {
      ...review,
      step: 12,
      steps: 19,
      offset: 5,
      stages: Array.from(
        { length: 12 },
        (_, i) =>
          ({
            label: `阶段 ${i + 6}`,
            state: i < 6 ? "done" : i === 6 ? "wait" : "todo",
          }) as const,
      ),
    };
    render(<StageTrack flow={flow} size={size} />);
    const score = screen.getByRole("img", { name: /^第 12 步，共 19 步：阶段 12，待评审/ });
    expect(score.querySelectorAll(".band-score-measure")).toHaveLength(limit);
    expect(score.querySelector(".band-score-more")?.textContent).toBe(`+${hidden}`);
    expect(score.querySelector("[data-now]")?.getAttribute("title")).toBe("阶段 12 · 待评审");
    expect(score.querySelectorAll("small")).toHaveLength(size === "md" ? limit : 0);
  });

  it("完成的截窗保留最后一步和终止线；没有阶段不画图", () => {
    const flow: ProjectFlow = {
      stages: Array.from({ length: 8 }, (_, i) => ({ label: `阶段 ${i + 7}`, state: "done" })),
      step: 14,
      steps: 14,
      offset: 6,
      now: "done",
    };
    const { rerender } = render(<StageTrack flow={flow} size="sm" />);
    const score = screen.getByRole("img", { name: "已完成，共 14 步" });
    expect(score.querySelectorAll("[data-final]")).toHaveLength(1);
    expect(score.querySelector("[data-final]")?.getAttribute("title")).toBe("阶段 14 · 已通过");
    expect(score.querySelector("[data-now]")).toBeNull();
    rerender(<StageTrack flow={{ ...flow, stages: [] }} />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});
