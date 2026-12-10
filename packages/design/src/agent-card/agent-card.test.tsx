// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AgentCard } from "./AgentCard";

afterEach(cleanup);

describe("AgentCard", () => {
  it("renders agent name, role, formal status word, and native glyph", () => {
    const { container } = render(
      <AgentCard
        id="rondo"
        name="Rondo"
        role="主笔"
        status="working"
        task="正在整理发布说明第 2 节"
        meta="2 分 10 秒"
      />,
    );
    expect(screen.getByText("Rondo")).toBeTruthy();
    expect(screen.getByText("运行中")).toBeTruthy();
    expect(container.querySelector(".glyph.working")).toBeTruthy();
  });
});
