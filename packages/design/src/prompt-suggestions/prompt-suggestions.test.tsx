// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PromptSuggestions } from "./PromptSuggestions";

afterEach(cleanup);

describe("PromptSuggestions", () => {
  it("invokes onSelect with prompt override or label fallback", () => {
    const onSelect = vi.fn();
    render(
      <PromptSuggestions
        layout="list"
        title="推荐起点"
        items={[
          {
            id: "a",
            label: "梳理本周变更",
            description: "汇总已合并改动并生成简报",
            prompt: "请按模块梳理本周所有变更并列风险项",
          },
          { id: "b", label: "补齐边界单测" },
        ]}
        onSelect={onSelect}
      />,
    );

    fireEvent.click(screen.getByText("梳理本周变更"));
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "a" }),
      "请按模块梳理本周所有变更并列风险项",
    );

    fireEvent.click(screen.getByText("补齐边界单测"));
    expect(onSelect).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "b" }),
      "补齐边界单测",
    );
  });
});
