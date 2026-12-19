/**
 * Tooltip：给一个控件起名或补一句提示。行为（悬停与键盘焦点出现、Esc 关且焦点留在触发器、翻面、触屏不靠悬停、
 * 接着上一条打开）用 `@ui-sdk/react/tooltip`；对外的 props 是 Band 自己的，ui-sdk 的类型不出现在这里的导出里。
 */
import {
  Tooltip as UiTooltip,
  TooltipContent as UiTooltipContent,
  TooltipTrigger as UiTooltipTrigger,
} from "@ui-sdk/react/tooltip";
import { type ReactElement, useState } from "react";
import "./overlays.css";

export interface TooltipProps {
  /** 纯文字，几个字。不能放链接、按钮（提示不可聚焦）；要可交互的内容用 Popover。 */
  label: string;
  /** 触发器：一个可聚焦元素（通常是 button / .iconbtn）。 */
  children: ReactElement;
  /**
   * 缺省 top，放不下翻面。
   * @default "top"
   */
  side?: "top" | "bottom" | "left" | "right";
  /** 快捷键提示，如 "⌘K"，画在文字右边。只是文字：不绑定按键（按键绑定在各自的处理函数里）。 */
  shortcut?: string;
  /** 受控：提示开没开。不传由提示自己管。 */
  open?: boolean;
  /** 提示要开或关时调（悬停、键盘焦点、Esc、点击触发器）。 */
  onOpenChange?: (open: boolean) => void;
  /**
   * 暂停显示提示（例如按钮对应的浮层已打开，避免叠层）。触发器照常工作、不拆包裹，焦点、ref 与读屏名/描述不变。
   * @default false
   */
  disabled?: boolean;
}

/**
 * 同一个按钮既要提示又要弹菜单时，写成 `<Menu trigger={<Tooltip label="更多"><button /></Tooltip>} …/>`：
 * Menu 把触发器要的 props 与 ref 递给 Tooltip，Tooltip 与里面那个按钮自己的 props 合并：同名的 onXxx 都跑、
 * ref 都拿到（公开的 props 只有 `TooltipProps`）。
 */
export function Tooltip(props: TooltipProps) {
  const {
    label,
    children,
    side = "top",
    shortcut,
    open: openProp,
    onOpenChange,
    disabled = false,
    ...forwarded
  } = props;
  const [inner, setInner] = useState(false);
  // 从打开态切到禁用时立即清掉内部态，免得解除禁用后自己弹回
  if (disabled && inner) {
    setInner(false);
  }
  const open = disabled ? false : (openProp ?? inner);
  // 快捷键是给人看的字面量，不透传 ui-sdk 的 `shortcut`（它是 "mod+k" 语法，还会写 aria-keyshortcuts）
  return (
    <UiTooltip
      open={open}
      disabled={disabled}
      onOpenChange={(next, details) => {
        if (disabled && next) {
          details.cancel();
          return;
        }
        if (openProp !== undefined && !onOpenChange) {
          details.cancel();
          return;
        }
        if (openProp === undefined) {
          setInner(next);
        }
        onOpenChange?.(next);
      }}
    >
      {/* 转发来的 props 交给 ui-sdk 的触发器，由它和子元素自己的合并（onXxx 都跑、ref 都拿到）；
          自己 cloneElement 是覆盖不是合并，放进 Menu 的 trigger 时会吞掉按钮自己的 onClick 与 ref（#1932 r1） */}
      <UiTooltipTrigger render={children as ReactElement<Record<string, unknown>>} {...forwarded} />
      <UiTooltipContent side={side} className="band-plugin-react-tooltip">
        <span>{label}</span>
        {shortcut ? <kbd className="band-plugin-react-tooltip-keys">{shortcut}</kbd> : null}
      </UiTooltipContent>
    </UiTooltip>
  );
}
