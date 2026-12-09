/** 「什么时候」：按离现在多远写（`relativeWhen`），悬停与读屏给完整时刻，一分钟自己刷新一次。 */
import { fullTime, relativeWhen } from "../time";
import { useMinute } from "./clock";

export function When({ iso, className }: { iso: string; className?: string }) {
  const now = useMinute();
  const text = relativeWhen(iso, new Date(now));
  if (!text) return null;
  return (
    <time dateTime={iso} title={fullTime(iso)} className={className}>
      {text}
    </time>
  );
}
