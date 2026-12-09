/**
 * 按贡献清单的占位形状画的区域骨架：
 * 声明者与宿主不加载贡献者代码，只凭 `SlotEntry.placeholder` 就能在它就绪前画出大致的样子。只给形状，不给尺寸：
 * 尺寸由所在位置决定（`media` 撑满挂载点的高度，最少一块）。
 *
 * `delayed`：没有 React 计时推进 `Pending` 的地方（宿主在挂载点里临时画的那一块）用 CSS 延迟 `--skeleton-delay`
 * 才出现，短于它的等待不闪。有 React 计时的地方用 `Pending`。
 */
import { SettingsLoadingRows } from "../settings/kit";
import { Skeleton, SkeletonLines, SkeletonListItem, SkeletonRegion } from "./Skeleton";

/** 与宿主插件清单的 `placeholder` 枚举同一组（`none` 不画，不在这里）。 */
export type PlaceholderShape = "lines" | "list" | "media" | "form";

export interface PlaceholderSkeletonProps {
  shape: PlaceholderShape;
  /**
   * 读屏听到的那一句。
   * @default "正在读取…"
   */
  label?: string;
  /** 用 CSS 延迟出现（没有 React 计时的地方）。 */
  delayed?: boolean;
}

/** 只画形状本身，不包读屏区域：已在一块 `SkeletonRegion` 里的地方（版面骨架）用它。 */
export function PlaceholderShapeView({ shape }: { shape: PlaceholderShape }) {
  switch (shape) {
    case "list":
      return (
        <>
          <SkeletonListItem lines={2} />
          <SkeletonListItem lines={2} />
          <SkeletonListItem lines={1} />
        </>
      );
    case "media":
      return <Skeleton shape="block" className="band-skel-media" />;
    case "form":
      return <SettingsLoadingRows />;
    default:
      return <SkeletonLines lines={4} />;
  }
}

export function PlaceholderSkeleton({ shape, label, delayed }: PlaceholderSkeletonProps) {
  return (
    <SkeletonRegion
      {...(label ? { label } : {})}
      className={`band-skel-placeholder${delayed ? " is-delayed" : ""}`}
    >
      <PlaceholderShapeView shape={shape} />
    </SkeletonRegion>
  );
}
