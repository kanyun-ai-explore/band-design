/**
 * Questionnaire：Agent 执行前的结构化澄清提问卡。
 * 单选题使用 `@ui-sdk/react/radio`（单 Tab 停点与方向键选择），多选与文本输入复用 Band `.checkbox` / `.field`；
 * 样式遵循 Band Design：单层 `--sunk` 面、零内嵌套框、零分隔线。
 */
import { Radio, RadioGroup } from "@ui-sdk/react/radio";
import { type FormEvent, useState } from "react";
import "./questionnaire.css";

export interface QuestionnaireOption {
  value: string;
  label: string;
  note?: string;
}

export interface QuestionnaireItem {
  id: string;
  /** 提问正文。 */
  prompt: string;
  /** 题型：`single` 单选（默认）、`multiple` 多选、`text` 简答。 */
  kind?: "single" | "multiple" | "text";
  /** 单选或多选的候选项。 */
  options?: readonly QuestionnaireOption[];
  /** `text` 题型的占位文案。 */
  placeholder?: string;
  /** 是否必答，默认 false。 */
  required?: boolean;
}

export type QuestionnaireAnswers = Record<string, string | string[]>;

export interface QuestionnaireProps {
  /** 卡片标题（如「动手前确认两件事」）。 */
  title?: string;
  /** 补充背景说明。 */
  description?: string;
  /** 问题列表。 */
  questions: readonly QuestionnaireItem[];
  /** 初始预填答案。 */
  defaultAnswers?: QuestionnaireAnswers;
  /** 提交回答回调。 */
  onSubmit: (answers: QuestionnaireAnswers) => void;
  /** 可选跳过回调；传入时显示「跳过」按钮。 */
  onSkip?: () => void;
  /** 提交按钮文案，默认「提交回答」。 */
  submitLabel?: string;
  /** 禁用整张问卷（如提交中或已作答归档）。 */
  disabled?: boolean;
  className?: string;
}

/**
 * 澄清问卷卡：Agent 需要向用户收集 1–3 个结构化决策时嵌在对话或面板内使用。
 */
export function Questionnaire({
  title = "请确认以下问题",
  description,
  questions,
  defaultAnswers = {},
  onSubmit,
  onSkip,
  submitLabel = "提交回答",
  disabled = false,
  className,
}: QuestionnaireProps) {
  const [answers, setAnswers] = useState<QuestionnaireAnswers>(() => ({ ...defaultAnswers }));

  const canSubmit = questions.every((q) => {
    if (!q.required) return true;
    const val = answers[q.id];
    if (Array.isArray(val)) return val.length > 0;
    return typeof val === "string" && val.trim().length > 0;
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (disabled || !canSubmit) return;
    onSubmit(answers);
  };

  return (
    <form
      className={className ? `band-quest ${className}` : "band-quest"}
      onSubmit={handleSubmit}
      aria-label={title}
    >
      <div className="band-quest-head">
        <h3 className="band-quest-title">{title}</h3>
        {description && <p className="band-quest-desc">{description}</p>}
      </div>

      <div className="band-quest-list">
        {questions.map((q, index) => {
          const kind = q.kind ?? "single";
          const current = answers[q.id];

          return (
            <fieldset key={q.id} className="band-quest-q" disabled={disabled}>
              <legend className="band-quest-prompt">
                <span className="band-quest-idx">{index + 1}.</span>
                <span>{q.prompt}</span>
              </legend>

              {kind === "single" && q.options && (
                <RadioGroup
                  className="band-quest-opts"
                  aria-label={q.prompt}
                  disabled={disabled}
                  value={typeof current === "string" ? current : null}
                  onValueChange={(next) => {
                    if (next !== null) setAnswers((prev) => ({ ...prev, [q.id]: next }));
                  }}
                >
                  {q.options.map((opt) => (
                    <label key={opt.value} className="band-quest-opt">
                      <Radio
                        value={opt.value}
                        className="band-quest-radio"
                        aria-label={opt.label}
                      />
                      <span className="band-quest-opt-text">
                        <span className="band-quest-opt-label">{opt.label}</span>
                        {opt.note && <span className="band-quest-opt-note">{opt.note}</span>}
                      </span>
                    </label>
                  ))}
                </RadioGroup>
              )}

              {kind === "multiple" && q.options && (
                <div className="band-quest-opts">
                  {q.options.map((opt) => {
                    const list = Array.isArray(current) ? current : [];
                    const checked = list.includes(opt.value);
                    return (
                      <label key={opt.value} className="band-quest-opt">
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...list, opt.value]
                              : list.filter((x) => x !== opt.value);
                            setAnswers((prev) => ({ ...prev, [q.id]: next }));
                          }}
                        />
                        <span className="band-quest-opt-text">
                          <span className="band-quest-opt-label">{opt.label}</span>
                          {opt.note && <span className="band-quest-opt-note">{opt.note}</span>}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              {kind === "text" && (
                <input
                  type="text"
                  className="field"
                  aria-label={q.prompt}
                  placeholder={q.placeholder ?? "输入补充说明…"}
                  value={typeof current === "string" ? current : ""}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                />
              )}
            </fieldset>
          );
        })}
      </div>

      <div className="band-quest-foot">
        {onSkip && (
          <button type="button" className="btn sm ghost" disabled={disabled} onClick={onSkip}>
            跳过
          </button>
        )}
        <button type="submit" className="btn sm primary" disabled={disabled || !canSubmit}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
