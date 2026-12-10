import type { ReactNode } from "react";
import "./blockquote.css";

export interface BlockquoteProps {
  /** 引用的正文内容。 */
  children: ReactNode;
  /** 可选来源出处或作者说明（展示在引用下方）。 */
  source?: ReactNode;
  /** 原文链接（写入 `<blockquote cite>` 属性）。 */
  cite?: string;
  /** `default` 浅灰竖线（默认），`accent` 蓝色竖线用于强调关键摘录。 */
  tone?: "default" | "accent";
  className?: string;
}

/**
 * 语义引用块：用于摘录规范条文、用户需求原话或证据段落，无外框。
 */
export function Blockquote({
  children,
  source,
  cite,
  tone = "default",
  className,
}: BlockquoteProps) {
  return (
    <blockquote
      cite={cite}
      data-tone={tone}
      className={className ? `band-quote ${className}` : "band-quote"}
    >
      <div className="band-quote-body">{children}</div>
      {source && (
        <footer className="band-quote-foot">
          <cite className="band-quote-cite">{source}</cite>
        </footer>
      )}
    </blockquote>
  );
}
