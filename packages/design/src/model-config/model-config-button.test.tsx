// @vitest-environment jsdom
/**
 * ModelConfigButton 的可统计点击：给 `track` 时原样写进 `data-band-action`，点按仍交给 `onClick`；
 * 不给时没有这个属性，按钮其余行为不变。对话模型与付款方标签（1a）：按钮写短名，名字后一个「工坊」「项目」「个人」小标签，
 * 全名与费用只进读屏名与悬停提示。
 */
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ModelConfigButton } from "./ModelConfigButton";

afterEach(cleanup);

describe("ModelConfigButton", () => {
  it("给了 track：属性就是这个名字，点按调用 onClick", () => {
    const onClick = vi.fn();
    render(<ModelConfigButton track="model_config.open" onClick={onClick} />);
    const button = screen.getByRole("button", { name: "模型配置" });
    expect(button.getAttribute("data-band-action")).toBe("model_config.open");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("不给 track：没有 data-band-action，点按照常", () => {
    const onClick = vi.fn();
    render(<ModelConfigButton onClick={onClick} />);
    const button = screen.getByRole("button", { name: "模型配置" });
    expect(button.hasAttribute("data-band-action")).toBe(false);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("对话模型与付款方：按钮写短名，名字后一个小标签；读屏名与悬停提示写全称与费用", () => {
    render(
      <ModelConfigButton
        chatName="DeepSeek V4.1 Flash"
        chatShort="V4.1 Flash"
        summary="费用：工坊的 key（王敏填写）"
        keyTag="工坊"
        onClick={() => {}}
      />,
    );
    const button = screen.getByRole("button", {
      name: "模型配置，对话 DeepSeek V4.1 Flash，费用：工坊的 key（王敏填写）",
    });
    expect(button.textContent).toBe("V4.1 Flash工坊");
    expect(within(button).getByText("工坊").className).toBe("band-mc-tag band-mc-ctl-tag");
    expect(within(button).getByText("工坊").getAttribute("aria-hidden")).toBe("true");
    expect(button.getAttribute("title")).toBe(
      "模型配置，对话 DeepSeek V4.1 Flash，费用：工坊的 key（王敏填写）",
    );
  });

  it("没有短名用全名；对话不可用（没给 chatName）时不给付款方标签，仍写「模型配置」加琥珀点", () => {
    render(<ModelConfigButton chatName="MiniMax-M2" keyTag="个人" warn onClick={() => {}} />);
    const named = screen.getByRole("button", {
      name: "模型配置，对话 MiniMax-M2，有步骤不可用",
    });
    expect(named.textContent).toBe("MiniMax-M2个人");
    expect(named.querySelector(".band-mc-dot")?.getAttribute("data-tone")).toBe("warn");
    cleanup();
    render(<ModelConfigButton keyTag="工坊" warn onClick={() => {}} />);
    const fallback = screen.getByRole("button", { name: "模型配置，有步骤不可用" });
    expect(fallback.textContent).toBe("模型配置");
    expect(within(fallback).queryByText("工坊")).toBeNull();
  });
});
