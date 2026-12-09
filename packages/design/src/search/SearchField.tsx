/**
 * SearchField：页面工具栏、面板里的搜索框。高、圆角、字号、底色跟 `.btn` / `.seg` 同档，
 * 放在同一行里上下沿对齐；静止时是控件底色（`--fill-2`），聚焦变白底加蓝圈，和输入框的焦点一样。
 *
 * 只是一个带图标的 `input type="search"`：快捷键（比如「/」聚焦）、Esc 清空这类页面级的键由调用方处理，
 * `shortcut` 只画提示（聚焦时藏起来）并写进输入框的 `aria-keyshortcuts`。图标走 `Icon`，尺寸随档。
 */
import { Search } from "lucide-react";
import type { ChangeEvent, InputHTMLAttributes, Ref } from "react";
import { Icon } from "../icon";
import "./search.css";

export interface SearchFieldProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "type" | "size" | "value" | "onChange" | "children"
  > {
  value: string;
  onChange: (value: string, e: ChangeEvent<HTMLInputElement>) => void;
  /** 读屏名；不给 `placeholder` 时也当占位字。 */
  label: string;
  /** 快捷键提示，比如 `/`；只画提示，不注册按键。 */
  shortcut?: string;
  /** @default "md" */
  size?: "sm" | "md";
  ref?: Ref<HTMLInputElement>;
  className?: string;
}

export function SearchField({
  value,
  onChange,
  label,
  shortcut,
  size = "md",
  placeholder,
  ref,
  className,
  ...rest
}: SearchFieldProps) {
  return (
    <label
      className={["band-search", size === "sm" ? "is-sm" : "", className ?? ""]
        .filter(Boolean)
        .join(" ")}
    >
      <Icon icon={Search} />
      <input
        {...rest}
        ref={ref}
        type="search"
        aria-label={label}
        aria-keyshortcuts={shortcut}
        placeholder={placeholder ?? label}
        value={value}
        onChange={(e) => onChange(e.target.value, e)}
      />
      {shortcut ? <kbd className="band-search-key">{shortcut}</kbd> : null}
    </label>
  );
}
