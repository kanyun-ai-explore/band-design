/**
 * Listbox：常显单选或多选列表。
 * 键盘方向键、Home / End、字头检索与多选切换语义由 `@ui-sdk/react/listbox` 提供；
 * 样式遵循 Band Design：无外框、无行间分隔线。
 */
import {
  Listbox as UiListbox,
  ListboxItem as UiListboxItem,
  ListboxItemIndicator,
} from "@ui-sdk/react/listbox";
import { Check } from "lucide-react";
import { Icon } from "../icon";
import "./listbox.css";

export interface ListboxOption {
  value: string;
  label: string;
  meta?: string;
  disabled?: boolean;
}

export interface ListboxProps {
  /** 选项列表。 */
  options: readonly ListboxOption[];
  /** 已选值数组（单选时取长度为 0 或 1 的数组）。 */
  value?: readonly string[];
  /** 非受控初始选中值。 */
  defaultValue?: readonly string[];
  /** 是否允许同时选中多项，默认 false。 */
  multiple?: boolean;
  /** 选中变化回调。 */
  onChange?: (next: string[]) => void;
  /** 读屏列表名。 */
  ariaLabel: string;
  /** 禁用整个列表。 */
  disabled?: boolean;
  className?: string;
}

/** 常显选项列表（基于 `@ui-sdk/react/listbox`）。 */
export function Listbox({
  options,
  value,
  defaultValue,
  multiple = false,
  onChange,
  ariaLabel,
  disabled = false,
  className,
}: ListboxProps) {
  const renderItems = () =>
    options.map((opt) => (
      <UiListboxItem
        key={opt.value}
        value={opt.value}
        disabled={opt.disabled}
        className="band-lbox-item"
      >
        <span className="band-lbox-label">{opt.label}</span>
        {opt.meta ? <span className="band-lbox-meta">{opt.meta}</span> : <span />}
        <span className="band-lbox-check">
          <ListboxItemIndicator>
            <Icon icon={Check} size={16} />
          </ListboxItemIndicator>
        </span>
      </UiListboxItem>
    ));

  if (multiple) {
    return (
      <UiListbox
        multiple
        activation="manual"
        aria-label={ariaLabel}
        disabled={disabled}
        value={value ? [...value] : undefined}
        defaultValue={value === undefined ? (defaultValue ? [...defaultValue] : []) : undefined}
        onValueChange={(next) => onChange?.(next)}
        className={className ? `band-lbox ${className}` : "band-lbox"}
      >
        {renderItems()}
      </UiListbox>
    );
  }

  return (
    <UiListbox
      activation="manual"
      aria-label={ariaLabel}
      disabled={disabled}
      value={value !== undefined ? (value[0] ?? null) : undefined}
      defaultValue={value === undefined ? (defaultValue?.[0] ?? null) : undefined}
      onValueChange={(next) => onChange?.(next ? [next] : [])}
      className={className ? `band-lbox ${className}` : "band-lbox"}
    >
      {renderItems()}
    </UiListbox>
  );
}
