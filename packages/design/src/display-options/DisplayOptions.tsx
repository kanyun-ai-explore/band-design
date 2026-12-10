/**
 * DisplayOptions：列表与看板显示选项浮层面板。
 * 浮层定位与关闭由 `@ui-sdk/react/popover` 提供，视图切换复用 `SegmentedControl`（`@ui-sdk/react/segmented-control`），
 * 字段开关由 `@ui-sdk/react/switch` 提供；对外 props 保持 Band 自己的干净契约。
 */
import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/react/popover";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { SlidersHorizontal } from "lucide-react";
import { useId } from "react";
import { Icon } from "../icon";
import { SegmentedControl } from "../segmented/SegmentedControl";
import "./display-options.css";

export interface DisplayOptionChoice {
  value: string;
  label: string;
}

export interface DisplayFieldOption {
  key: string;
  label: string;
  visible: boolean;
}

export interface DisplayOptionsProps {
  /** 视图模式列表（如 列表 / 卡片 / 表格）。 */
  views?: readonly DisplayOptionChoice[];
  /** 当前视图模式。 */
  view?: string;
  onViewChange?: (view: string) => void;
  /** 排序方式列表。 */
  sortOptions?: readonly DisplayOptionChoice[];
  /** 当前排序键。 */
  sortBy?: string;
  onSortChange?: (sortBy: string) => void;
  /** 可切换显示/隐藏的列或属性列表。 */
  fields?: readonly DisplayFieldOption[];
  onToggleField?: (key: string, visible: boolean) => void;
  /** 可选重置回调，传入时底部显示「恢复默认」。 */
  onReset?: () => void;
  /** 触发按钮文案，默认「显示选项」。 */
  label?: string;
  /** 浮层水平对齐，默认 `end`。 */
  align?: "start" | "end";
  className?: string;
}

/**
 * 列表显示选项浮层：基于 `@ui-sdk/react/popover`、`SegmentedControl` 与 `@ui-sdk/react/switch`。
 */
export function DisplayOptions({
  views,
  view,
  onViewChange,
  sortOptions,
  sortBy,
  onSortChange,
  fields,
  onToggleField,
  onReset,
  label = "显示选项",
  align = "end",
  className,
}: DisplayOptionsProps) {
  const sortId = useId();

  return (
    <div className={className ? `band-dopt ${className}` : "band-dopt"}>
      <Popover modal={false}>
        <PopoverTrigger className="btn sm">
          <Icon icon={SlidersHorizontal} size={16} />
          {label}
        </PopoverTrigger>

        <PopoverContent
          className="band-dopt-pop"
          side="bottom"
          align={align}
          sideOffset={6}
          collisionPadding={12}
          aria-label={label}
        >
          {views && views.length > 0 && view !== undefined && onViewChange && (
            <div className="band-dopt-sec">
              <div className="band-dopt-label">视图</div>
              <SegmentedControl
                label="视图模式"
                size="sm"
                value={view}
                options={views}
                onChange={onViewChange}
              />
            </div>
          )}

          {sortOptions && sortOptions.length > 0 && onSortChange && (
            <div className="band-dopt-sec">
              <label htmlFor={sortId} className="band-dopt-label">
                排序方式
              </label>
              <select
                id={sortId}
                className="select"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
              >
                {sortOptions.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {fields && fields.length > 0 && onToggleField && (
            <div className="band-dopt-sec">
              <div className="band-dopt-label">显示字段</div>
              <div className="band-dopt-fields">
                {fields.map((f) => (
                  <label key={f.key} className="band-dopt-row">
                    <span className="band-dopt-fname">{f.label}</span>
                    <Switch
                      className="band-dopt-sw"
                      checked={f.visible}
                      aria-label={f.label}
                      onCheckedChange={(checked) => onToggleField(f.key, checked)}
                    >
                      <SwitchThumb className="band-dopt-sw-thumb" />
                    </Switch>
                  </label>
                ))}
              </div>
            </div>
          )}

          {onReset && (
            <div className="band-dopt-foot">
              <button type="button" className="btn sm ghost" onClick={onReset}>
                恢复默认
              </button>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
