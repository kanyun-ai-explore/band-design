/**
 * HoverCard：在一个链接上停一拍，弹出它指向那样东西的预览（交付链编号上的合并请求卡）。行为（停 `--beat` 才出、
 * 移开留半拍余量能移进卡里、键盘聚焦同样出卡、Esc 收起、触屏不靠悬停、点了照常跳转）用 `@ui-sdk/react/hover-card`；
 * 对外的 props 是 Band 自己的，ui-sdk 的类型不出现在这里的导出里。
 *
 * 卡里只放预览：要能在链接去的那一页里看到同样的东西（触屏、读屏的人可能从来不打开它）。按钮、表单不放这里，用 Menu 或 Dialog。
 */
import {
  HoverCard as UiHoverCard,
  HoverCardContent as UiHoverCardContent,
  HoverCardTrigger as UiHoverCardTrigger,
} from "@ui-sdk/react/hover-card";
import type { MouseEvent, ReactNode } from "react";
import "./overlays.css";

/** 停多久才出：一拍（`--beat`）。 */
const OPEN_MS = 500;
/** 移开后留多久：半拍（`--eighth`），够把指针移进卡里。 */
const CLOSE_MS = 250;

export interface HoverCardProps {
  /** 链接去哪：点了照常跳转。 */
  href: string;
  /** 链接上的字（或图标加字）。 */
  children: ReactNode;
  /** 卡里的预览。 */
  card: ReactNode;
  /** 链接的类名（链接自己的样子由调用方定）。 */
  className?: string;
  /**
   * 在新标签页打开（站外链接）：带上 `rel="noopener noreferrer"`。
   * @default false
   */
  external?: boolean;
  /**
   * 缺省 bottom，放不下翻面。
   * @default "bottom"
   */
  side?: "top" | "bottom";
  /** 链接的可及名（链接上只有头像这类图形时给）。 */
  label?: string;
  /** 点链接时先调它（站内跳转可以在这里 `preventDefault` 后自己导航）。 */
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

export function HoverCard({
  href,
  children,
  card,
  className,
  external = false,
  side = "bottom",
  label,
  onClick,
}: HoverCardProps) {
  return (
    <UiHoverCard delay={OPEN_MS} closeDelay={CLOSE_MS}>
      <UiHoverCardTrigger
        href={href}
        className={className}
        {...(label ? { "aria-label": label } : {})}
        {...(onClick ? { onClick } : {})}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {children}
      </UiHoverCardTrigger>
      <UiHoverCardContent side={side} align="start" className="band-plugin-react-hovercard">
        {card}
      </UiHoverCardContent>
    </UiHoverCard>
  );
}
