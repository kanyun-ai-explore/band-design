import type { LucideIcon } from "lucide-react";
import { type IconName, dynamicIconImports, iconNames } from "lucide-react/dynamic";
import { Suspense, forwardRef, lazy } from "react";
import { PLUGIN_FALLBACK_ICON as Puzzle } from "./icon-words";

const names: ReadonlySet<string> = new Set(iconNames);
const icons = new Map<IconName, LucideIcon>();

/** 按清单名取图标；坏名字、装载中和装载失败都保留拼图及同一组可访问性属性。 */
export function resolveContributionIcon(name: unknown): LucideIcon {
  if (typeof name !== "string" || !names.has(name)) return Puzzle;
  const key = name as IconName;
  const cached = icons.get(key);
  if (cached) return cached;
  const Glyph = lazy(() => dynamicIconImports[key]().catch(() => ({ default: Puzzle })));
  const icon: LucideIcon = forwardRef((props, ref) => (
    <Suspense fallback={<Puzzle {...props} ref={ref} />}>
      <Glyph {...props} ref={ref} />
    </Suspense>
  ));
  icons.set(key, icon);
  return icon;
}
