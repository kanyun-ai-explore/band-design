/**
 * Toggle / ToggleGroup：按压开关按钮与分组。
 * 行为（`aria-pressed`、分组单/多选、方向键漫游、禁用态保持可聚焦）由 `@ui-sdk/react/toggle` 提供；
 * 样式与对外 props 遵循 Band Design。
 */
import {
  Toggle as UiToggle,
  ToggleGroup as UiToggleGroup,
  ToggleIcon as UiToggleIcon,
} from "@ui-sdk/react/toggle";
import type { ReactNode } from "react";
import "./toggle.css";

export interface ToggleProps {
  /** 受控按下状态。 */
  pressed?: boolean;
  /** 非受控初始按下状态，默认 false。 */
  defaultPressed?: boolean;
  /** 状态切换回调。 */
  onPressedChange?: (pressed: boolean) => void;
  /** 按钮尺寸，`sm` 用于工具栏，`md` 用于表单行。 */
  size?: "sm" | "md";
  /** 按下态配色：`accent` 浅蓝选中（默认），`neutral` 中性浅灰底。 */
  tone?: "accent" | "neutral";
  /** 可选前置图标（16px `Icon`）。 */
  icon?: ReactNode;
  /** 禁用按钮。 */
  disabled?: boolean;
  /** 仅图标时必填读屏名称。 */
  ariaLabel?: string;
  children?: ReactNode;
  className?: string;
}

/**
 * 按压开关按钮：基于 `@ui-sdk/react/toggle`，用于工具栏即时状态切换。
 */
export function Toggle({
  pressed,
  defaultPressed = false,
  onPressedChange,
  size = "sm",
  tone = "accent",
  icon,
  disabled = false,
  ariaLabel,
  children,
  className,
}: ToggleProps) {
  return (
    <UiToggle
      className={className ? `band-toggle ${className}` : "band-toggle"}
      pressed={pressed}
      defaultPressed={pressed === undefined ? defaultPressed : undefined}
      onPressedChange={(next) => onPressedChange?.(next)}
      aria-label={ariaLabel}
      data-size={size}
      data-tone={tone}
      disabled={disabled}
    >
      {icon ? <UiToggleIcon>{icon}</UiToggleIcon> : null}
      {children}
    </UiToggle>
  );
}

export interface ToggleGroupItem {
  value: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface ToggleGroupProps {
  /** 按钮选项列表。 */
  items: readonly ToggleGroupItem[];
  /** 当前已按下的值数组（多选时可含多项）。 */
  value?: readonly string[];
  /** 非受控初始选中值。 */
  defaultValue?: readonly string[];
  /** `multiple` 可同时按下多项（默认），`single` 最多按下一项（再点可取消）。 */
  mode?: "single" | "multiple";
  onChange?: (next: string[]) => void;
  size?: "sm" | "md";
  tone?: "accent" | "neutral";
  ariaLabel: string;
  className?: string;
}

/** 一组按压开关按钮：基于 `@ui-sdk/react/toggle` 的 `ToggleGroup`，自带方向键漫游。 */
export function ToggleGroup({
  items,
  value,
  defaultValue = [],
  mode = "multiple",
  onChange,
  size = "sm",
  tone = "accent",
  ariaLabel,
  className,
}: ToggleGroupProps) {
  return (
    <UiToggleGroup
      aria-label={ariaLabel}
      className={className ? `band-toggle-group ${className}` : "band-toggle-group"}
      multiple={mode === "multiple"}
      deselectable
      value={value ? [...value] : undefined}
      defaultValue={value === undefined ? [...defaultValue] : undefined}
      onValueChange={(next) => onChange?.(next)}
    >
      {items.map((item) => (
        <UiToggle
          key={item.value}
          value={item.value}
          className="band-toggle"
          data-size={size}
          data-tone={tone}
          disabled={item.disabled}
        >
          {item.icon ? <UiToggleIcon>{item.icon}</UiToggleIcon> : null}
          {item.label}
        </UiToggle>
      ))}
    </UiToggleGroup>
  );
}
