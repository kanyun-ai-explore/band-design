import type { LucideIcon } from "lucide-react";
import type { SVGProps } from "react";

export interface IconProps
  extends Omit<
    SVGProps<SVGSVGElement>,
    | "children"
    | "dangerouslySetInnerHTML"
    | "width"
    | "height"
    | "strokeWidth"
    | "role"
    | "aria-hidden"
    | "aria-label"
    | "aria-labelledby"
  > {
  /** 图标从 lucide-react 按需导入，不按字符串查全量图标表。 */
  icon: LucideIcon;
  /** @default 16 */
  size?: 16 | 20 | 24;
  /**
   * 24 网格内的线宽。默认随档位：16 / 20px 用 2.1（16px 渲染 1.4px、20px 渲染 1.75px），
   * 24px 用 1.75（渲染 1.75px，与 20px 同粗，与品牌标记的 1.75 同线）。
   * @default 16、20 档 2.1；24 档 1.75
   */
  strokeWidth?: number;
  /** 独立传达含义时给可访问名；旁边已有文字时省略，避免重复读出。 */
  label?: string;
}

/** 16 / 20px 档的默认线宽；24px 档另取 `STROKE_24`（定稿理由见图标集选型 note）。 */
const STROKE_DEFAULT = 2.1;
const STROKE_24 = 1.75;

/** Band 的图标包装：lucide 图标和 `band-icons` 里照 lucide 标准自画的图标都走这里，默认作装饰。 */
export function Icon({ icon: Svg, size = 16, strokeWidth, label, ...props }: IconProps) {
  const name = label?.trim() || undefined;
  const stroke = strokeWidth ?? (size === 24 ? STROKE_24 : STROKE_DEFAULT);
  return (
    <Svg
      {...props}
      size={size}
      width={size}
      height={size}
      strokeWidth={stroke}
      focusable="false"
      role={name ? "img" : undefined}
      aria-label={name}
      aria-hidden={name ? undefined : true}
    />
  );
}
