/**
 * SegmentedControl：一组里恰好选一个的切换（范围、视图）。选中底是一块纸，换选项时滑过去（`--eighth` + `--ease-spring`）。
 * 行为（单选语义、方向键移动并选中、Home / End、读屏读「第几个，共几个」、禁用跳过）用 `@ui-sdk/react/segmented-control`，
 * 滑块的位置也由它量好写进 `--segmented-control-indicator-*`；样式与手感遵循 Band Design。
 * 对外的 props 是 Band 自己的，ui-sdk 的类型不出现在导出里。
 */
import {
  SegmentedControlIndicator,
  SegmentedControlItem,
  SegmentedControl as UiSegmentedControl,
} from "@ui-sdk/react/segmented-control";
import { type ReactNode, useEffect, useRef, useState } from "react";
import "./segmented.css";

export interface SegmentedOption<T extends string> {
  value: T;
  /** 选项上的字。只放图标时也要给字：图标模式下它就是读屏名与提示。 */
  label: string;
  /** 图标（16px，经 `Icon` 包好的 lucide）。 */
  icon?: ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string> {
  /** 这一组叫什么（读屏念），如「范围」「视图」。 */
  label: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
  /**
   * `text` 只写字；`icon` 只画图标（网格 / 列表这种），字退成读屏名。
   * @default "text"
   */
  display?: "text" | "icon";
  /**
   * 档位，同一行的控件同档。
   * @default "md"
   */
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}

export function SegmentedControl<T extends string>(props: SegmentedControlProps<T>) {
  const {
    label,
    value,
    options,
    onChange,
    display = "text",
    size = "md",
    disabled,
    className,
  } = props;
  // 滑块宽度是 0（还没量、被藏起来、值不在选项里）时不开过渡；量出宽度的那一帧先按新位置画，下一帧再开。
  // 这样第一次出现、藏起来再显示，滑块都是原地出现，不从 0 宽长出来。看 ui-sdk 写的样式变量，不轮询。
  const thumb = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const el = thumb.current;
    if (!el || typeof MutationObserver === "undefined") return;
    let frame = 0;
    const sync = () => {
      cancelAnimationFrame(frame);
      const w = Number.parseFloat(el.style.getPropertyValue("--segmented-control-indicator-width"));
      if (w > 0) frame = requestAnimationFrame(() => setReady(true));
      else setReady(false);
    };
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(el, { attributes: true, attributeFilter: ["style"] });
    return () => {
      mo.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <UiSegmentedControl
      aria-label={label}
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        // ui-sdk 允许 null（什么都不选）；这里总有一个选中，不接 null
        if (next !== null) onChange(next as T);
      }}
      className={[
        "band-seg",
        display === "icon" ? "is-icon" : "",
        size === "sm" ? "is-sm" : "",
        ready ? "is-ready" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <SegmentedControlIndicator ref={thumb} className="band-seg-thumb" />
      {options.map((o) => (
        <SegmentedControlItem
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          className="band-seg-item"
          aria-label={display === "icon" && o.icon ? o.label : undefined}
          title={display === "icon" && o.icon ? o.label : undefined}
        >
          {o.icon ? <span className="band-seg-icon">{o.icon}</span> : null}
          {/* 图标模式下某项没给图标：退回写字，不画空按钮 */}
          {display === "icon" && o.icon ? null : <span>{o.label}</span>}
        </SegmentedControlItem>
      ))}
    </UiSegmentedControl>
  );
}
