import { useEffect, useState } from "react";
import { Glyph } from "../ui";
import "./timer.css";

export type TimerFormat = "clock" | "zh";

export interface TimerProps {
  /** 静态已用毫秒数（与 `startedAt` 二选一，优先用于已完成项或确定性渲染）。 */
  elapsedMs?: number;
  /** 开始时间戳（毫秒数或 ISO 字符串）；配合 `running=true` 自动每秒递增。 */
  startedAt?: number | string;
  /** 是否正在运行计时；为 true 时按秒更新并可选显示电平条符号。 */
  running?: boolean;
  /** 读数格式：`clock` 为 `02:17` / `1:02:17`，`zh` 为 `2 分 17 秒`。默认 `clock`。 */
  format?: TimerFormat;
  /** 运行中是否在末尾显示 Band Design 原生电平条 `<Glyph kind="working" />`，默认 false。 */
  showGlyph?: boolean;
  /** 读屏前缀（如「已耗时」）。 */
  ariaLabel?: string;
  className?: string;
}

/** 将毫秒数格式化为等宽计时读数。 */
export function formatTimerMs(ms: number, format: TimerFormat = "clock"): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (format === "zh") {
    if (h > 0) return `${h} 小时 ${m} 分 ${s} 秒`;
    if (m > 0) return `${m} 分 ${s} 秒`;
    return `${s} 秒`;
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`;
  return `${pad(m)}:${pad(s)}`;
}

function toEpochMs(startedAt?: number | string): number | null {
  if (typeof startedAt === "number" && Number.isFinite(startedAt)) return startedAt;
  if (typeof startedAt === "string") {
    const parsed = Date.parse(startedAt);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

/**
 * Timer：等宽计时器与耗时读数。
 * 使用 `tabular-nums` 防止数字跳动；既支持静态 `elapsedMs`（便于已结束记录与截图稳定），也支持 `startedAt` 实时走秒。
 */
export function Timer({
  elapsedMs,
  startedAt,
  running = false,
  format = "clock",
  showGlyph = false,
  ariaLabel,
  className,
}: TimerProps) {
  const startEpoch = toEpochMs(startedAt);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!running || startEpoch === null || elapsedMs !== undefined) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running, startEpoch, elapsedMs]);

  const ms = elapsedMs !== undefined ? elapsedMs : startEpoch !== null ? now - startEpoch : 0;
  const text = formatTimerMs(ms, format);

  return (
    <time
      className={`band-timer${className ? ` ${className}` : ""}`}
      data-running={running ? "" : undefined}
      aria-label={ariaLabel ? `${ariaLabel} ${text}` : undefined}
    >
      <span>{text}</span>
      {running && showGlyph && <Glyph kind="working" />}
    </time>
  );
}
