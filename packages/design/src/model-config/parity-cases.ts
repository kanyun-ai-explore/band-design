import type { ComposerModel } from "../prompt/Composer";
import { MODEL_CONFIG_CHAT } from "./ModelConfig";
import type { ModelConfigProps, ModelConfigSource, ModelConfigStep } from "./types";

const noop = () => {};

const imageSources: readonly ModelConfigSource[] = [
  {
    id: "gateway",
    name: "团队网关",
    followsLatest: true,
    payer: "示例工坊的 key",
    options: [
      { value: "mg:seedream-pro", name: "Seedream 5.0 Pro", version: "260628", price: "$0.09/张" },
      { value: "mg:seedream-flash", name: "Seedream 5.0 Flash", version: "260915", price: "$0.02/张" },
      {
        value: "mg:gemini-image",
        name: "Gemini 3 Pro Image",
        unavailable: {
          reason: "未开通：工坊的 key 尚未开通此模型",
          action: { label: "联系工坊管理员", onSelect: noop },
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
];

const steps: readonly [ModelConfigStep, ModelConfigStep, ModelConfigStep] = [
  {
    id: "character",
    name: "角色设定图",
    capability: "image",
    value: "mg:seedream-pro",
    sources: imageSources,
    from: { text: "项目默认" },
  },
  {
    id: "storyboard",
    name: "分镜图",
    capability: "image",
    value: "mg:seedream-flash",
    sources: imageSources,
    from: { text: "你的选择", mine: true },
    edited: true,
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
        payer: "示例工坊的 key",
        options: [{ value: "mg:mimo", name: "MiMo TTS" }],
      },
    ],
  },
];

const baseChat: ComposerModel = {
  groups: [
    {
      title: "这条消息用的 key · 你自己的",
      keys: [
        {
          id: "mc_personal",
          name: "你的「示例配置」",
          from: "个人设置",
          payer: "你的「示例配置」",
          usage: { used: "$12.40", total: "$200", ratio: 0.062 },
          models: [
            { id: "minimax-m2", name: "MiniMax-M2", isDefault: true },
            { id: "minimax-m2.5", name: "MiniMax-M2.5-highspeed", rate: "1×" },
          ],
        },
      ],
    },
    {
      title: "这条消息用的 key · 工坊提供",
      keys: [
        {
          id: "team",
          name: "工坊的 key",
          from: "工坊提供",
          payer: "工坊的 key",
          models: [{ id: "deepseek-v4", name: "DeepSeek V4.1 Flash" }],
        },
      ],
    },
  ],
  value: { key: "mc_personal", model: "minimax-m2" },
  onChange: noop,
  foot: "对话的费用与模型只影响你交给 AI 的消息。",
};

/** 虚构输入；不传新可选 props 时覆盖 ModelConfig / ChatPicker 的原有结构分支。 */
export const parityCases: Record<string, ModelConfigProps> = {
  page1Full: {
    scope: "me",
    steps,
    onPick: noop,
    chat: baseChat,
    chatFrom: { text: "你的选择", mine: true },
    preset: { value: "recommended", onChange: noop },
    page: null,
    onPage: noop,
    foot: "只改你在这个项目里交给 AI 的消息。",
    onReset: noop,
  },
  page1ChatReason: {
    scope: "me",
    steps,
    onPick: noop,
    chat: baseChat,
    chatFrom: { text: "你的选择", mine: true },
    chatReason: "对话的模型配置尚未确定。",
    page: null,
    onPage: noop,
  },
  page1ChatMissingKey: {
    scope: "me",
    steps,
    onPick: noop,
    chat: { ...baseChat, value: { key: "gone", model: "minimax-m2" } },
    page: null,
    onPage: noop,
  },
  page1ReadOnly: {
    scope: "project",
    steps,
    onPick: noop,
    chat: baseChat,
    readOnly: true,
    page: null,
    onPage: noop,
  },
  page2Chat: {
    scope: "me",
    steps,
    onPick: noop,
    chat: baseChat,
    page: MODEL_CONFIG_CHAT,
    onPage: noop,
  },
  page2ChatNoFoot: {
    scope: "me",
    steps,
    onPick: noop,
    chat: { ...baseChat, foot: undefined },
    page: MODEL_CONFIG_CHAT,
    onPage: noop,
  },
  page2ChatUnavailable: {
    scope: "me",
    steps,
    onPick: noop,
    chat: {
      ...baseChat,
      groups: [
        ...baseChat.groups,
        {
          title: "不可用分组",
          unavailable: "当前不可用",
          keys: [
            {
              id: "off",
              name: "示例不可用 key",
              from: "个人设置",
              models: [{ id: "m-off", name: "已下线模型", unavailable: "该模型已下线" }],
            },
          ],
        },
      ],
    },
    page: MODEL_CONFIG_CHAT,
    onPage: noop,
  },
  page2Step: {
    scope: "me",
    steps,
    onPick: noop,
    chat: baseChat,
    page: "storyboard",
    onPage: noop,
    foot: "只改你在这个项目里交给 AI 的消息。",
  },
  scopeOnce: {
    scope: "once",
    steps: [steps[1]],
    onPick: noop,
    page: "storyboard",
    onPage: noop,
    foot: "只用于这一次，不改变你的模型配置。",
  },
};
