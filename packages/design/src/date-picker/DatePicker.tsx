/**
 * Calendar 与 DatePicker：月历选择与日期输入框。
 * 键盘日期导航、月份切换、本地化日期解析与顶层弹层定位由 `@ui-sdk/react/calendar` 与 `@ui-sdk/react/date-picker` 提供；
 * 样式与对外 props 遵循 Band Design。
 */
import {
  Calendar as UiCalendar,
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
} from "@ui-sdk/react/calendar";
import {
  CalendarDay as PickerCalendarDay,
  CalendarGrid as PickerCalendarGrid,
  CalendarHeading as PickerCalendarHeading,
  CalendarNext as PickerCalendarNext,
  CalendarPrevious as PickerCalendarPrevious,
  CalendarWeekday as PickerCalendarWeekday,
  CalendarWeekdays as PickerCalendarWeekdays,
  CalendarWeeks as PickerCalendarWeeks,
  DatePicker as UiDatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
} from "@ui-sdk/react/date-picker";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { Icon } from "../icon";
import "./date-picker.css";

export interface CalendarProps {
  /** 当前选中的 ISO 日期（如 `2026-10-16`），`null` 表示未选。 */
  value?: string | null;
  /** 非受控初始选中日期。 */
  defaultValue?: string | null;
  /** 日期变化回调。 */
  onChange?: (isoDate: string | null) => void;
  /** 最早可选 ISO 日期。 */
  min?: string;
  /** 最晚可选 ISO 日期。 */
  max?: string;
  /** 语言区域，默认 `zh-CN`。 */
  locale?: string;
  /** 禁用整个日历。 */
  disabled?: boolean;
  className?: string;
}

/**
 * 月历组件：基于 `@ui-sdk/react/calendar`，支持方向键游走与跨月翻页。
 */
export function Calendar({
  value,
  defaultValue,
  onChange,
  min,
  max,
  locale = "zh-CN",
  disabled = false,
  className,
}: CalendarProps) {
  return (
    <UiCalendar
      mode="single"
      locale={locale}
      min={min}
      max={max}
      disabled={disabled}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      onValueChange={(next) => {
        if (typeof next === "string" || next === null) onChange?.(next);
      }}
      className={className ? `band-cal ${className}` : "band-cal"}
    >
      <div className="band-cal-head">
        <CalendarPrevious className="btn sm ghost" aria-label="上个月">
          <Icon icon={ChevronLeft} size={16} />
        </CalendarPrevious>
        <CalendarHeading className="band-cal-heading" />
        <CalendarNext className="btn sm ghost" aria-label="下个月">
          <Icon icon={ChevronRight} size={16} />
        </CalendarNext>
      </div>
      <CalendarGrid className="band-cal-grid">
        <CalendarWeekdays>
          {(index) => <CalendarWeekday index={index} className="band-cal-wday" />}
        </CalendarWeekdays>
        <CalendarWeeks>
          {(cell) => <CalendarDay value={cell.date} className="band-cal-day" />}
        </CalendarWeeks>
      </CalendarGrid>
    </UiCalendar>
  );
}

export interface DatePickerProps {
  /** 当前选中的 ISO 日期（如 `2026-10-16`）。 */
  value?: string | null;
  /** 非受控初始日期。 */
  defaultValue?: string | null;
  /** 日期提交或选中回调。 */
  onChange?: (isoDate: string | null) => void;
  /** 读屏字段名，默认「选择日期」。 */
  ariaLabel?: string;
  /** 输入框占位文案，默认 `YYYY-MM-DD`。 */
  placeholder?: string;
  /** 最早可选日期。 */
  min?: string;
  /** 最晚可选日期。 */
  max?: string;
  /** 语言区域，默认 `zh-CN`。 */
  locale?: string;
  /** 禁用输入框与日历触发键。 */
  disabled?: boolean;
  className?: string;
}

/**
 * 日期选择器：基于 `@ui-sdk/react/date-picker`，支持直接键入日期或点击日历图标从顶层浮层选取。
 */
export function DatePicker({
  value,
  defaultValue,
  onChange,
  ariaLabel = "选择日期",
  placeholder = "YYYY-MM-DD",
  min,
  max,
  locale = "zh-CN",
  disabled = false,
  className,
}: DatePickerProps) {
  return (
    <UiDatePicker
      locale={locale}
      min={min}
      max={max}
      disabled={disabled}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      onValueChange={(next) => {
        if (typeof next === "string" || next === null) onChange?.(next);
      }}
      className={className ? `band-dp ${className}` : "band-dp"}
    >
      <div className="band-dp-row">
        <DatePickerInput
          className="band-dp-input"
          aria-label={ariaLabel}
          placeholder={placeholder}
        />
        <DatePickerTrigger className="btn sm ghost" aria-label={`打开${ariaLabel}日历`}>
          <Icon icon={CalendarIcon} size={16} />
        </DatePickerTrigger>
      </div>
      <DatePickerContent
        className="band-dp-pop"
        side="bottom"
        align="start"
        sideOffset={6}
        collisionPadding={12}
      >
        <div className="band-cal">
          <div className="band-cal-head">
            <PickerCalendarPrevious className="btn sm ghost" aria-label="上个月">
              <Icon icon={ChevronLeft} size={16} />
            </PickerCalendarPrevious>
            <PickerCalendarHeading className="band-cal-heading" />
            <PickerCalendarNext className="btn sm ghost" aria-label="下个月">
              <Icon icon={ChevronRight} size={16} />
            </PickerCalendarNext>
          </div>
          <PickerCalendarGrid className="band-cal-grid">
            <PickerCalendarWeekdays>
              {(index) => <PickerCalendarWeekday index={index} className="band-cal-wday" />}
            </PickerCalendarWeekdays>
            <PickerCalendarWeeks>
              {(cell) => <PickerCalendarDay value={cell.date} className="band-cal-day" />}
            </PickerCalendarWeeks>
          </PickerCalendarGrid>
        </div>
      </DatePickerContent>
    </UiDatePicker>
  );
}
