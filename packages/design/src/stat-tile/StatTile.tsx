import type { ReactNode } from "react";
import "./stat-tile.css";

export type StatDeltaTone = "neutral" | "ok" | "bad";

export interface StatTileProps {
  /** 指标名称（如「本周已完成」「平均耗时」）。 */
  label: string;
  /** 核心数值（等宽数字展示）。 */
  value: string | number;
  /** 可选单位（紧跟在数值后，如 `ms`、`次`、`%`）。 */
  unit?: string;
  /** 可选变化量或对比标签（如 `+12%`、`-340ms`）。 */
  delta?: string;
  /** 变化量语义色：`neutral` 灰、`ok` 绿、`bad` 红（琥珀保留给宿主「待处理」状态，不用于一般指标）。 */
  deltaTone?: StatDeltaTone;
  /** 一句补充说明（如「较上周同期」）。 */
  note?: string;
  className?: string;
}

/**
 * StatTile：单个关键指标块。
 * 无边框浅底展示指标名、等宽大数字、变化标签与一句说明；与 `StatGrid` 配合可自适应排布并在 390px 收紧为两列。
 */
export function StatTile({
  label,
  value,
  unit,
  delta,
  deltaTone = "neutral",
  note,
  className,
}: StatTileProps) {
  return (
    <div className={`band-stat${className ? ` ${className}` : ""}`}>
      <div className="band-stat-head">
        <span className="band-stat-label">{label}</span>
        {delta && (
          <span className="band-stat-delta" data-tone={deltaTone}>
            {delta}
          </span>
        )}
      </div>
      <div className="band-stat-val-row">
        <span className="band-stat-val">{value}</span>
        {unit && <span className="band-stat-unit">{unit}</span>}
      </div>
      {note && <p className="band-stat-note">{note}</p>}
    </div>
  );
}

export interface StatGridProps {
  children: ReactNode;
  className?: string;
}

/**
 * StatGrid：自适应指标块容器，桌面端自动平铺，窄屏收紧为双列。
 */
export function StatGrid({ children, className }: StatGridProps) {
  return <div className={`band-stat-grid${className ? ` ${className}` : ""}`}>{children}</div>;
}
