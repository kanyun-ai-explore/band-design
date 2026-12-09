/**
 * 独立的长内容输入框（46 / 47 用）：文本框 + 预览切换 + 预览区，一个组件。
 * 输入是纯文本框加预览，不上富文本；预览画的就是 `Markdown`，写的时候看到什么，发出去就显示什么。
 * 文本框一直挂着（预览时只是看不见），预览区叠在它上面：同宽同高，切换不跳；超出时预览区自己滚。
 */
import { type JSX, type Ref, useCallback, useId, useRef } from "react";
import "./markdown.css";
import { useMarkdownPreview } from "./use-markdown-preview";

export function MarkdownInput({
  value,
  onChange,
  label,
  placeholder,
  minRows = 4,
  maxLength,
  disabled,
  readOnly,
  invalid,
  appearance = "boxed",
  density = "document",
  breaks,
  headingOffset,
  id,
  inputRef,
  autoFocus,
}: {
  /** 当前原文（受控）。 */
  value: string;
  /** 文字变了，给的是新原文。 */
  onChange: (next: string) => void;
  /** 无障碍名；表单里由外层 SettingsField 的 label 关联时可不传 */
  label?: string;
  /** 空着时的占位文字。 */
  placeholder?: string;
  /**
   * 最少几行高；预览区与它同高，切换不跳。文本框最高 60vh：行数撑过它时文本框自己滚，预览区同样是同一格里自己滚
   * @default 4
   */
  minRows?: number;
  /** 最多几个字符。 */
  maxLength?: number;
  /** 禁用：文本框与切换按钮都不可操作。 */
  disabled?: boolean;
  /** 只读：不能改文字，仍可切到预览。 */
  readOnly?: boolean;
  /** 校验没过：底边（fill）或整圈（boxed）换成错误色，文本框带 aria-invalid。 */
  invalid?: boolean;
  /**
   * 外观：boxed（单独一个，画一圈）/ fill（卡片、对话框里的表单：浅底加底线）
   * @default "boxed"
   */
  appearance?: "boxed" | "fill";
  /**
   * 预览的疏密，透传给 Markdown；缺省 document（与 `Markdown` 的缺省 comment 不同），显示处必须传同一个值
   * @default "document"
   */
  density?: "comment" | "document";
  /** 预览的换行规则，透传给 Markdown；必须与这段文字显示处传的值相同（预览与显示同参） */
  breaks?: boolean;
  /** 预览的标题降级，透传给 Markdown；显示处传同一个值 */
  headingOffset?: number;
  /** 文本框的 id，给外面的 label 关联用；缺省自动生成。 */
  id?: string;
  /** 内部文本框的 ref（对象或回调），宿主要聚焦、读选区时用；组件自己的预览切换也在用同一个元素，两边都拿得到。回调请保持稳定身份：内联箭头函数每次重渲染都会换一次：旧的先收尾（带 cleanup 的走 cleanup，否则收到 null），新的再收到元素 */
  inputRef?: Ref<HTMLTextAreaElement>;
  /** 挂载时聚焦文本框；缺省不抢焦点 */
  autoFocus?: boolean;
}): JSX.Element {
  const area = useRef<HTMLTextAreaElement | null>(null);
  const setArea = useCallback(
    (el: HTMLTextAreaElement | null) => {
      area.current = el;
      if (typeof inputRef === "function") {
        const cleanup = inputRef(el);
        // 宿主回调返回了 cleanup：React 卸载时只调它、不再以 null 调本函数，所以先把内部 ref 置空再交给宿主
        if (typeof cleanup === "function")
          return () => {
            area.current = null;
            cleanup();
          };
      } else if (inputRef) inputRef.current = el;
    },
    [inputRef],
  );
  const generated = useId();
  const preview = useMarkdownPreview({ value, breaks, density, headingOffset, inputRef: area });
  return (
    // 键盘事件冒泡到这里：文本框与预览区共用一个 onKeyDown（⌘⇧P）
    <div
      className="band-plugin-react-mdinput field-host"
      data-appearance={appearance}
      data-invalid={invalid ? "true" : undefined}
      data-disabled={disabled ? "true" : undefined}
      onKeyDown={preview.onKeyDown}
    >
      <div {...preview.stackProps}>
        <textarea
          ref={setArea}
          // biome-ignore lint/a11y/noAutofocus: 只在宿主显式传 autoFocus 时才聚焦，缺省不抢
          autoFocus={autoFocus}
          id={id ?? generated}
          className="field bare"
          aria-label={label}
          aria-invalid={invalid ? true : undefined}
          rows={minRows}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          disabled={disabled}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
        {preview.preview}
      </div>
      <div className="band-plugin-react-mdinput-bar">
        <button {...preview.toggleProps} disabled={disabled} />
      </div>
    </div>
  );
}
