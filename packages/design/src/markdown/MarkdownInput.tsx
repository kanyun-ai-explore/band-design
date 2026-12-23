/**
 * 独立的长内容输入框（46 / 47 用）：文本框 + 预览切换 + 预览区，一个组件。
 * 输入是纯文本框加预览，不上富文本；预览画的就是 `Markdown`，写的时候看到什么，发出去就显示什么。
 * 文本框一直挂着（预览时只是看不见），预览区叠在它上面：同宽同高，切换不跳；超出时预览区自己滚。
 */
import {
  type CSSProperties,
  type JSX,
  type KeyboardEventHandler,
  type Ref,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
} from "react";
import "./markdown.css";
import { useMarkdownPreview } from "./use-markdown-preview";

const MAX_VIEWPORT_RATIO = 0.6;

function supportsFieldSizing(): boolean {
  return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("field-sizing", "content");
}

function scrollersOf(el: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (let p = el.parentElement; p; p = p.parentElement) {
    const y = getComputedStyle(p).overflowY;
    if (y === "auto" || y === "scroll") out.push(p);
  }
  return out;
}

export function MarkdownInput({
  value,
  onChange,
  label,
  placeholder,
  minRows = 4,
  maxLength,
  disabled,
  readOnly,
  required,
  describedBy,
  invalid,
  appearance,
  density = "document",
  breaks,
  headingOffset,
  id,
  inputRef,
  autoFocus,
  onKeyDown,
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
  /** 必填：透传给内部文本框，供原生校验与读屏播报。 */
  required?: boolean;
  /** 关联说明或错误句的元素 id，透传为内部文本框的 aria-describedby。 */
  describedBy?: string;
  /** 校验没过：底边（fill）或整圈（boxed）换成错误色，文本框带 aria-invalid。 */
  invalid?: boolean;
  /**
   * 外观：boxed（单独一个，画一圈）/ fill（卡片、对话框、设置页里的表单：浅底加底线）。
   * 省略时独立放置画 boxed，放进对话框、设置页、弹层或抽屉内自动按 fill 呈现，避免双重闭合边框。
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
  /** 内部文本框的键盘事件回调（如 ⌘S 保存）；不干扰 ⌘⇧P 预览切换。 */
  onKeyDown?: KeyboardEventHandler<HTMLTextAreaElement>;
}): JSX.Element {
  const area = useRef<HTMLTextAreaElement | null>(null);
  const measuredWidth = useRef<number | null>(null);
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
  // 不支持 CSS field-sizing: content 的浏览器用轻量 JS 撑高到 60vh，保持跨浏览器一致体验
  const syncHeight = useCallback(() => {
    const el = area.current;
    if (!el || supportsFieldSizing()) return;
    const scrollers = scrollersOf(el);
    const tops = scrollers.map((s) => s.scrollTop);
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const direction = el.selectionDirection;
    el.style.height = "auto";
    const content = el.scrollHeight;
    if (content > 0) {
      const max = Math.round(window.innerHeight * MAX_VIEWPORT_RATIO);
      el.style.height = `${Math.min(content, max)}px`;
    }
    measuredWidth.current = el.clientWidth;
    scrollers.forEach((s, i) => {
      s.scrollTop = tops[i] ?? s.scrollTop;
    });
    if (start !== null && end !== null && (el.selectionStart !== start || el.selectionEnd !== end)) {
      el.setSelectionRange(start, end, direction ?? undefined);
    }
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: value 与 minRows 变化后需按实际内容重新测高
  useLayoutEffect(() => {
    syncHeight();
  }, [syncHeight, value, minRows]);

  useEffect(() => {
    const el = area.current;
    if (!el || supportsFieldSizing()) return;
    const host = el.parentElement ?? el;
    const ro =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(() => {
            if (el.clientWidth !== measuredWidth.current) syncHeight();
          });
    ro?.observe(host);
    window.addEventListener("resize", syncHeight);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", syncHeight);
    };
  }, [syncHeight]);

  const generated = useId();
  const preview = useMarkdownPreview({ value, breaks, density, headingOffset, inputRef: area });
  const resolvedAppearance = appearance ?? "boxed";
  return (
    // 键盘事件冒泡到这里：文本框与预览区共用一个 onKeyDown（⌘⇧P）
    <div
      className="band-plugin-react-mdinput field-host"
      data-appearance={resolvedAppearance}
      data-appearance-explicit={appearance ? "true" : undefined}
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
          style={{ "--mdinput-min-rows": minRows } as CSSProperties}
          aria-label={label}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={describedBy}
          required={required}
          rows={minRows}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          disabled={disabled}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
        />
        {preview.preview}
      </div>
      <div className="band-plugin-react-mdinput-bar">
        <button {...preview.toggleProps} disabled={disabled} />
      </div>
    </div>
  );
}
