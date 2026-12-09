import {
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useLayoutEffect,
  useRef,
} from "react";
/**
 * 消息列表的键盘走法：`Tab` 进列表落在一条消息上（上次停的那条，没有就最新一条），
 * `↑` `↓` 在消息间移动，`Home` `End` 到头尾。返回值挂在列表容器上，列表里的每条消息是 `data-band-message`。
 */
import { withImeGuard } from "../ime";

const messagesOf = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>("[data-band-message]")].filter(
    (el) => el.closest("[data-band-messages]") === root,
  );

export function useMessageList<T extends HTMLElement>(): {
  ref: RefObject<T | null>;
  onKeyDown: (e: KeyboardEvent<T>) => void;
  onFocus: (e: FocusEvent<T>) => void;
} {
  const ref = useRef<T>(null);
  const active = useRef<HTMLElement | null>(null);
  // 每次渲染后保证列表里恰好一条消息可 Tab 进入（roving tabindex）
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const all = messagesOf(root);
    const current = active.current && all.includes(active.current) ? active.current : all.at(-1);
    for (const el of all) el.tabIndex = el === current ? 0 : -1;
  });
  const onFocus = useCallback((e: FocusEvent<T>) => {
    const el = e.target as HTMLElement;
    if (!el.hasAttribute("data-band-message") || !ref.current) return;
    active.current = el;
    for (const m of messagesOf(ref.current)) m.tabIndex = m === el ? 0 : -1;
  }, []);
  const onKeyDown = useCallback(
    withImeGuard((e: KeyboardEvent<T>) => {
      const el = e.target as HTMLElement;
      const root = ref.current;
      if (!root || !el.hasAttribute("data-band-message")) return;
      const all = messagesOf(root);
      const i = all.indexOf(el);
      const to =
        e.key === "ArrowDown"
          ? all[i + 1]
          : e.key === "ArrowUp"
            ? all[i - 1]
            : e.key === "Home"
              ? all[0]
              : e.key === "End"
                ? all.at(-1)
                : undefined;
      if (!to) return;
      e.preventDefault();
      to.focus();
    }),
    [],
  );
  return { ref, onKeyDown, onFocus };
}
