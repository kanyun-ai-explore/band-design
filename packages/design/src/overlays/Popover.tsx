/**
 * Popover：贴着某个元素弹出的一小块（非模态）：一张短列表、几个动作。行为（打开时焦点进第一个可聚焦元素、Esc 与点外关、
 * 焦点离开就关、放不下翻面、贴边留白）用 `@ui-sdk/react/popover`；外观照 Band Design 的浮层：`--panel` 底、`--shadow-pop`、
 * `--r-lg`，没有边框和分割线。
 *
 * 不带触发器：调用方自己有按钮（常见是菜单里的一项，菜单关了它也跟着没了），所以靠 `anchor` 指定贴着谁。
 * 关掉时焦点回到 `anchor`（没有就交给浏览器），不掉回页面开头。
 */
import { Drawer, DrawerBackdrop, DrawerContent, DrawerTitle } from "@ui-sdk/react/drawer";
import {
  Popover as UiPopover,
  PopoverContent as UiPopoverContent,
  PopoverTitle as UiPopoverTitle,
} from "@ui-sdk/react/popover";
import type { ReactNode } from "react";
import "./overlays.css";

export interface PopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 贴着谁弹：一个元素；为 null 时贴视口右上角的位置由 ui-sdk 定 */
  anchor: Element | null;
  /** 从原生模态框内打开时，浮层和子菜单挂在同一层。 */
  container?: HTMLElement | undefined;
  /** 浮层的名字，画在左上角（读屏也读它） */
  title: string;
  /** 面板以搜索框等控件开头时，标题只供读屏使用。 */
  hideTitle?: boolean;
  /** 窄屏上从底部打开模态抽屉。 */
  sheet?: boolean;
  className?: string;
  /** 标题行右端的动作（关闭按钮等） */
  actions?: ReactNode;
  children?: ReactNode;
  /**
   * 缺省 end：右边对齐（锚点在页头最右时不出屏）
   * @default "end"
   */
  align?: "start" | "end";
  /**
   * 宽度档：md 360，lg 440
   * @default "md"
   */
  size?: "md" | "lg";
  /**
   * 弹在锚点哪一边；放不下时照旧翻面。贴在侧栏里的入口用 left / right，弹到主区那边去，不压住侧栏本身。
   * @default "bottom"
   */
  side?: "top" | "bottom" | "left" | "right";
}

export function Popover({
  open,
  onOpenChange,
  anchor,
  container,
  title,
  hideTitle = false,
  sheet = false,
  className,
  actions,
  children,
  align = "end",
  size = "md",
  side = "bottom",
}: PopoverProps) {
  if (sheet) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerBackdrop className="band-design-popover-scrim" />
        <DrawerContent
          className={`band-plugin-react-popover band-design-popover-sheet ${className ?? ""}`}
          initialFocus="content"
          finalFocus={anchor instanceof HTMLElement ? anchor : undefined}
          data-band-modal={open ? "" : undefined}
        >
          <DrawerTitle className={hideTitle ? "sr-only" : "band-plugin-react-popover-title"}>
            {title}
          </DrawerTitle>
          {actions}
          {children}
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <UiPopover
      open={open}
      onOpenChange={(next) => onOpenChange(next)}
      modal={false}
      {...(container ? { container } : {})}
    >
      <UiPopoverContent
        className={`band-plugin-react-popover ${className ?? ""}`}
        data-size={size}
        anchor={anchor}
        side={side}
        align={align}
        sideOffset={6}
        collisionPadding={12}
        // 关掉时焦点回到锚点（菜单里那一项已经不在了，锚点通常是「⋯」）
        finalFocus={anchor instanceof HTMLElement ? anchor : undefined}
      >
        {hideTitle && !actions ? (
          <UiPopoverTitle className="sr-only">{title}</UiPopoverTitle>
        ) : (
          <div className="band-plugin-react-popover-head">
            <UiPopoverTitle className={hideTitle ? "sr-only" : "band-plugin-react-popover-title"}>
              {title}
            </UiPopoverTitle>
            {actions}
          </div>
        )}
        {children}
      </UiPopoverContent>
    </UiPopover>
  );
}
