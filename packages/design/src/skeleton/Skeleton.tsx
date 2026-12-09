/**
 * 加载骨架基元：区域按真实布局画骨架，
 * 文本区用若干长短不一的行，内容到了逐段替换。只认 props，不读 ctx。颜色 / 时长 / 行高来自 `--skeleton-*` token，
 * 不写任何正文排版的值（字号、行高、列宽）去模仿某个查看器。
 *
 * 类名 `band-skel-*`，样式在同目录 `skeleton.css`，随模块注入；`pnpm check:loading` 守：骨架类名只许组件包写。
 */
import type { CSSProperties, ReactNode } from "react";
import { useDelayedVisible } from "./delayed";
import "./skeleton.css";

type Size = number | string;
const px = (v: Size | undefined): string | undefined =>
  v === undefined ? undefined : typeof v === "number" ? `${v}px` : v;

export interface SkeletonProps {
  /**
   * 形状：`line` 一行文字、`block` 一块、`pill` 按钮 / 页签、`avatar` 头像。
   * @default "line"
   */
  shape?: "line" | "block" | "pill" | "avatar";
  /** 数字按 px，字符串原样（如 `"60%"`）。 */
  width?: Size;
  height?: Size;
  className?: string;
}

/** 一个骨架条；装饰，读屏忽略。 */
export function Skeleton({ shape = "line", width, height, className }: SkeletonProps) {
  const style: CSSProperties = {};
  const w = px(width);
  const h = px(height);
  if (w) style.width = w;
  if (h) style.height = h;
  return (
    <span
      aria-hidden="true"
      className={`band-skel band-skel-${shape}${className ? ` ${className}` : ""}`}
      style={style}
    />
  );
}

/** 文本区缺省的行宽（百分比）：长短不一，最后一行最短；行数多于这里的就循环。 */
const LINE_WIDTHS = [96, 88, 92, 58, 90, 74, 84, 46] as const;

/** 若干长短不一的文字行。`widths` 给了就按它画；否则画 `lines` 行（缺省 4）。 */
export interface SkeletonLinesProps {
  /**
   * 画几行（没给 `widths` 时用）。
   * @default 4
   */
  lines?: number;
  /** 每行的宽度（百分比）；给了就按它画。 */
  widths?: readonly number[];
  /** 行间距（px）。 */
  gap?: number;
}

export function SkeletonLines({ lines = 4, widths, gap }: SkeletonLinesProps) {
  const ws =
    widths ?? Array.from({ length: lines }, (_, i) => LINE_WIDTHS[i % LINE_WIDTHS.length] ?? 80);
  return (
    <div className="band-skel-lines" style={gap === undefined ? undefined : { gap: `${gap}px` }}>
      {ws.map((w, i) => (
        // 骨架行没有身份，位置就是键
        // biome-ignore lint/suspicious/noArrayIndexKey: 静态占位
        <Skeleton key={i} width={`${w}%`} />
      ))}
    </div>
  );
}

export interface SkeletonListItemProps {
  /**
   * 左边画不画头像。
   * @default true
   */
  avatar?: boolean;
  /**
   * 右边画几行字。
   * @default 2
   */
  lines?: 1 | 2 | 3;
}

/** 一条列表项：可选头像 + 两三行。 */
export function SkeletonListItem({ avatar = true, lines = 2 }: SkeletonListItemProps) {
  return (
    <div className="band-skel-item">
      {avatar && <Skeleton shape="avatar" />}
      <SkeletonLines widths={[78, 52, 36].slice(0, lines)} gap={7} />
    </div>
  );
}

/**
 * 一个等待中的区域：读屏听到一句 `label`（缺省「正在读取…」，放在 `.sr-only` 文本里，live region 才会播报），`children` 里的骨架都是装饰。
 * 区域自己不决定出不出现，配合 `useDelayedVisible` 或 `Pending`。
 */
export interface SkeletonRegionProps {
  /**
   * 读屏听到的那一句。
   * @default "正在读取…"
   */
  label?: string;
  className?: string;
  children: ReactNode;
}

export function SkeletonRegion({ label = "正在读取…", className, children }: SkeletonRegionProps) {
  return (
    <output className={`band-skel-region${className ? ` ${className}` : ""}`} aria-busy="true">
      {/* live region 要有文本节点才会被读屏播报；aria-label 不触发播报 */}
      <span className="sr-only">{label}</span>
      {children}
    </output>
  );
}

/**
 * 区域读取：`pending` 为真时先不画骨架（等待短于 `delay` 不闪，读屏仍听到一句 `label`），但按 `fallback` 的大小把位置占住（看不见），超过 `delay` 原地画出 `fallback`；画出后至少留 `minVisible` 只在这个组件一直挂着、`pending` 来回变时生效（随读取态整体卸载的落地点只有延迟）；
 * `pending` 为假且骨架已撤时画 `children`。重新取数时保留旧内容属于调用方：旧内容还在就别把 `pending` 设成真。
 */
export function Pending({
  pending,
  fallback,
  label,
  children,
  delay,
  minVisible,
}: {
  pending: boolean;
  fallback: ReactNode;
  label?: string;
  children?: ReactNode;
  delay?: number;
  minVisible?: number;
}) {
  const visible = useDelayedVisible(pending, {
    ...(delay === undefined ? {} : { delay }),
    ...(minVisible === undefined ? {} : { minVisible }),
  });
  if (visible) return <SkeletonRegion {...(label ? { label } : {})}>{fallback}</SkeletonRegion>;
  if (pending)
    // 前 200ms 不画骨架，但骨架的位置先占住（看不见）：等满 200ms 骨架原地出现、内容到了原地替换，
    // 下面的东西不会先被空白顶上来、再被骨架推下去（避免页面抖动）。
    // 读屏要听到在读取（live region 要有文本节点），占位那块是装饰。
    return (
      <output className="band-skel-region" aria-busy="true">
        <span className="sr-only">{label ?? "正在读取…"}</span>
        <div className="band-skel-hold" aria-hidden="true">
          {fallback}
        </div>
      </output>
    );
  return <>{children}</>;
}
