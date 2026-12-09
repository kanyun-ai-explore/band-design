/**
 * 单一去重读屏播报源：
 * - 页面上同类状态更新只经这一个 `role="status"` 区域播报；
 * - 静态重绘、走表刷新、轮询返回同一状态时不会重复写入或重新触发播报；
 * - 使用 Band Design 共用的 `.sr-only` 类隐藏视觉文本，不手写隐藏样式。
 */
import { memo, useEffect, useRef, useState } from "react";

export interface LiveStatusProps {
  /** 要播报的状态文案；空串不播报，与上一次相同时不重复触发。 */
  message: string;
  /**
   * 仅作去重播报源（`aria-live="polite"`，不再套第二层 `role="status"`）：
   * 外层可见容器本身带 `role="status" aria-live="off"` 时传入，避免嵌套两个 `role="status"`，
   * 同时确保整块只有一个有效读屏播报源。
   */
  announceOnly?: boolean | undefined;
  /** 可选：测试或宿主观测真正触发播报的次数与内容。 */
  onAnnounce?: ((message: string) => void) | undefined;
}

export const LiveStatus = memo(function LiveStatus({
  message,
  announceOnly,
  onAnnounce,
}: LiveStatusProps) {
  const normalized = message.trim();
  const lastRef = useRef<string>(normalized);
  const initialNotified = useRef(false);
  const onAnnounceRef = useRef(onAnnounce);
  onAnnounceRef.current = onAnnounce;
  const [spoken, setSpoken] = useState<string>(normalized);
  const [count, setCount] = useState<number>(() => (normalized ? 1 : 0));

  useEffect(() => {
    if (!initialNotified.current) {
      initialNotified.current = true;
      if (normalized) onAnnounceRef.current?.(normalized);
      return;
    }
    if (normalized === lastRef.current) return;
    lastRef.current = normalized;
    setSpoken(normalized);
    if (normalized) {
      setCount((c) => c + 1);
      onAnnounceRef.current?.(normalized);
    }
  }, [normalized]);

  if (announceOnly) {
    return (
      <span
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
        data-band-live-status=""
        data-band-announce-count={count}
      >
        {spoken}
      </span>
    );
  }

  return (
    <output
      className="sr-only"
      aria-live="polite"
      aria-atomic="true"
      data-band-live-status=""
      data-band-announce-count={count}
    >
      {spoken}
    </output>
  );
});
