/**
 * DateInput / TimeInput / DateTimeInput：分段式日期与时间输入框。
 * 按区域顺序排列的年/月/日与时/分分段、键盘步进、闰年钳位与整串粘贴解析由
 * `@ui-sdk/react/date-input` 与 `@ui-sdk/react/time-input` 提供；样式遵循 Band Design。
 */
import { DateInput as UiDateInput } from "@ui-sdk/react/date-input";
import { TimeInput as UiTimeInput } from "@ui-sdk/react/time-input";
import "./date-time-input.css";

export interface DateInputProps {
  /** 受控 ISO 日期（如 `2026-10-16`），`null` 表示未填完整。 */
  value?: string | null;
  /** 非受控初始日期。 */
  defaultValue?: string | null;
  /** 日期变化回调。 */
  onChange?: (isoDate: string | null) => void;
  /** 语言区域，默认 `zh-CN`。 */
  locale?: string;
  /** 读屏字段名，默认「日期」。 */
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

/** 分段式日期输入框（基于 `@ui-sdk/react/date-input`）。 */
export function DateInput({
  value,
  defaultValue,
  onChange,
  locale = "zh-CN",
  ariaLabel = "日期",
  disabled = false,
  className,
}: DateInputProps) {
  return (
    <div
      className={className ? `band-dt ${className}` : "band-dt"}
      data-disabled={disabled ? "" : undefined}
    >
      <UiDateInput
        className="band-dt-group"
        locale={locale}
        aria-label={ariaLabel}
        disabled={disabled}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        onValueChange={(next) => onChange?.(next)}
      />
    </div>
  );
}

export interface TimeInputProps {
  /** 受控 24 小时制时间（如 `09:30`），`null` 表示未填完整。 */
  value?: string | null;
  /** 非受控初始时间。 */
  defaultValue?: string | null;
  /** 时间变化回调。 */
  onChange?: (isoTime: string | null) => void;
  /** 时间制式：`24`（默认）或 `12`。 */
  hourCycle?: 12 | 24;
  /** 语言区域，默认 `zh-CN`。 */
  locale?: string;
  /** 读屏字段名，默认「时间」。 */
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

/** 分段式时间输入框（基于 `@ui-sdk/react/time-input`）。 */
export function TimeInput({
  value,
  defaultValue,
  onChange,
  hourCycle = 24,
  locale = "zh-CN",
  ariaLabel = "时间",
  disabled = false,
  className,
}: TimeInputProps) {
  return (
    <div
      className={className ? `band-dt ${className}` : "band-dt"}
      data-disabled={disabled ? "" : undefined}
    >
      <UiTimeInput
        className="band-dt-group"
        locale={locale}
        hourCycle={hourCycle}
        aria-label={ariaLabel}
        disabled={disabled}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        onValueChange={(next) => onChange?.(next)}
      />
    </div>
  );
}

export interface DateTimeInputProps {
  /** 日期值（ISO `YYYY-MM-DD`）。 */
  date?: string | null;
  /** 非受控初始日期。 */
  defaultDate?: string | null;
  onDateChange?: (isoDate: string | null) => void;
  /** 时间值（24 小时制 `HH:MM`）。 */
  time?: string | null;
  /** 非受控初始时间。 */
  defaultTime?: string | null;
  onTimeChange?: (isoTime: string | null) => void;
  hourCycle?: 12 | 24;
  locale?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

/** 组合日期与时间分段输入框：同一外圈内并排录入日期与时刻，零内描边。 */
export function DateTimeInput({
  date,
  defaultDate,
  onDateChange,
  time,
  defaultTime,
  onTimeChange,
  hourCycle = 24,
  locale = "zh-CN",
  ariaLabel = "日期与时间",
  disabled = false,
  className,
}: DateTimeInputProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      data-disabled={disabled ? "" : undefined}
      className={className ? `band-dt ${className}` : "band-dt"}
    >
      <UiDateInput
        className="band-dt-group"
        locale={locale}
        aria-label={`${ariaLabel}日期`}
        disabled={disabled}
        value={date}
        defaultValue={date === undefined ? defaultDate : undefined}
        onValueChange={(next) => onDateChange?.(next)}
      />
      <span className="band-dt-sep" aria-hidden="true">
        ·
      </span>
      <UiTimeInput
        className="band-dt-group"
        locale={locale}
        hourCycle={hourCycle}
        aria-label={`${ariaLabel}时间`}
        disabled={disabled}
        value={time}
        defaultValue={time === undefined ? defaultTime : undefined}
        onValueChange={(next) => onTimeChange?.(next)}
      />
    </div>
  );
}
