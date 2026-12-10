/**
 * ScrollArea：带轻量自绘滚动条的原生滚动容器。
 * 滚轮、触控、键盘滚动、页内查找与滚动条拖拽联动由 `@ui-sdk/react/scroll-area` 提供；
 * 样式遵循 Band Design：无外框，滚动条仅在交互时淡现。
 */
import {
  ScrollArea as UiScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@ui-sdk/react/scroll-area";
import type { CSSProperties, ReactNode } from "react";
import "./scroll-area.css";

export interface ScrollAreaProps {
  /** 滚动区最大高度或固定高度（CSS 长度，如 `240px`、`100%`）。 */
  maxHeight?: string;
  /** 支持的滚动轴：`vertical`（默认）、`horizontal`、`both`。 */
  axis?: "vertical" | "horizontal" | "both";
  /** 滚动区域读屏说明。 */
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
}

/** 轻量滚动容器（基于 `@ui-sdk/react/scroll-area`）。 */
export function ScrollArea({
  maxHeight,
  axis = "vertical",
  ariaLabel,
  children,
  className,
}: ScrollAreaProps) {
  const style: CSSProperties | undefined = maxHeight ? { height: maxHeight } : undefined;
  const showV = axis === "vertical" || axis === "both";
  const showH = axis === "horizontal" || axis === "both";

  return (
    <UiScrollArea
      style={style}
      className={className ? `band-sarea ${className}` : "band-sarea"}
    >
      <ScrollAreaViewport
        className="band-sarea-vp"
        role={ariaLabel ? "region" : undefined}
        aria-label={ariaLabel}
      >
        <ScrollAreaContent className="band-sarea-content">{children}</ScrollAreaContent>
      </ScrollAreaViewport>
      {showV && (
        <ScrollAreaScrollbar orientation="vertical" className="band-sarea-bar">
          <ScrollAreaThumb className="band-sarea-thumb" />
        </ScrollAreaScrollbar>
      )}
      {showH && (
        <ScrollAreaScrollbar orientation="horizontal" className="band-sarea-bar">
          <ScrollAreaThumb className="band-sarea-thumb" />
        </ScrollAreaScrollbar>
      )}
    </UiScrollArea>
  );
}
