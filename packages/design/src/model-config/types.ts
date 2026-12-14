/**
 * 模型配置的视图类型。
 * 只认 props：服务端读口到这些类型的映射在宿主/插件里做。
 */
import type { ReactNode } from "react";
import type { ComposerModel } from "../prompt/Composer";

/** 生成用途。对话不算一个步骤，单独一行（见 {@link ModelConfigProps.chat}）。 */
export type ModelConfigCapability = "image" | "video" | "tts";

/**
 * 作用范围：同一套两层结构，只差范围。
 * - `me`：我在本项目（输入框「模型配置」、回合条展开后的「编辑」）
 * - `project`：项目默认（项目设置）
 * - `once`：仅这一次（产物「重新生成」、回合条「更换模型并重试」）：直接是第二层，只有一个步骤
 */
export type ModelConfigScope = "me" | "project" | "once";

/** 一个去处：「前往团队网关申请」「联系工坊管理员」「配置网络凭据」。 */
export interface ModelConfigAction {
  label: string;
  onSelect(): void;
}

/** 第二层的一个模型。 */
export interface ModelConfigOption {
  /** 选与存都用它；宿主自己编码来源、模型族与凭据，组件只比相等 */
  value: string;
  /** 「Seedream 5.0 Pro」 */
  name: string;
  /** 按当前费用承担解析出的版本（日期段）：「260628」；外部服务商没有 */
  version?: string;
  /** 「$0.09/张」；目录读不到或单价为 0 不给，不写猜的 */
  price?: string;
  /** 状态暂时无法确认时给一句说明，仍允许选择。 */
  note?: string;
  /** 给了就灰掉、选不了，写原因；有去处时行下给一个链接样式的按钮 */
  unavailable?: { reason: string; action?: ModelConfigAction };
}

/** 第二层的一组：一个来源（团队网关 / 火山方舟 / OpenAI）。 */
export interface ModelConfigSource {
  id: string;
  /** 「团队网关」「火山方舟」 */
  name: string;
  /** 费用由谁承担，组头写「费用：…」，第一层行里写「来源 · …」：「AI 短片工坊的 key」「项目网络凭据「方舟生产 key」」 */
  payer: string;
  /** 是否默认跟随最新版本（未传 option.version 时在元信息里显示「跟随最新版本」） */
  followsLatest?: boolean;
  /** 这个来源还没配凭据：组里不列模型，给一句说明与去处 */
  unconfigured?: { text: string; action: ModelConfigAction };
  options: readonly ModelConfigOption[];
}

/** 版本状态（用于支持版本跟踪的来源）。 */
export type ModelConfigVersion =
  /** 跟随最新版本（缺省） */
  | { kind: "latest" }
  /** 项目默认固定了版本 */
  | { kind: "pinned"; id: string }
  /** 7 天内跟了新版本 */
  | { kind: "updated"; to: string }
  /** 固定的版本下线、已改用同族最新 */
  | { kind: "pin-cleared"; from: string; to: string };

/** 第一层一行末尾的来源层：「你的选择」「项目默认」「工坊的 key」「工坊指定」… */
export interface ModelConfigFrom {
  text: string;
  /** 你自己在这一回合选过（「你的选择」）：墨色；只读层灰色。 */
  mine?: boolean;
}

/** 第一层的一行：工坊一个步骤上的一项用途。 */
export interface ModelConfigStep {
  /** 宿主的键（通常是 `stage:capability`） */
  id: string;
  /** 步骤名：「分镜图」 */
  name: string;
  capability: ModelConfigCapability;
  /** 当前选中的选项 value */
  value: string;
  sources: readonly ModelConfigSource[];
  /**
   * 这一行实际按哪一层出：只在计划成功（`ok`）时给；没算出来、被挡、读不到时不给，
   * 界面不猜来源层（`pending` / `blocked` / `unknown`，1a）。
   */
  from?: ModelConfigFrom;
  /**
   * 这一行现在用不了的原因（服务端的 `reason`，照写）：`pending` / `blocked` / `unknown` 时界面写在行下，
   * 不给来源层、不猜。选项本身不可用的原因仍写在各选项的 `unavailable` 上。
   */
  unavailableReason?: string;
  /** 工坊只给了一个：只读，写「工坊指定」 */
  locked?: boolean;
  /** 与项目默认不同：给「恢复为项目默认」；行上的标签由 {@link ModelConfigFrom} 画，不另写「已编辑」 */
  edited?: boolean;
  /** 这一步正在进行：步骤名后写「进行中」 */
  running?: boolean;
  version?: ModelConfigVersion;
}

export type ModelConfigPreset = "recommended" | "quality" | "cost" | "custom";

/** 对话模型的思考强度档位；空字符串表示「不设置」（按平台默认）。 */
export type ModelConfigEffortValue = "" | "low" | "medium" | "high" | "max";

/** 对话第二层的思考强度设置（只认 props，读写、回滚与权限判断由调用方负责）。 */
export interface ModelConfigChatEffort {
  /** 当前对话模型的显示名：组头右侧显示「只对 <modelName> 生效」；未传时回退为当前选中对话模型的显示名。 */
  modelName?: string;
  /** 当前配置名：用于标准说明句中的「保存在你的「<configName>」配置里」。 */
  configName?: string;
  /** 自定义说明句；传入时替代标准说明句。 */
  description?: ReactNode;
  /** 当前值（`""` 表示「不设置」）。 */
  value: ModelConfigEffortValue;
  /** 禁用切换（例如只读或当前配置不可写）。 */
  disabled?: boolean;
  /** 正在保存：禁用切换并在组下提示状态（`true` 显示「正在保存…」，传字符串则直接显示该文案）。 */
  busy?: boolean | string;
  /** 已保存提示文案（例如「已保存：低」）。 */
  saved?: string;
  /** 读取或保存失败原因（贴组下以错误色显示）。 */
  error?: string;
  /** 用户切换档位时回调。 */
  onChange(next: ModelConfigEffortValue): void;
}

export interface ModelConfigProps {
  scope: ModelConfigScope;
  /** 第一层列哪些步骤；`once` 只给一个 */
  steps: readonly ModelConfigStep[];
  /**
   * 选了一个模型：`stepIds` 是这一步加上勾了「同时用于」的其他步骤（同用途、未锁定、有同一个可用选项）。
   * 方向键在选项间移动也会调（单选的标准语义）；要写服务端的宿主（项目默认）自己合并连续的调用再写。
   */
  onPick(stepIds: readonly string[], value: string): void;
  /**
   * 对话一行：模型与费用承担（key）、用量，第二层就是 `ComposerModel` 的 key 与模型。`once` 不画。
   */
  chat?: ComposerModel;
  /**
   * 对话一行的来源层（「你的选择」「你的默认配置」「工坊的 key」…）：只在这一回合算得出实际用的 key 时给，
   * 算不出、被挡或读不到时不给（界面不猜）。
   */
  chatFrom?: ModelConfigFrom;
  /**
   * 对话那一项现在用不了的原因（服务端 `reason`）：给了就写在对话行下，不给来源层与费用句，不猜。
   * `pending` / `blocked` / `unknown` 或读不到时用。
   */
  chatReason?: string;
  /**
   * 第一层「对话」行元信息里的思考强度展示值（例如「低」「中」「高」「最高」）：
   * 传入非空字符串且对话行无告警或不可用原因时渲染「思考强度：<chatThinking>」；未传或空串时不渲染。
   */
  chatThinking?: string;
  /**
   * 第二层「对话」中的思考强度设置段：传入时在「对话模型」与底部说明之间渲染五档分段控件与说明句；
   * 传入后在对话第二层点选对话模型会停留在第二层，便于继续查看或调整该模型的思考强度。未传时不渲染且保持原有交互。
   */
  chatEffort?: ModelConfigChatEffort;
  /** 快速配置：值由宿主按当前选择反推（都不匹配就是 `custom`），选一段由宿主算出每步的选择 */
  preset?: { value: ModelConfigPreset; onChange(next: Exclude<ModelConfigPreset, "custom">): void };
  /**
   * 只读（成员看项目默认）：行不能点，不画快速配置。项目设置里它放在 `SettingsSection` 里当一项设置的内容：
   * 两层的行与模型列表是这一项自己的控件（与输入框共用一套），分区与标题仍用 Settings*。
   */
  readOnly?: boolean;
  /** 正在核新 key 的媒体选项，仍可以打开对话的模型和 key。 */
  mediaDisabled?: boolean;
  /** 第二层显示哪个（步骤 id 或 {@link MODEL_CONFIG_CHAT}）；受控，外壳据此画返回与标题 */
  page: string | null;
  onPage(page: string | null): void;
  /** 底部一句说明（作用范围） */
  foot?: ReactNode;
  /** 有与项目默认不同的步骤时，底部给「恢复为项目默认」 */
  onReset?(): void;
  /** 模型目录读不到：底部一句「模型目录暂时无法读取，单价未显示」 */
  catalogUnavailable?: boolean;
  /** `once` 的确认动作（「重试」「重新生成」），画在最下面 */
  actions?: ReactNode;
}
