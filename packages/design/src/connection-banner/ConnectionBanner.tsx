import type { ReactNode } from "react";
import { Glyph, type GlyphKind } from "../ui";
import "./connection-banner.css";

export type ConnectionState = "connected" | "reconnecting" | "offline" | "auth-expired";

export interface ConnectionBannerProps {
  /** 连接状态：`connected` 已连接、`reconnecting` 正在重连、`offline` 网络连接已断开、`auth-expired` 待重新验证（仅宿主应用级使用琥珀态）。 */
  state: ConnectionState;
  /** 目标运行环境或宿主名（如 `本地环境`、`远端构建机`、`云端沙盒`）。 */
  target: string;
  /** 补充说明（如断线原因或下一步）；不传时使用默认书面语状态文案。 */
  message?: string;
  /** 可选延迟读数（如 `18ms`）。 */
  latency?: string;
  /** 主动作按钮（复用 `.btn sm`，如「重新连接」「重新验证」）。 */
  action?: { label: string; onClick: () => void };
  /** 额外的次动作插槽（如切换环境按钮）。 */
  extra?: ReactNode;
  className?: string;
}

const DEFAULT_MESSAGE: Record<ConnectionState, string> = {
  connected: "已连接",
  reconnecting: "网络连接已断开，正在重新连接",
  offline: "网络连接已断开，服务暂时无法连接",
  "auth-expired": "登录凭据已失效，待重新验证",
};

const STATE_GLYPH: Record<ConnectionState, GlyphKind> = {
  connected: "seen",
  reconnecting: "working",
  offline: "failed",
  "auth-expired": "needs",
};

/**
 * ConnectionBanner：应用级运行环境与连接状态条。
 * 单行轻带呈现宿主连接态与延迟，复用 Band Design 原生 `<Glyph>`（置于行尾，重连中用电平条）与 `.btn sm`；
 * `auth-expired` 琥珀态仅归属宿主级需要用户介入的场景，不供普通工坊插件作一般提醒。
 */
export function ConnectionBanner({
  state,
  target,
  message,
  latency,
  action,
  extra,
  className,
}: ConnectionBannerProps) {
  const isAlert = state === "offline" || state === "auth-expired";

  return (
    <div
      className={`band-conn${className ? ` ${className}` : ""}`}
      data-state={state}
      role={isAlert ? "alert" : "status"}
    >
      <div className="band-conn-main">
        <span className="band-conn-target">{target}</span>
        <span className="band-conn-msg">{message ?? DEFAULT_MESSAGE[state]}</span>
        {latency && state === "connected" && (
          <span className="band-conn-latency">{latency}</span>
        )}
      </div>
      <div className="band-conn-actions">
        {extra}
        {action && (
          <button type="button" className="btn sm" onClick={action.onClick}>
            {action.label}
          </button>
        )}
        <span className="band-conn-glyph">
          <Glyph kind={STATE_GLYPH[state]} />
        </span>
      </div>
    </div>
  );
}
