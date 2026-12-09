import {
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type KeyboardEvent,
  type KeyboardEventHandler,
  type ReactNode,
  type RefObject,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
/**
 * 给自带输入框的宿主（PromptInput、评论框）和 `MarkdownInput` 用：一颗切换按钮 + 一块预览，状态与快捷键由它管。
 * 预览区画的就是 `Markdown`，所以「预览里看到什么，发出去就显示什么」（宿主显示处的 `breaks` 与这里传的必须相同）。
 * 本 hook 不内置底栏收纳规则（窄屏放不下时哪些收进「+」归宿主，05a 稿为准），只给按钮与预览。
 */
import { imeOwns, withImeGuard } from "../ime";
import { Markdown } from "./Markdown";
import "./markdown.css";

export interface UseMarkdownPreviewOptions {
  value: string;
  /** 预览的换行规则，透传给 Markdown；与这段文字显示处传的值相同（评论、对话传 true） */
  breaks?: boolean;
  /** 标题降几级，透传给 Markdown；与显示处传的值相同 */
  headingOffset?: number;
  /** 预览的疏密，透传给 Markdown；缺省 comment（与 Markdown 一致）；与显示处传的值相同 */
  density?: "comment" | "document";
  /**
   * 宿主的文本框。传了：切到预览时记下选区，回到写态时把焦点和光标放回原处；
   * 焦点在文本框里切到预览（快捷键）时，焦点转到预览区，免得文本框隐藏后焦点掉到 body、快捷键失效。
   * 文本框要一直挂着（预览时只是看不见），选区与撤销历史才不丢。不传就不管焦点。
   */
  inputRef?: RefObject<HTMLTextAreaElement | HTMLInputElement | null>;
}

export interface MarkdownPreview {
  previewing: boolean;
  /** 直接设置状态：发送后宿主回写态用（预览态照常可发，发出的是原文，发送后回写态）。 */
  setPreviewing: (next: boolean) => void;
  /** 放在宿主底栏发送键左边的按钮 props（aria-pressed、字、onClick） */
  toggleProps: ButtonHTMLAttributes<HTMLButtonElement>;
  /**
   * 接到宿主文本框与预览区外层的 onKeyDown：⌘⇧P / Ctrl+Shift+P 切换。返回时已包好 `withImeGuard`，里面对 ⌘ / Ctrl
   * 组合键再判一次 `imeOwns`（组字中不切）；宿主直接挂，不要再包一层
   */
  onKeyDown: KeyboardEventHandler<HTMLElement>;
  /**
   * 叠放容器的 props（`className`、`data-previewing`）：宿主把文本框与 `preview` 放进同一个 `<div {...stackProps}>`，
   * 预览区就铺满文本框的那一格（同宽同高，切换不跳；文本框预览时看不见但仍占位），不用自己写这段样式。
   * 文本框要直接是这个 div 的孩子；样式随模块注入。
   */
  stackProps: HTMLAttributes<HTMLDivElement> & { "data-previewing": boolean };
  /** 预览区：写态时是 null；预览态与文本框同宽同高（放进 `stackProps` 的容器里即得），空的时候写「还没有内容」 */
  preview: ReactNode;
}

/** 预览区里按这些键不算「要继续写」：带修饰键的组合键（⌘C 复制、⌘⇧P 切换）与不可打字的键。 */
function typable(e: KeyboardEvent<HTMLElement>): boolean {
  return e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey;
}

export function useMarkdownPreview({
  value,
  breaks,
  density,
  headingOffset,
  inputRef,
}: UseMarkdownPreviewOptions): MarkdownPreview {
  const [previewing, setState] = useState(false);
  const region = useRef<HTMLElement>(null);
  /** 切走前的选区。 */
  const saved = useRef<{ start: number; end: number } | null>(null);
  /** 上一次提交时的状态：只在真的变了时动焦点（挂载、StrictMode 的重复 effect 都不算变）。 */
  const was = useRef(false);

  const set = (next: boolean) => {
    if (next === previewing) return;
    const el = inputRef?.current;
    if (next && el) saved.current = { start: el.selectionStart ?? 0, end: el.selectionEnd ?? 0 };
    // 同步提交：回写态的按键要在同一个事件里把焦点放回文本框，字才落得进去
    flushSync(() => setState(next));
  };

  useLayoutEffect(() => {
    if (was.current === previewing) return;
    was.current = previewing;
    const el = inputRef?.current;
    if (!el) return;
    if (previewing) {
      // 焦点在文本框里（快捷键切的）：文本框要隐藏了，焦点转到预览区；点按钮切的，焦点本来就在按钮上，不动
      if (document.activeElement === el) region.current?.focus();
    } else {
      el.focus();
      const s = saved.current;
      if (s)
        el.setSelectionRange(Math.min(s.start, el.value.length), Math.min(s.end, el.value.length));
    }
  }, [previewing, inputRef]);

  const toggle = () => set(!previewing);

  const onKeyDown = withImeGuard((e: KeyboardEvent<HTMLElement>) => {
    // withImeGuard 对带 ⌘ / Ctrl 的组合键在组字中也交给处理函数（组字中的 ⌘S 要的是快捷键），
    // 这里的切换会把文本框换走、组字与光标一起丢，所以再判一次
    if (imeOwns(e)) return;
    if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "p") {
      e.preventDefault();
      toggle();
    }
  });

  const leave = withImeGuard((e: KeyboardEvent<HTMLElement>) => {
    if (!typable(e)) return;
    // 这个键本身也写进文本框：先同步切回写态并把焦点放回去，浏览器随后把字送给新焦点
    set(false);
  });

  const preview = previewing ? (
    <section
      ref={region}
      aria-label="预览"
      tabIndex={-1}
      className="band-plugin-react-mdpreview"
      onClick={(e) => {
        // 选了字想复制、点链接，都不是「要继续写」
        if ((e.target as HTMLElement).closest("a")) return;
        if (typeof window.getSelection === "function" && window.getSelection()?.toString()) return;
        set(false);
      }}
      onKeyDown={leave}
    >
      {value.trim() === "" ? (
        <p className="band-plugin-react-mdpreview-empty">还没有内容</p>
      ) : (
        <Markdown text={value} breaks={breaks} density={density} headingOffset={headingOffset} />
      )}
    </section>
  ) : null;

  return {
    previewing,
    setPreviewing: set,
    toggleProps: {
      type: "button",
      className: "btn sm ghost",
      "aria-pressed": previewing,
      onClick: toggle,
      children: previewing ? "继续写" : "预览",
    },
    onKeyDown,
    stackProps: { className: "band-plugin-react-mdpreview-stack", "data-previewing": previewing },
    preview,
  };
}
