// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import { Questionnaire } from "./Questionnaire";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

describe("Questionnaire", () => {
  it("collects radio, checkbox, and text answers and submits", async () => {
    const onSubmit = vi.fn();
    render(
      <Questionnaire
        title="生成前确认"
        onSubmit={onSubmit}
        questions={[
          {
            id: "scope",
            prompt: "本次修改范围",
            required: true,
            options: [
              { value: "site", label: "仅文档站" },
              { value: "all", label: "组件包与文档站" },
            ],
          },
          {
            id: "note",
            prompt: "补充约束",
            kind: "text",
          },
        ]}
      />,
    );
    await d.settle();

    const submit = screen.getByRole("button", { name: "提交回答" }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);

    await d.click(screen.getByRole("radio", { name: "组件包与文档站" }));
    fireEvent.change(screen.getByRole("textbox", { name: "补充约束" }), {
      target: { value: "保留旧路由" },
    });
    expect(submit.disabled).toBe(false);

    await d.click(submit);
    expect(onSubmit).toHaveBeenCalledWith({ scope: "all", note: "保留旧路由" });
  });
});
