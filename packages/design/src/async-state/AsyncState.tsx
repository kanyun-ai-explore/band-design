import type { ReactNode } from "react";
import { SkeletonLines, SkeletonRegion } from "../skeleton/Skeleton";
import { ErrorNote } from "../ui";
import "./async-state.css";

export type AsyncStatus = "loading" | "empty" | "error" | "ready";

export interface AsyncStateProps {
  /** 当前数据状态。 */
  status: AsyncStatus;
  /** 就绪态展示的真实内容。 */
  children?: ReactNode;
  /** 加载中自定义骨架；省略时渲染默认 `SkeletonLines`。 */
  loadingFallback?: ReactNode;
  /** 加载中读屏提示文案，默认「正在加载…」。 */
  loadingLabel?: string;
  /** 默认骨架行数，默认 3。 */
  skeletonLines?: number;
  /** 空态标题，默认「暂无内容」。 */
  emptyTitle?: string;
  /** 空态补充说明。 */
  emptyDescription?: string;
  /** 空态操作区（如新建按钮）。 */
  emptyAction?: ReactNode;
  /** 空态对齐方式，默认 `start`。 */
  emptyAlign?: "start" | "center";
  /** 错误态说明文案，默认「加载失败，请稍后重试。」。 */
  errorMessage?: ReactNode;
  /** 错误态重试回调，传入后在 `ErrorNote` 行尾显示「重试」按钮。 */
  onRetry?: () => void;
  className?: string;
}

/**
 * 异步状态容器：统一处理加载中、空态、读取失败与正常内容四态切换，复用骨架与 `ErrorNote`。
 */
export function AsyncState({
  status,
  children,
  loadingFallback,
  loadingLabel = "正在加载…",
  skeletonLines = 3,
  emptyTitle = "暂无内容",
  emptyDescription,
  emptyAction,
  emptyAlign = "start",
  errorMessage = "加载失败，请稍后重试。",
  onRetry,
  className,
}: AsyncStateProps) {
  if (status === "loading") {
    return (
      <SkeletonRegion label={loadingLabel} className={className}>
        {loadingFallback ?? <SkeletonLines lines={skeletonLines} />}
      </SkeletonRegion>
    );
  }

  if (status === "error") {
    return (
      <div className={className}>
        <ErrorNote retry={onRetry}>{errorMessage}</ErrorNote>
      </div>
    );
  }

  if (status === "empty") {
    return (
      <div
        className={className ? `band-astate-empty ${className}` : "band-astate-empty"}
        data-align={emptyAlign}
      >
        <p className="band-astate-title">{emptyTitle}</p>
        {emptyDescription && <p className="band-astate-desc">{emptyDescription}</p>}
        {emptyAction && <div className="band-astate-act">{emptyAction}</div>}
      </div>
    );
  }

  return <>{children}</>;
}
