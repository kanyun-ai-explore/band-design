/**
 * Slider：连续区间滑块调节器。
 * 行为（指针拖动、方向键、PageUp / PageDown、Home / End、触屏读屏 range 语义）由 `@ui-sdk/react/slider` 提供；
 * 样式与对外 props 遵循 Band Design。
 */
import {
  Slider as UiSlider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import { useId } from "react";
import "./slider.css";

export interface SliderProps {
  /** 当前数值。 */
  value: number;
  /** 数值变化回调。 */
  onChange: (value: number) => void;
  /** 最小值，默认 0。 */
  min?: number;
  /** 最大值，默认 100。 */
  max?: number;
  /** 步进值，默认 1。 */
  step?: number;
  /** 顶部左侧字段名称。 */
  label?: string;
  /** 无可见 `label` 时提供的读屏名称。 */
  ariaLabel?: string;
  /** 格式化右侧当前值读数（如 `v => v.toFixed(1)` 或 `v => `${v}%``）。 */
  formatValue?: (value: number) => string;
  /** 是否在底部显示最小值与最大值刻度，默认 false。 */
  showBounds?: boolean;
  /** 禁用滑块。 */
  disabled?: boolean;
  className?: string;
}

/**
 * 滑块调节器：基于 `@ui-sdk/react/slider`，用于温度、采样系数、缩放比例、权重等连续区间参数设置。
 */
export function Slider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  ariaLabel,
  formatValue = (v) => String(v),
  showBounds = false,
  disabled = false,
  className,
}: SliderProps) {
  const labelId = useId();
  const accessibleName = label ?? ariaLabel ?? "滑块";

  return (
    <UiSlider
      value={value}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      format={formatValue}
      onValueChange={(next) => {
        if (typeof next === "number") onChange(next);
      }}
      className={className ? `band-slider ${className}` : "band-slider"}
    >
      <div className="band-slider-head">
        {label ? (
          <span id={labelId} className="band-slider-label">
            {label}
          </span>
        ) : (
          <span />
        )}
        <span className="band-slider-val">{formatValue(value)}</span>
      </div>
      <SliderControl className="band-slider-control">
        <SliderTrack className="band-slider-track">
          <SliderIndicator className="band-slider-indicator" />
          <SliderThumb
            className="band-slider-thumb"
            aria-label={label ? undefined : accessibleName}
            aria-labelledby={label ? labelId : undefined}
          />
        </SliderTrack>
      </SliderControl>
      {showBounds && (
        <div className="band-slider-ticks" aria-hidden="true">
          <span>{formatValue(min)}</span>
          <span>{formatValue(max)}</span>
        </div>
      )}
    </UiSlider>
  );
}
