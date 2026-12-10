/**
 * Toolbar / ToolbarButton / ToolbarGroup / ToolbarSeparator：通用可访问工具栏。
 * 单 Tab 停点、方向键在按钮与开关之间漫游、Home / End 跳转由 `@ui-sdk/react/toolbar` 提供；
 * 外观与按钮直接复用 Band Design `.btn sm ghost` / `.btn sm`。
 */
import {
  Toolbar as UiToolbar,
  ToolbarButton as UiToolbarButton,
  ToolbarGroup as UiToolbarGroup,
  ToolbarSeparator as UiToolbarSeparator,
} from "@ui-sdk/react/toolbar";
import type { ReactNode } from "react";
import "./toolbar.css";

export interface ToolbarProps {
  /** 读屏工具栏名称（如「格式工具栏」「画布控制」）。 */
  ariaLabel: string;
  /** 排布方向：`horizontal`（默认）或 `vertical`。 */
  orientation?: "horizontal" | "vertical";
  /** 承载面：`plain` 透明嵌入（默认）、`sunk` 浅灰托底、`float` 单层浮影。 */
  surface?: "plain" | "sunk" | "float";
  children: ReactNode;
  className?: string;
}

export interface ToolbarButtonProps {
  /** 按钮外观变体：`ghost` 透明（默认）、`subtle` 浅底、`primary` 主动作。 */
  variant?: "ghost" | "subtle" | "primary";
  disabled?: boolean;
  ariaLabel?: string;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
}

export interface ToolbarGroupProps {
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
}

export interface ToolbarSeparatorProps {
  className?: string;
}

/** 通用工具栏（基于 `@ui-sdk/react/toolbar`）。 */
export function Toolbar({
  ariaLabel,
  orientation = "horizontal",
  surface = "plain",
  children,
  className,
}: ToolbarProps) {
  return (
    <UiToolbar
      aria-label={ariaLabel}
      orientation={orientation}
      data-surface={surface}
      className={className ? `band-tbar ${className}` : "band-tbar"}
    >
      {children}
    </UiToolbar>
  );
}

/** 工具栏动作按钮，自动参与方向键漫游。 */
export function ToolbarButton({
  variant = "ghost",
  disabled = false,
  ariaLabel,
  onClick,
  children,
  className,
}: ToolbarButtonProps) {
  const base = variant === "primary" ? "btn sm primary" : variant === "subtle" ? "btn sm" : "btn sm ghost";
  return (
    <UiToolbarButton
      className={className ? `${base} ${className}` : base}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      {children}
    </UiToolbarButton>
  );
}

/** 工具栏内相关按钮分组。 */
export function ToolbarGroup({ ariaLabel, children, className }: ToolbarGroupProps) {
  return (
    <UiToolbarGroup
      aria-label={ariaLabel}
      className={className ? `band-tbar-group ${className}` : "band-tbar-group"}
    >
      {children}
    </UiToolbarGroup>
  );
}

/** 工具栏分组间的一道极淡细线。 */
export function ToolbarSeparator({ className }: ToolbarSeparatorProps) {
  return (
    <UiToolbarSeparator
      className={className ? `band-tbar-sep ${className}` : "band-tbar-sep"}
    />
  );
}
