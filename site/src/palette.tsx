/**
 * ⌘K / Ctrl+K 命令面板：按中文名、英文名、类名、一句话找组件，↑↓ 选、回车打开、Esc 关。
 * 中文输入法组字时的回车、方向键归输入法（`withImeGuard`）；高亮项滚进列表可见区只动列表自己的 scrollTop，
 * 不用 scrollIntoView（它会连整页一起滚）。
 */
import { withImeGuard } from "@kanyun-ai-infra/band-plugin-sdk/keys";
import { useEffect, useMemo, useRef, useState } from "react";
import { LISTED, matches } from "./docs";
import { href } from "./routes";

export function usePalette(): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // 带 ⌘ / Ctrl 的组合键 withImeGuard 照样交过来（组字中按 ⌘K 要的就是快捷键）
    const on = withImeGuard((e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    });
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);
  return [open, setOpen];
}

export function Palette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const items = useMemo(() => {
    return LISTED.filter(({ entry, doc }) => matches(entry, doc, q));
  }, [q]);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    input.current?.focus();
    return () => back?.focus();
  }, []);
  useEffect(() => {
    const box = list.current;
    const el = box?.querySelector<HTMLElement>(`[data-i="${active}"]`);
    if (!box || !el) return;
    if (el.offsetTop < box.scrollTop) box.scrollTop = el.offsetTop;
    else if (el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight)
      box.scrollTop = el.offsetTop + el.offsetHeight - box.clientHeight;
  }, [active]);
  const go = (i: number) => {
    const hit = items[i];
    if (hit) location.assign(href(`/components/${hit.entry.slug}`));
  };
  const onKey = withImeGuard((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (items.length ? (a + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (items.length ? (a - 1 + items.length) % items.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(active);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  });
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: 点遮罩关闭；键盘用 Esc（在输入框上处理）
    <div className="ds-scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      {/* biome-ignore lint/a11y/useSemanticElements: 遮罩与焦点由本组件管，<dialog> 的 showModal 顶层渲染与 Esc 行为要另接，这里不需要 */}
      <div className="ds-palette" role="dialog" aria-modal="true" aria-label="搜索组件">
        <input
          ref={input}
          className="field bare ds-palette-input"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKey}
          placeholder="找组件：按钮、Combobox、.field…"
          role="combobox"
          aria-expanded="true"
          aria-controls="ds-palette-list"
          aria-activedescendant={items[active] ? `ds-pal-${active}` : undefined}
          aria-label="搜索组件"
        />
        <div
          className="ds-palette-list"
          id="ds-palette-list"
          // biome-ignore lint/a11y/useSemanticElements: 可搜索列表，焦点留在输入框（aria-activedescendant），换成 select 就不能边打边筛
          role="listbox"
          tabIndex={-1}
          ref={list}
          aria-label="组件"
        >
          {items.map(({ entry, doc }, i) => (
            <div
              key={entry.slug}
              id={`ds-pal-${i}`}
              data-i={i}
              // biome-ignore lint/a11y/useSemanticElements: listbox 的选项，不是 select 的 option
              role="option"
              tabIndex={-1}
              aria-selected={i === active}
              className="ds-palette-item"
              onMouseMove={() => setActive(i)}
              onClick={() => go(i)}
              onKeyDown={withImeGuard((e) => e.key === "Enter" && go(i))}
            >
              <b>{doc.title}</b>
              {entry.name !== doc.title ? <code>{entry.name}</code> : null}
              <span className="ds-muted">{entry.group.zh}</span>
            </div>
          ))}
          {items.length === 0 ? <p className="ds-muted ds-palette-empty">没有匹配的组件</p> : null}
        </div>
        <div className="ds-palette-foot">
          <kbd>↑</kbd>
          <kbd>↓</kbd> 选 <kbd>回车</kbd> 打开 <kbd>Esc</kbd> 关
        </div>
      </div>
    </div>
  );
}
