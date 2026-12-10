/**
 * UsageForecast：资源与配额用量预估条。
 * `role="meter"` 语义与读屏播报由 `@ui-sdk/react/meter` 提供；
 * 样式遵循 Band Design shape.md / color.md（不用琥珀色，仅超限时转 `--bad`）。
 */
import { Meter, MeterIndicator, MeterLabel, MeterTrack } from "@ui-sdk/react/meter";
import "./usage-forecast.css";

export interface UsageForecastProps {
  /** 配额名称（如「本月额度」「上下文预算」）。 */
  label: string;
  /** 已使用量。 */
  used: number;
  /** 预计新增用量（默认 0）。 */
  projected?: number;
  /** 总额度上限。 */
  limit: number;
  /** 格式化数值的函数（如 `v => `${v} 次``）。 */
  formatValue?: (value: number) => string;
  /** 底部右侧补充说明（如「距周期重置还有 6 天」）。 */
  note?: string;
  /** `plain` 透明落在父容器内（默认），`sunk` 浅灰底块。 */
  surface?: "plain" | "sunk";
  className?: string;
}

/**
 * 用量预估条：基于 `@ui-sdk/react/meter`，在一根轨道上同时呈现已用量与预计新增量，并在超出限额时转为危险色提醒。
 */
export function UsageForecast({
  label,
  used,
  projected = 0,
  limit,
  formatValue = (v) => String(v),
  note,
  surface = "plain",
  className,
}: UsageForecastProps) {
  const safeLimit = Math.max(0, limit);
  const safeUsed = Math.max(0, used);
  const safeProj = Math.max(0, projected);
  const total = safeUsed + safeProj;
  const isOver = safeLimit > 0 && total > safeLimit;

  const usedPct = safeLimit > 0 ? Math.min(100, (safeUsed / safeLimit) * 100) : 0;
  const projPct = safeLimit > 0 ? Math.min(100 - usedPct, (safeProj / safeLimit) * 100) : 0;

  return (
    <Meter
      value={total}
      min={0}
      max={safeLimit || 1}
      getValueLabel={() =>
        `已用 ${formatValue(safeUsed)}，预计新增 ${formatValue(safeProj)}，限额 ${formatValue(safeLimit)}`
      }
      className={className ? `band-ufore ${className}` : "band-ufore"}
      data-surface={surface}
      data-over={isOver ? "" : undefined}
    >
      <div className="band-ufore-head">
        <MeterLabel className="band-ufore-label">{label}</MeterLabel>
        <span className="band-ufore-nums">
          {formatValue(total)} / {formatValue(safeLimit)}
        </span>
      </div>

      <MeterTrack className="band-ufore-track">
        <MeterIndicator className="band-ufore-used" style={{ width: `${usedPct}%` }} />
        {safeProj > 0 && <span className="band-ufore-proj" style={{ width: `${projPct}%` }} aria-hidden="true" />}
      </MeterTrack>

      <div className="band-ufore-foot">
        <span className="band-ufore-legend">
          <span className="band-ufore-key">
            <span className="band-ufore-swatch" aria-hidden="true" />
            已用 {formatValue(safeUsed)}
          </span>
          {safeProj > 0 && (
            <span className="band-ufore-key">
              <span className="band-ufore-swatch" data-part="proj" aria-hidden="true" />
              预计 +{formatValue(safeProj)}
            </span>
          )}
        </span>
        {note && <span>{note}</span>}
      </div>
    </Meter>
  );
}
