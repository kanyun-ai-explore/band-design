// @vitest-environment jsdom
/**
 * ModelConfig 的行为：第一层每行写模型、来源与费用、版本；点行推入第二层，按来源分组；点按选中回第一层、方向键只改选中；
 * 不可用项灰掉跳过并给去处；「同时用于」一起改同用途步骤；锁定与只读是静态行；对话一行的第二层就是 ComposerModel。
 * 点击与键盘走 `../overlays/test-driver`（ui-sdk 只认可信事件）。
 */
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Driver, driver } from "../overlays/test-driver";
import type { ComposerModel } from "../prompt/Composer";
import {
  MODEL_CONFIG_CHAT,
  MODEL_CONFIG_EFFORT_LABELS,
  ModelConfig,
  modelConfigPage,
  modelConfigSiblings,
  modelConfigTitle,
} from "./ModelConfig";
import { ModelConfigPopover } from "./ModelConfigShell";
import type {
  ModelConfigEffortValue,
  ModelConfigProps,
  ModelConfigSource,
  ModelConfigStep,
} from "./types";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

const go = vi.fn();
const imageSources: ModelConfigSource[] = [
  {
    id: "gateway",
    name: "团队网关",
    followsLatest: true,
    payer: "AI 短片工坊的 key",
    options: [
      { value: "mg:seedream-pro", name: "Seedream 5.0 Pro", version: "260628", price: "$0.09/张" },
      {
        value: "mg:seedream-flash",
        name: "Seedream 5.0 Flash",
        version: "260915",
        price: "$0.02/张",
      },
      {
        value: "mg:gemini-image",
        name: "Gemini 3 Pro Image",
        unavailable: {
          reason: "未开通：工坊的 key 尚未开通此模型",
          action: { label: "联系工坊管理员", onSelect: go },
        },
      },
    ],
  },
  {
    id: "ark",
    name: "火山方舟",
    payer: "项目网络凭据「方舟生产 key」",
    options: [{ value: "ark:seedream-pro", name: "Seedream 5.0 Pro" }],
  },
  {
    id: "openai",
    name: "OpenAI",
    payer: "",
    unconfigured: {
      text: "配置 OpenAI 的网络凭据后，可使用 GPT Image 2。",
      action: { label: "配置网络凭据", onSelect: go },
    },
    options: [{ value: "openai:gpt-image", name: "GPT Image 2" }],
  },
];

const STEPS: [ModelConfigStep, ModelConfigStep, ModelConfigStep] = [
  {
    id: "character",
    name: "角色设定图",
    capability: "image",
    value: "mg:seedream-pro",
    sources: imageSources,
  },
  {
    id: "storyboard",
    name: "分镜图",
    capability: "image",
    value: "mg:seedream-flash",
    sources: imageSources,
    running: true,
  },
  {
    id: "voice",
    name: "旁白配音",
    capability: "tts",
    value: "mg:mimo",
    locked: true,
    sources: [
      {
        id: "gateway",
        name: "团队网关",
        followsLatest: true,
        payer: "AI 短片工坊的 key",
        options: [{ value: "mg:mimo", name: "MiMo TTS" }],
      },
    ],
  },
];

const chat = (onChange = vi.fn()): ComposerModel => ({
  groups: [
    {
      title: "这个项目的 key",
      keys: [
        {
          id: "team",
          name: "AI 短片工坊的 key",
          from: "工坊提供",
          usage: { used: "$74", total: "$200", ratio: 0.37 },
          models: [
            { id: "opus", name: "Claude Opus 4.8", isDefault: true },
            { id: "sonnet", name: "Claude Sonnet 4.8" },
          ],
        },
        {
          id: "mine",
          name: "我的 团队网关",
          from: "Band 开通",
          models: [{ id: "sonnet", name: "Claude Sonnet 4.8" }],
        },
      ],
    },
  ],
  value: { key: "team", model: "opus" },
  onChange,
});

function Harness(
  props: Partial<ModelConfigProps> & { onPickSpy?: (ids: readonly string[], v: string) => void },
) {
  const [steps, setSteps] = useState(props.steps ?? STEPS);
  const [page, setPage] = useState<string | null>(props.page ?? null);
  return (
    <ModelConfig
      scope="me"
      {...props}
      steps={steps}
      page={page}
      onPage={setPage}
      onPick={(ids, v) => {
        props.onPickSpy?.(ids, v);
        setSteps((s) => s.map((x) => (ids.includes(x.id) ? { ...x, value: v } : x)));
      }}
    />
  );
}

describe("ModelConfig 第一层", () => {
  it("每行写步骤与用途、模型、来源与费用、版本；进行中与工坊指定", async () => {
    render(<Harness chat={chat()} />);
    await d.settle();
    const row = screen.getByRole("button", { name: /分镜图 · 图像生成 · 进行中/ });
    expect(row.textContent).toContain("Seedream 5.0 Flash");
    expect(row.textContent).toContain("团队网关 · AI 短片工坊的 key");
    expect(row.textContent).toContain("最新版本 260915");
    // 锁定：静态行，不是按钮
    expect(screen.queryByRole("button", { name: /旁白配音/ })).toBeNull();
    expect(screen.getByText("工坊指定")).toBeTruthy();
    // 对话一行：费用承担与用量
    const chatRow = screen.getByRole("button", { name: /对话/ });
    expect(chatRow.textContent).toContain("费用：AI 短片工坊的 key");
    expect(chatRow.textContent).toContain("$74 / $200");
  });

  it("只读：没有可点的行，也没有快速配置", async () => {
    render(<Harness readOnly preset={{ value: "recommended", onChange: () => {} }} />);
    await d.settle();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryByRole("radiogroup", { name: "快速配置" })).toBeNull();
  });

  it("快速配置：自定义只读，点其他段交给宿主", async () => {
    const onChange = vi.fn();
    render(<Harness preset={{ value: "custom", onChange }} />);
    await d.settle();
    await d.click(screen.getByRole("radio", { name: "成本优先" }));
    expect(onChange).toHaveBeenCalledWith("cost");
  });

  it("有与项目默认不同的步骤才给「恢复为项目默认」", async () => {
    const onReset = vi.fn();
    render(<Harness onReset={onReset} />);
    await d.settle();
    expect(screen.queryByRole("button", { name: "恢复为项目默认" })).toBeNull();
    cleanup();
    render(
      <Harness
        onReset={onReset}
        steps={STEPS.map((s, i) => (i === 0 ? { ...s, edited: true } : s))}
      />,
    );
    await d.settle();
    await d.click(screen.getByRole("button", { name: "恢复为项目默认" }));
    expect(onReset).toHaveBeenCalled();
  });

  it("来源层：宿主给 from 才写标签，读屏先念「，来自」，只读层灰色、「你的选择」墨色", async () => {
    render(
      <Harness
        chatFrom={{ text: "你的选择", mine: true }}
        steps={[
          { ...STEPS[0], from: { text: "项目默认" } },
          { ...STEPS[1], from: { text: "你的选择", mine: true } },
        ]}
      />,
    );
    await d.settle();
    const rows = screen.getAllByRole("button");
    expect(rows.some((r) => r.textContent?.includes("，来自你的选择"))).toBe(true);
    const projTag = screen.getByText("项目默认");
    expect(projTag.classList.contains("band-mc-tag")).toBe(true);
    expect(projTag.hasAttribute("data-muted")).toBe(true);
    const mine = screen.getAllByText("你的选择");
    expect(mine.every((t) => !t.hasAttribute("data-muted"))).toBe(true);
  });

  it("来源层没给（pending / blocked / unknown）：不写标签，也不写「已编辑」", async () => {
    render(<Harness steps={[{ ...STEPS[0], edited: true }]} />);
    await d.settle();
    expect(screen.queryByText("已编辑")).toBeNull();
    expect(screen.queryByText(/来自/)).toBeNull();
  });

  it("计划说这一行现在用不了（unavailableReason）：写服务端原因，不给来源层", async () => {
    render(
      <Harness
        steps={[
          {
            ...STEPS[0],
            from: { text: "项目默认" },
            unavailableReason: "暂时无法使用：团队网关 步骤的费用跟随对话的 key",
          },
        ]}
      />,
    );
    await d.settle();
    expect(screen.queryByText("项目默认")).toBeNull();
    expect(
      screen
        .getByText("暂时无法使用：团队网关 步骤的费用跟随对话的 key")
        .classList.contains("band-mc-warn"),
    ).toBe(true);
  });

  it("这一行实际用不了：给了来源层也不写（失效与不可用不猜）", async () => {
    render(
      <Harness
        steps={[
          { ...STEPS[0], value: "mg:gemini-image", from: { text: "项目默认" } },
          { ...STEPS[2], value: "mg:gone" },
        ]}
      />,
    );
    await d.settle();
    expect(screen.queryByText("项目默认")).toBeNull();
    // 锁定的步骤下线：连「工坊指定」也不写
    expect(screen.queryByText("工坊指定")).toBeNull();
  });

  it("对话行现在用不了（chatReason）：只写服务端原因，不写费用与来源层", async () => {
    render(
      <Harness
        chat={chat()}
        chatFrom={{ text: "你的选择", mine: true }}
        chatReason="对话的模型配置尚未确定。这一步的费用跟随对话的 key，对话确定后显示。"
      />,
    );
    await d.settle();
    const chatRow = screen.getByRole("button", { name: /对话/ });
    expect(chatRow.textContent).toContain(
      "对话的模型配置尚未确定。这一步的费用跟随对话的 key，对话确定后显示。",
    );
    expect(chatRow.textContent).not.toContain("费用：");
    expect(chatRow.textContent).not.toContain("来自");
  });

  it("对话一行：宿主的来源层写在行上，没给来源层时不写标签", async () => {
    render(<Harness chat={chat()} chatFrom={{ text: "你的选择", mine: true }} />);
    await d.settle();
    const chatRow = screen.getByRole("button", { name: /对话/ });
    expect(chatRow.textContent).toContain("，来自你的选择");
    cleanup();
    render(<Harness chat={chat()} />);
    await d.settle();
    expect(screen.getByRole("button", { name: /对话/ }).textContent).not.toContain("来自");
  });

  it("版本状态：固定、已更新、固定已清", async () => {
    render(
      <Harness
        steps={[
          { ...STEPS[0], version: { kind: "pinned", id: "260628" } },
          { ...STEPS[1], version: { kind: "updated", to: "261030" } },
        ]}
      />,
    );
    await d.settle();
    expect(screen.getByText(/固定 260628/)).toBeTruthy();
    expect(screen.getByText("已更新至 261030")).toBeTruthy();
    cleanup();
    render(
      <Harness
        steps={[{ ...STEPS[0], version: { kind: "pin-cleared", from: "260628", to: "261030" } }]}
      />,
    );
    await d.settle();
    expect(screen.getByText("固定的 260628 已下线，改用 261030")).toBeTruthy();
  });

  it("当前模型不可用：模型名标琥珀，写原因", async () => {
    render(<Harness steps={[{ ...STEPS[0], value: "mg:gemini-image" }]} />);
    await d.settle();
    expect(screen.getByText("未开通：工坊的 key 尚未开通此模型")).toBeTruthy();
    expect(screen.getByText("Gemini 3 Pro Image").hasAttribute("data-bad")).toBe(true);
  });
});

describe("ModelConfig 第二层", () => {
  it("点行推入：按来源分组，组头写费用；未配置的来源给去处", async () => {
    render(<Harness />);
    await d.settle();
    await d.click(screen.getByRole("button", { name: /分镜图/ }));
    const group = screen.getByRole("radiogroup", { name: "分镜图的模型" });
    expect(within(group).getByRole("region", { name: "团队网关" }).textContent).toContain(
      "费用：AI 短片工坊的 key",
    );
    expect(within(group).getByRole("region", { name: "OpenAI" }).textContent).toContain(
      "未配置网络凭据",
    );
    await d.click(screen.getByRole("button", { name: /配置网络凭据/ }));
    expect(go).toHaveBeenCalled();
  });

  it("点按选中回到第一层；方向键只改选中，留在第二层", async () => {
    const spy = vi.fn();
    render(<Harness page="storyboard" onPickSpy={spy} />);
    await d.settle();
    const flash = within(screen.getByRole("region", { name: "团队网关" })).getByRole("radio", {
      name: /Seedream 5.0 Flash/,
    });
    act(() => flash.focus());
    // Flash 往上一个是 Pro（不可用的 Gemini 被跳过）
    await d.keys("ArrowUp");
    expect(spy).toHaveBeenLastCalledWith(["storyboard"], "mg:seedream-pro");
    expect(screen.getByRole("radiogroup", { name: "分镜图的模型" })).toBeTruthy();
    await d.click(screen.getByRole("radio", { name: /火山方舟|Seedream 5.0 Pro/, checked: false }));
    expect(screen.queryByRole("radiogroup", { name: "分镜图的模型" })).toBeNull();
  });

  it("不可用项：禁用、写原因、给去处", async () => {
    render(<Harness page="storyboard" />);
    await d.settle();
    const gem = screen.getByRole("radio", { name: /Gemini 3 Pro Image/ });
    expect(gem.getAttribute("aria-disabled") === "true" || gem.hasAttribute("disabled")).toBe(true);
    expect(screen.getByText("未开通：工坊的 key 尚未开通此模型")).toBeTruthy();
    expect(screen.getByRole("button", { name: /联系工坊管理员/ })).toBeTruthy();
  });

  it("同时用于：勾上后一起改同用途、未锁定的步骤", async () => {
    const spy = vi.fn();
    render(<Harness page="storyboard" onPickSpy={spy} />);
    await d.settle();
    await d.click(screen.getByRole("checkbox", { name: /同时用于「角色设定图」/ }));
    const pro = within(screen.getByRole("region", { name: "火山方舟" })).getByRole("radio");
    await d.click(pro);
    expect(spy).toHaveBeenLastCalledWith(["storyboard", "character"], "ark:seedream-pro");
  });

  it("仅这一次：直接是第二层，选中不跳走，没有「同时用于」，画确认动作", async () => {
    const spy = vi.fn();
    render(
      <Harness
        scope="once"
        steps={[STEPS[1]]}
        onPickSpy={spy}
        foot="只用于这一次，不改变你的模型配置。"
        actions={<button type="button">重试</button>}
      />,
    );
    await d.settle();
    expect(screen.queryByRole("checkbox")).toBeNull();
    await d.click(within(screen.getByRole("region", { name: "火山方舟" })).getByRole("radio"));
    expect(spy).toHaveBeenLastCalledWith(["storyboard"], "ark:seedream-pro");
    expect(screen.getByRole("radiogroup", { name: "分镜图的模型" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "重试" })).toBeTruthy();
  });

  it("对话的第二层：换 key 时模型跟着落到这把 key 能用的；点模型回第一层", async () => {
    const onChange = vi.fn();
    render(<Harness chat={chat(onChange)} page={MODEL_CONFIG_CHAT} />);
    await d.settle();
    await d.click(screen.getByRole("radio", { name: /我的 团队网关/ }));
    expect(onChange).toHaveBeenLastCalledWith({ key: "mine", model: "sonnet" });
    await d.click(screen.getByRole("radio", { name: /Claude Sonnet 4.8/ }));
    expect(onChange).toHaveBeenLastCalledWith({ key: "team", model: "sonnet" });
    expect(screen.queryByRole("radiogroup", { name: "对话模型" })).toBeNull();
  });
});

describe("纯函数", () => {
  it("标题：第一层模型配置，第二层步骤 · 用途", () => {
    expect(modelConfigTitle(STEPS, null)).toBe("模型配置");
    expect(modelConfigTitle(STEPS, "storyboard")).toBe("分镜图 · 图像生成");
    expect(modelConfigTitle(STEPS, MODEL_CONFIG_CHAT)).toBe("对话");
  });
  it("同时用于：跳过锁定、不同用途与没有这个可用选项的步骤", () => {
    expect(modelConfigSiblings(STEPS, STEPS[1], "mg:seedream-pro").map((s) => s.id)).toEqual([
      "character",
    ]);
    expect(modelConfigSiblings(STEPS, STEPS[1], "mg:gemini-image")).toEqual([]);
  });
  it("实际显示的层：锁定、只读、过时的 id 都落回第一层", () => {
    const base = { scope: "me" as const, steps: STEPS };
    expect(modelConfigPage({ ...base, page: "voice" })).toBeNull();
    expect(modelConfigPage({ ...base, page: "storyboard", readOnly: true })).toBeNull();
    expect(modelConfigPage({ ...base, page: "gone" })).toBeNull();
    expect(modelConfigPage({ ...base, page: MODEL_CONFIG_CHAT })).toBeNull();
    expect(modelConfigPage({ ...base, page: "storyboard" })).toBe("storyboard");
  });
});

describe("评审回归", () => {
  it("整组用不了的 key 灰掉、写原因、点不动", async () => {
    const onChange = vi.fn();
    const c = chat(onChange);
    const model: ComposerModel = {
      ...c,
      groups: [
        ...c.groups,
        {
          title: "只这次用我自己的",
          unavailable: "功能还没上线",
          keys: [
            { id: "solo", name: "我的 key", from: "个人设置", models: [{ id: "x", name: "X" }] },
          ],
        },
      ],
    };
    render(<Harness chat={model} page={MODEL_CONFIG_CHAT} />);
    await d.settle();
    expect(screen.getByText("功能还没上线")).toBeTruthy();
    await d.click(screen.getByRole("radio", { name: /我的 key/ }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("当前模型下线时也给「同时用于」，并一起修好同用途的步骤", async () => {
    const spy = vi.fn();
    const broken = STEPS.map((s) => (s.capability === "image" ? { ...s, value: "mg:old" } : s));
    render(<Harness steps={broken} page="storyboard" onPickSpy={spy} />);
    await d.settle();
    await d.click(screen.getByRole("checkbox", { name: /同时用于「角色设定图」/ }));
    await d.click(within(screen.getByRole("region", { name: "火山方舟" })).getByRole("radio"));
    expect(spy).toHaveBeenLastCalledWith(["storyboard", "character"], "ark:seedream-pro");
  });

  it("锁定的步骤下线：不叫人去编辑", async () => {
    render(<Harness steps={[{ ...STEPS[2], value: "mg:gone" }]} />);
    await d.settle();
    expect(screen.getByText("当前模型已下线，请联系工坊管理员")).toBeTruthy();
  });

  it("换层后焦点落在新的一层：推入到选中项，返回到打开它的那一行", async () => {
    render(<Harness />);
    await d.settle();
    await d.click(screen.getByRole("button", { name: /分镜图/ }));
    await d.settle();
    expect(document.activeElement?.getAttribute("aria-checked")).toBe("true");
    await d.click(within(screen.getByRole("region", { name: "火山方舟" })).getByRole("radio"));
    await d.settle();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /分镜图/ }));
  });

  it("对话的 key 已不在列表里：仍画对话一行，可以点开重选", async () => {
    const c = chat();
    render(<Harness chat={{ ...c, value: { key: "gone", model: "opus" } }} />);
    await d.settle();
    const row = screen.getByRole("button", { name: /对话/ });
    expect(row.textContent).toContain("原来的 key 已不可用");
  });

  it("选中项在未配置凭据的来源里：说未配置，不说下线", async () => {
    render(<Harness steps={[{ ...STEPS[0], value: "openai:gpt-image" }]} />);
    await d.settle();
    expect(screen.getByText("未配置：项目还没有OpenAI的网络凭据")).toBeTruthy();
    expect(screen.getByText("GPT Image 2")).toBeTruthy();
  });

  it("勾了同时用于，方向键移动只改这一步", async () => {
    const spy = vi.fn();
    render(<Harness page="storyboard" onPickSpy={spy} />);
    await d.settle();
    await d.click(screen.getByRole("checkbox", { name: /同时用于/ }));
    act(() =>
      within(screen.getByRole("region", { name: "团队网关" }))
        .getByRole("radio", { name: /Seedream 5.0 Flash/ })
        .focus(),
    );
    await d.keys("ArrowUp");
    expect(spy).toHaveBeenLastCalledWith(["storyboard"], "mg:seedream-pro");
  });

  it("点已选中的那项当确认：回第一层，并按「同时用于」一起改", async () => {
    const spy = vi.fn();
    render(<Harness page="storyboard" onPickSpy={spy} />);
    await d.settle();
    await d.click(screen.getByRole("checkbox", { name: /同时用于/ }));
    await d.click(
      within(screen.getByRole("region", { name: "团队网关" })).getByRole("radio", {
        name: /Seedream 5.0 Flash/,
      }),
    );
    expect(spy).toHaveBeenLastCalledWith(["storyboard", "character"], "mg:seedream-flash");
    expect(screen.queryByRole("radiogroup", { name: "分镜图的模型" })).toBeNull();
  });

  it("对话的模型这把 key 已不提供：对话一行标出来", async () => {
    const c = chat();
    render(<Harness chat={{ ...c, value: { key: "team", model: "opus-old" } }} />);
    await d.settle();
    expect(screen.getByText("这把 key 已不提供这个模型，请编辑")).toBeTruthy();
  });
});

describe("思考强度（chatThinking 与 chatEffort）", () => {
  it("第一层对话行：传 chatThinking 显示「思考强度：<值>」，未传或空白不显示", async () => {
    render(<Harness chat={chat()} chatThinking="低" />);
    await d.settle();
    const row = screen.getByRole("button", { name: /对话/ });
    expect(row.textContent).toContain("思考强度：低");

    cleanup();
    render(<Harness chat={chat()} chatThinking="   " />);
    await d.settle();
    expect(screen.getByRole("button", { name: /对话/ }).textContent).not.toContain("思考强度");
  });

  it("第一层对话行：存在 chatReason 或 key/模型不可用告警时不显示思考强度", async () => {
    render(
      <Harness
        chat={chat()}
        chatThinking="低"
        chatReason="对话的模型配置尚未确定。"
      />,
    );
    await d.settle();
    expect(screen.getByRole("button", { name: /对话/ }).textContent).not.toContain("思考强度");

    cleanup();
    const c = chat();
    render(
      <Harness
        chat={{ ...c, value: { key: "gone", model: "opus" } }}
        chatThinking="高"
      />,
    );
    await d.settle();
    expect(screen.getByRole("button", { name: /对话/ }).textContent).not.toContain("思考强度");
  });

  it("第二层对话：渲染五档思考强度、右侧模型提示与标准说明句，点按与方向键可切换", async () => {
    const onEffort = vi.fn();
    function EffortHarness() {
      const [effort, setEffort] = useState<"" | "low" | "medium" | "high" | "max">("low");
      return (
        <Harness
          chat={chat()}
          page={MODEL_CONFIG_CHAT}
          chatEffort={{
            modelName: "MiniMax-M2",
            configName: "MiniMax",
            value: effort,
            onChange: (next) => {
              onEffort(next);
              setEffort(next);
            },
          }}
        />
      );
    }

    render(<EffortHarness />);
    await d.settle();

    const region = screen.getByRole("region", { name: "思考强度" });
    expect(region.textContent).toContain("只对 MiniMax-M2 生效");
    expect(region.textContent).toContain(
      "调低：回复更快、费用更少，不再反复推敲简单问题；代价是复杂任务可能考虑不周。保存在你的「MiniMax」配置里，所有项目都按它；换成别的模型时按那个模型自己的设置。「不设置」按平台默认。",
    );

    const group = screen.getByRole("radiogroup", { name: "思考强度" });
    const radios = within(group).getAllByRole("radio");
    expect(radios.map((r) => r.textContent)).toEqual(["不设置", "低", "中", "高", "最高"]);
    expect(within(group).getByRole("radio", { name: "低" }).getAttribute("aria-checked")).toBe(
      "true",
    );

    await d.click(within(group).getByRole("radio", { name: "最高" }));
    expect(onEffort).toHaveBeenLastCalledWith("max");
    expect(within(group).getByRole("radio", { name: "最高" }).getAttribute("aria-checked")).toBe(
      "true",
    );

    await d.click(within(group).getByRole("radio", { name: "不设置" }));
    expect(onEffort).toHaveBeenLastCalledWith("");

    const none = within(group).getByRole("radio", { name: "不设置" });
    act(() => none.focus());
    await d.keys("ArrowRight");
    expect(onEffort).toHaveBeenLastCalledWith("low");
  });

  it("第二层对话：传 chatEffort 时点选或重选对话模型留在第二层，换模型后右侧模型名同步更新", async () => {
    const onModel = vi.fn();
    function StatefulChatEffort() {
      const [val, setVal] = useState({ key: "team", model: "opus" });
      const base = {
        ...chat(),
        value: val,
        onChange: (next: { key: string; model: string }) => {
          onModel(next);
          setVal(next);
        },
      };
      return (
        <Harness
          chat={base}
          page={MODEL_CONFIG_CHAT}
          chatEffort={{
            configName: "测试配置",
            value: "medium",
            onChange: () => {},
          }}
        />
      );
    }

    render(<StatefulChatEffort />);
    await d.settle();
    // 未显式传 modelName 时自动取当前选中对话模型的显示名
    expect(screen.getByRole("region", { name: "思考强度" }).textContent).toContain(
      "只对 Claude Opus 4.8 生效",
    );

    // 点选新模型：留在第二层且提示同步更新为新模型名
    await d.click(screen.getByRole("radio", { name: /Claude Sonnet 4.8/ }));
    expect(onModel).toHaveBeenLastCalledWith({ key: "team", model: "sonnet" });
    expect(screen.getByRole("radiogroup", { name: "对话模型" })).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "思考强度" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "思考强度" }).textContent).toContain(
      "只对 Claude Sonnet 4.8 生效",
    );

    // 再次点选已选中模型：同样停留在第二层
    await d.click(screen.getByRole("radio", { name: /Claude Sonnet 4.8/ }));
    expect(screen.getByRole("radiogroup", { name: "思考强度" })).toBeTruthy();
  });

  it("第二层对话：busy / disabled 禁用切换，状态与错误提示按 role 与 tone 展示", async () => {
    const onEffort = vi.fn();
    render(
      <Harness
        chat={chat()}
        page={MODEL_CONFIG_CHAT}
        chatEffort={{
          modelName: "",
          value: "low",
          busy: true,
          error: "旧错误不应压过保存中",
          onChange: onEffort,
        }}
      />,
    );
    await d.settle();
    const region = screen.getByRole("region", { name: "思考强度" });
    expect(region.textContent).not.toContain("只对");
    expect(region.textContent).toContain("保存在当前配置里");
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("正在保存…");
    expect(status.getAttribute("data-tone")).toBe("busy");

    await d.click(within(region).getByRole("radio", { name: "高" }));
    expect(onEffort).not.toHaveBeenCalled();

    cleanup();
    render(
      <Harness
        chat={chat()}
        page={MODEL_CONFIG_CHAT}
        chatEffort={{
          value: "low",
          error: "保存失败：网络异常",
          onChange: onEffort,
        }}
      />,
    );
    await d.settle();
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe("保存失败：网络异常");
    expect(alert.getAttribute("data-tone")).toBe("error");

    cleanup();
    render(
      <Harness
        chat={chat()}
        page={MODEL_CONFIG_CHAT}
        chatEffort={{
          value: "high",
          saved: "已保存：高",
          description: "自定义说明",
          onChange: onEffort,
        }}
      />,
    );
    await d.settle();
    expect(screen.getByText("自定义说明")).toBeTruthy();
    const saved = screen.getByRole("status");
    expect(saved.textContent).toBe("已保存：高");
    expect(saved.getAttribute("data-tone")).toBe("saved");
  });

  it("外壳透传：在 ModelConfigPopover 中切模型留在第二层、改思考强度后点「返回」回第一层看到新强度", async () => {
    function PopoverFlow() {
      const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
      const [open, setOpen] = useState(true);
      const [page, setPage] = useState<string | null>(null);
      const [val, setVal] = useState({ key: "team", model: "opus" });
      const [efforts, setEfforts] = useState<Record<string, ModelConfigEffortValue>>({
        opus: "low",
      });
      const base = { ...chat(), value: val, onChange: setVal };
      const curEffort = efforts[val.model] ?? "";
      return (
        <>
          <button type="button" ref={setAnchor} onClick={() => setOpen(true)}>
            触发器
          </button>
          <ModelConfigPopover
            open={open}
            onOpenChange={setOpen}
            anchor={anchor}
            scope="me"
            steps={STEPS}
            onPick={() => {}}
            chat={base}
            chatThinking={curEffort ? MODEL_CONFIG_EFFORT_LABELS[curEffort] : undefined}
            chatEffort={{
              configName: "示例配置",
              value: curEffort,
              onChange: (next) => setEfforts((prev) => ({ ...prev, [val.model]: next })),
            }}
            page={page}
            onPage={setPage}
          />
        </>
      );
    }

    render(<PopoverFlow />);
    await d.settle();

    // 第一层初始显示思考强度：低
    const chatRow = screen.getByRole("button", { name: /对话/ });
    expect(chatRow.textContent).toContain("思考强度：低");

    // 推入第二层
    await d.click(chatRow);
    expect(screen.getByRole("region", { name: "思考强度" }).textContent).toContain(
      "只对 Claude Opus 4.8 生效",
    );

    // 切换对话模型：留在第二层，且新模型默认「不设置」
    await d.click(screen.getByRole("radio", { name: /Claude Sonnet 4.8/ }));
    expect(screen.getByRole("region", { name: "思考强度" }).textContent).toContain(
      "只对 Claude Sonnet 4.8 生效",
    );
    const effortGroup = screen.getByRole("radiogroup", { name: "思考强度" });
    expect(
      within(effortGroup).getByRole("radio", { name: "不设置" }).getAttribute("aria-checked"),
    ).toBe("true");

    // 为新模型设置「高」
    await d.click(within(effortGroup).getByRole("radio", { name: "高" }));
    expect(
      within(effortGroup).getByRole("radio", { name: "高" }).getAttribute("aria-checked"),
    ).toBe("true");

    // 点返回回到第一层，看到思考强度：高
    await d.click(screen.getByRole("button", { name: "返回" }));
    const updatedRow = screen.getByRole("button", { name: /对话/ });
    expect(updatedRow.textContent).toContain("Claude Sonnet 4.8");
    expect(updatedRow.textContent).toContain("思考强度：高");
  });
});
