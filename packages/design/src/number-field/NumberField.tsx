/**
 * NumberField：数值步进输入框。
 * 行为（spinbutton 语义、步进、长按连发、方向键与 PageUp/Down、失焦钳位与格式化）由 `@ui-sdk/react/number-input` 提供；
 * 样式与对外 props 遵循 Band Design。
 */
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react/number-input";
import { Minus, Plus } from "lucide-react";
import { Icon } from "../icon";
import "./number-field.css";

export interface NumberFieldProps {
  /** 当前数值。 */
  value: number;
  /** 数值变化回调（步进、方向键或失焦提交时触发）。 */
  onChange: (value: number) => void;
  /** 最小值。 */
  min?: number;
  /** 最大值。 */
  max?: number;
  /** 步进幅度，默认 1。 */
  step?: number;
  /** 可选后缀单位（如 `秒`、`次`、`%`）。 */
  unit?: string;
  /** 读屏名称（如「最大重试次数」）。 */
  ariaLabel: string;
  /** 禁用输入与步进按钮。 */
  disabled?: boolean;
  className?: string;
}

/**
 * 数值步进框：基于 `@ui-sdk/react/number-input`，用于并发数、超时秒数、重试次数等精确数字输入。
 */
export function NumberField({
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  ariaLabel,
  disabled = false,
  className,
}: NumberFieldProps) {
  return (
    <NumberInput
      value={value}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      onValueChange={(next) => {
        if (next !== null && next !== value) onChange(next);
      }}
      onValueCommit={(next) => {
        if (next !== null && next !== value) onChange(next);
      }}
    >
      <NumberInputGroup
        className={className ? `band-nfield ${className}` : "band-nfield"}
      >
        <NumberInputDecrement
          className="band-nfield-step"
          aria-label={`减少${ariaLabel}`}
        >
          <Icon icon={Minus} size={16} />
        </NumberInputDecrement>
        <NumberInputControl
          className="band-nfield-input"
          aria-label={ariaLabel}
        />
        {unit && <span className="band-nfield-unit">{unit}</span>}
        <NumberInputIncrement
          className="band-nfield-step"
          aria-label={`增加${ariaLabel}`}
        >
          <Icon icon={Plus} size={16} />
        </NumberInputIncrement>
      </NumberInputGroup>
    </NumberInput>
  );
}
