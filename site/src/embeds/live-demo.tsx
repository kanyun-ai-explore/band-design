/**
 * 内容页演示的两层外壳（React 版，对应 VitePress 站的 `demos/live.ts` 与 `DesignStage.vue`）。
 *
 * `Live`：自己判断是否进入视口，把 `seen` / `visible` 传给演示，演示据此决定入场动画只演一遍、循环离开视口就停。
 * 访客开了「减少动态效果」时 `seen` 恒为真。
 *
 * `Stage`：旧站把 Band Design 组件类写的界面放进 shadow DOM，和旧站的样式隔开；本站 components.css 是全局的，
 * 直接在一个 div 里画。shadow host 上的基础样式、暂停与减少动态的规则搬到 `.ds-es` 上（live-demo.css）。
 */
import { type ComponentType, type ReactNode, useRef } from "react";
import { useInView, usePaused, useReduced } from "./motion";
import "./live-demo.css";

export interface LiveProps {
  seen: boolean;
  visible: boolean;
}

export function Live({ demo: Demo }: { demo: ComponentType<LiveProps> }): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  const { seen, visible } = useInView(ref, 0.3);
  const reduced = useReduced();
  return (
    <div ref={ref} className="ds-el">
      {/* 减少动态时直接给完整的最后一帧，不等进入视口 */}
      <Demo seen={seen || reduced} visible={visible} />
    </div>
  );
}

export function Stage({
  label,
  className,
  children,
}: { label?: string; className: string; children: ReactNode }): ReactNode {
  const paused = usePaused();
  return (
    <div
      className={`ds-es ${className}`}
      role={label ? "group" : undefined}
      aria-label={label}
      data-paused={paused ? "" : undefined}
    >
      {children}
    </div>
  );
}
