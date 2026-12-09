/**
 * 输入框工具栏常驻的「模型配置」（有生成步骤的工坊才出现，取代只管对话的「模型 · key」按钮）：图标 + 对话模型名 + 付款方小标签 + 展开箭头。
 * 名字写对话模型的短名（没有就用全名），标签只写这把 key 归谁（「工坊」「项目」「个人」）；哪把 key、谁填的写在弹层里。
 * 与项目默认不同时名字后一个强调色小点。样式沿用输入框工具栏的按钮（`band-plugin-react-prompt-ctl`）。
 *
 * 对话不是 `ok`（`pending` / `blocked` / `unknown`）时不给 `chatName`：仍写「模型配置」加琥珀点，来源层与付款方不猜。
 */
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { type MouseEvent, type Ref, forwardRef } from "react";
import { Icon } from "../icon";
import "../prompt/prompt.css";
import "./model-config.css";

/** 付款方小标签：只写这把 key 归谁，不写谁的哪一把。 */
export type ModelConfigKeyTag = "工坊" | "项目" | "个人";

export interface ModelConfigButtonProps {
  /** 对话模型的全名（读屏与悬停提示里用）；不给就写「模型配置」 */
  chatName?: string;
  /** 按钮上写的短名（目录的 `short`，没有就用全名） */
  chatShort?: string;
  /**
   * 读屏补充（拼在「模型配置，对话 <全名>」之后）：「费用：工坊的 key（王敏填写）」。
   * 旧用法是在没有 `chatName` 时整句给：「对话 Claude Opus 4.8」。
   */
  summary?: string;
  /** 名字后的付款方小标签 */
  keyTag?: ModelConfigKeyTag;
  /** 有与项目默认不同的步骤 */
  edited?: boolean;
  /** 某一步当前不可用：小点变琥珀色 */
  warn?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  /** 可被统计的点击名：原样写进 `data-band-action`，不给就不写 */
  track?: string;
  onClick(e: MouseEvent<HTMLButtonElement>): void;
}

export const ModelConfigButton = forwardRef(function ModelConfigButton(
  {
    chatName,
    chatShort,
    summary,
    keyTag,
    edited,
    warn,
    expanded,
    disabled,
    track,
    onClick,
  }: ModelConfigButtonProps,
  ref: Ref<HTMLButtonElement>,
) {
  const dot = warn ? "warn" : edited ? "edited" : undefined;
  // 读屏名与悬停提示写全称与费用；对话不是 ok（没给 chatName）时只写「模型配置」与状态
  const label = [
    "模型配置",
    chatName ? `对话 ${chatName}` : undefined,
    summary,
    warn ? "有步骤不可用" : edited ? "已编辑" : undefined,
  ]
    .filter(Boolean)
    .join("，");
  return (
    <button
      ref={ref}
      type="button"
      className="band-plugin-react-prompt-ctl band-mc-ctl"
      data-kind="model"
      data-band-model-config=""
      data-band-action={track}
      aria-haspopup="dialog"
      aria-expanded={expanded ?? false}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon icon={SlidersHorizontal} className="band-mc-ctl-i" />
      <span className="band-plugin-react-prompt-ctl-name">
        {chatName ? (chatShort ?? chatName) : "模型配置"}
      </span>
      {chatName && keyTag && (
        <span className="band-mc-tag band-mc-ctl-tag" data-muted="" aria-hidden="true">
          {keyTag}
        </span>
      )}
      {dot && <span className="band-mc-dot" data-tone={dot} aria-hidden="true" />}
      <Icon icon={ChevronDown} className="band-plugin-react-prompt-chev" />
    </button>
  );
});
