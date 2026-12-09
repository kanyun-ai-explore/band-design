import { type CompositionEvent, useRef, useState } from "react";

/**
 * 边打边搜、边打边过滤的输入框：拿去搜索、过滤的字（`settled`）在组字期间（拼音还没选成字）停在组字前，
 * 组字结束才跟上，免得半截拼音（「luod」）闪一下「没有叫……」。输入框照常受控（`text` 是输入框里的字，含拼音），
 * 再展开 `imeProps`；搜索、过滤、空结果文案都用 `settled`。
 *
 * 组字结束时两种浏览器的次序不同：Chrome 先派最后一次 input（还在组字中）、再 compositionend；Safari 先
 * compositionend、再补一次不在组字中的 input。所以组字结束取输入框当下的值，`text` 还没跟上（Safari 那一下）时
 * 先用它，`text` 一变就回到 `text`。
 */
export function useSettledText(text: string): {
  settled: string;
  imeProps: {
    onCompositionStart(): void;
    onCompositionEnd(e: CompositionEvent<HTMLInputElement | HTMLTextAreaElement>): void;
  };
} {
  const [held, setHeld] = useState<string | null>(null);
  const [ended, setEnded] = useState<{ value: string; text: string } | null>(null);
  if (ended && ended.text !== text) setEnded(null);
  const settled = held ?? (ended && ended.text === text ? ended.value : text);
  return {
    settled,
    imeProps: {
      onCompositionStart: () => setHeld(settled),
      onCompositionEnd: (e) => {
        setHeld(null);
        setEnded({ value: e.currentTarget.value, text });
      },
    },
  };
}

/**
 * 组字状态，给不能只看一段文字的地方（按光标前的字找 @、# 候选）：组字期间 `composing.current` 为 true，调用方别按
 * 半截拼音找；组字结束调 `onEnd(输入框)`，按选好的字再找一次（两种浏览器的次序见 `useSettledText`，都从输入框取）。
 */
export function useComposition(onEnd: (el: HTMLInputElement | HTMLTextAreaElement) => void): {
  composing: { readonly current: boolean };
  imeProps: {
    onCompositionStart(): void;
    onCompositionEnd(e: CompositionEvent<HTMLInputElement | HTMLTextAreaElement>): void;
  };
} {
  const composing = useRef(false);
  return {
    composing,
    imeProps: {
      onCompositionStart: () => {
        composing.current = true;
      },
      onCompositionEnd: (e) => {
        composing.current = false;
        onEnd(e.currentTarget);
      },
    },
  };
}
