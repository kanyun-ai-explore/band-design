import { type KeyboardEvent, type ReactNode, useId, useState } from "react";
import { withImeGuard } from "../ime";
import "./decision-card.css";

/** 决策卡语义色调：`warn` 仅由宿主/锁定审批层用于需要人拍板的节点。 */
export type DecisionTone = "default" | "warn" | "bad";

/** 单个可选项。 */
export interface DecisionOption {
  id: string;
  label: string;
  /** 选项补充说明（如取舍原因或影响范围）。 */
  description?: string;
  /** 右侧短注（如「最快」「不改数据库」）。 */
  meta?: string;
  /** 推荐标记（显示「推荐」小标）。 */
  recommended?: boolean;
  disabled?: boolean;
}

/** 确认提交时回传的选择结果。 */
export interface DecisionValue {
  /** 已选中的选项 id 列表（单选长度 0 或 1，多选 0..N）。 */
  selectedIds: string[];
  /** 用户在自填框输入的内容（若启用 `allowCustom`）。 */
  customText: string;
}

/** 落定后的收束态描述。 */
export interface DecisionResolved {
  /** 最终决定摘要（如「方案 B · 保留年付切换」）。 */
  label: string;
  /** 可选补充说明。 */
  detail?: string;
  /** 谁确认的（如「王敏 · 09:24」）。 */
  by?: string;
}

export interface DecisionCardProps {
  /** 决策问题标题。 */
  title: string;
  /** 问题背景或影响说明。 */
  description?: string;
  /** 顶部小徽标（如「方案分岔」「需要确认」）。 */
  badge?: string;
  /** 视觉色调：默认 `default`；`warn` 保留给需要人拍板的宿主或锁定审批层。 */
  tone?: DecisionTone;
  /** 预设选项列表。 */
  options: readonly DecisionOption[];
  /** 是否允许多选，默认 `false`（单选）。 */
  multiple?: boolean;
  /** 默认选中的选项 id 列表（非受控）。 */
  defaultSelectedIds?: readonly string[];
  /** 是否在选项下方附带一行自定义输入（让用户自己写一句）。 */
  allowCustom?: boolean;
  /** 自定义输入框占位文案。 */
  customPlaceholder?: string;
  /** 确认按钮文案，默认「确认选择」。 */
  confirmLabel?: string;
  /** 底部次级插槽（宿主放「稍后再说」「跳过」或详情入口）。 */
  secondaryAction?: ReactNode;
  /** 已落定态：传入后整卡收束成紧凑一行摘要，不再展示选项。 */
  resolved?: DecisionResolved;
  /** 已落定态右侧的宿主插槽（如「修改选择」）。 */
  resolvedAction?: ReactNode;
  /** 禁用整张卡片（提交中或无权限时）。 */
  disabled?: boolean;
  /** 点击确认提交时触发；不传则由宿主完全经 `secondaryAction` 接管。 */
  onSubmit?: (value: DecisionValue) => void;
  className?: string;
}

/**
 * DecisionCard：结构化分岔决策与确认卡。
 * 用于 Agent 遇到方案分岔、参数拍板或需要人确认动作时，替代长段文字提问。
 * 支持单选/多选、数字键 1–9 快捷切换、可选「自己写一句」自填框与落定后的一行收束态。
 */
export function DecisionCard({
  title,
  description,
  badge,
  tone = "default",
  options,
  multiple = false,
  defaultSelectedIds,
  allowCustom = false,
  customPlaceholder = "或者自己写一句要求…",
  confirmLabel = "确认选择",
  secondaryAction,
  resolved,
  resolvedAction,
  disabled = false,
  onSubmit,
  className,
}: DecisionCardProps) {
  const titleId = useId();
  const [selected, setSelected] = useState<string[]>(() =>
    defaultSelectedIds ? [...defaultSelectedIds] : [],
  );
  const [customText, setCustomText] = useState("");

  if (resolved) {
    return (
      <section
        className={`band-dcard${className ? ` ${className}` : ""}`}
        data-resolved=""
        aria-labelledby={titleId}
      >
        <div className="band-dcard-resolved">
          <span className="band-dcard-resolved-dot" aria-hidden="true" />
          <div className="band-dcard-resolved-main">
            <span id={titleId} className="band-dcard-resolved-title">
              {title}
            </span>
            <span className="band-dcard-resolved-val">{resolved.label}</span>
            {resolved.detail && <span className="band-dcard-resolved-by">{resolved.detail}</span>}
            {resolved.by && <span className="band-dcard-resolved-by">{resolved.by}</span>}
          </div>
          {resolvedAction}
        </div>
      </section>
    );
  }

  const toggle = (id: string) => {
    if (disabled) return;
    setSelected((prev) => {
      if (multiple) {
        return prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      }
      return prev.includes(id) ? [] : [id];
    });
  };

  const trimmedCustom = customText.trim();
  const canSubmit = !disabled && (selected.length > 0 || trimmedCustom.length > 0);

  const submit = () => {
    if (!canSubmit) return;
    onSubmit?.({ selectedIds: selected, customText: trimmedCustom });
  };

  const handleCardKeyDown = withImeGuard((e: KeyboardEvent<HTMLElement>) => {
    // 焦点在自填输入框内时不抢数字键
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key)) {
      const idx = Number(e.key) - 1;
      const opt = options[idx];
      if (opt && !opt.disabled) {
        e.preventDefault();
        toggle(opt.id);
      }
    }
  });

  const handleInputKeyDown = withImeGuard((e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey || !e.shiftKey)) {
      if (canSubmit) {
        e.preventDefault();
        submit();
      }
    }
  });

  return (
    <section
      className={`band-dcard${className ? ` ${className}` : ""}`}
      data-tone={tone}
      aria-labelledby={titleId}
      onKeyDown={handleCardKeyDown}
    >
      <header className="band-dcard-head">
        <div className="band-dcard-head-top">
          <h3 id={titleId} className="band-dcard-title">
            {title}
          </h3>
          {badge && <span className="band-dcard-badge">{badge}</span>}
        </div>
        {description && <p className="band-dcard-desc">{description}</p>}
      </header>

      <div
        className="band-dcard-options"
        role={multiple ? "group" : "radiogroup"}
        aria-labelledby={titleId}
      >
        {options.map((opt, idx) => {
          const checked = selected.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              role={multiple ? "checkbox" : "radio"}
              aria-checked={checked}
              disabled={disabled || opt.disabled}
              className="band-dcard-opt"
              onClick={() => toggle(opt.id)}
            >
              <span className="band-dcard-key" aria-hidden="true">
                {idx + 1}
              </span>
              <span className="band-dcard-opt-body">
                <span className="band-dcard-opt-label">
                  <span>{opt.label}</span>
                  {opt.recommended && <span className="band-dcard-rec">推荐</span>}
                </span>
                {opt.description && <span className="band-dcard-opt-desc">{opt.description}</span>}
              </span>
              {opt.meta && <span className="band-dcard-opt-meta">{opt.meta}</span>}
            </button>
          );
        })}
      </div>

      {allowCustom && (
        <div className="band-dcard-custom">
          <input
            type="text"
            className="band-dcard-input"
            value={customText}
            disabled={disabled}
            placeholder={customPlaceholder}
            aria-label={customPlaceholder}
            onChange={(e) => setCustomText(e.target.value)}
            onKeyDown={handleInputKeyDown}
          />
        </div>
      )}

      <footer className="band-dcard-foot">
        <span className="band-dcard-hint">
          {multiple ? "可多选 · 按 1–9 切换" : "按 1–9 快速选择"}
        </span>
        <div className="band-dcard-foot-actions">
          {secondaryAction}
          {onSubmit && (
            <button
              type="button"
              className="band-dcard-submit"
              disabled={!canSubmit}
              onClick={submit}
            >
              {confirmLabel}
            </button>
          )}
        </div>
      </footer>
    </section>
  );
}
