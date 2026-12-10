import { ChevronRight } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { Icon } from "../icon";
import { Reveal } from "../reveal/Reveal";
import "./accordion.css";

export interface AccordionItem {
  id: string;
  /** 分节标题。 */
  title: ReactNode;
  /** 右侧补充短注（如条数或状态说明）。 */
  meta?: ReactNode;
  /** 展开后展示的正文内容。 */
  content: ReactNode;
  disabled?: boolean;
}

export interface AccordionProps {
  items: readonly AccordionItem[];
  /** 是否允许同时展开多项，默认 false（手风琴互斥）。 */
  multiple?: boolean;
  /** 默认展开的条目 id 列表。 */
  defaultOpenIds?: readonly string[];
  /** 受控展开条目 id 列表。 */
  openIds?: readonly string[];
  onOpenIdsChange?: (ids: string[]) => void;
  className?: string;
}

/**
 * Accordion：手风琴折叠组。
 * 用于常见问题、参数分组或长说明的分节收起；无外框、无分隔线，展开过渡复用 `Reveal`（收起时自动 `inert`）。
 */
export function Accordion({
  items,
  multiple = false,
  defaultOpenIds,
  openIds,
  onOpenIdsChange,
  className,
}: AccordionProps) {
  const uid = useId();
  const [ownIds, setOwnIds] = useState<string[]>(() =>
    defaultOpenIds ? [...defaultOpenIds] : [],
  );
  const current = openIds ?? ownIds;

  if (items.length === 0) return null;

  const toggle = (id: string) => {
    const isOpen = current.includes(id);
    const next = isOpen
      ? current.filter((x) => x !== id)
      : multiple
        ? [...current, id]
        : [id];
    if (openIds === undefined) setOwnIds(next);
    onOpenIdsChange?.(next);
  };

  return (
    <div className={`band-acc${className ? ` ${className}` : ""}`}>
      {items.map((item) => {
        const open = current.includes(item.id);
        const panelId = `${uid}-${item.id}`;
        return (
          <div key={item.id} className="band-acc-item">
            <button
              type="button"
              className="band-acc-trigger"
              aria-expanded={open}
              aria-controls={panelId}
              disabled={item.disabled}
              onClick={() => toggle(item.id)}
            >
              <Icon icon={ChevronRight} size={16} className="band-acc-chev" />
              <span className="band-acc-title">{item.title}</span>
              {item.meta && <span className="band-acc-meta">{item.meta}</span>}
            </button>
            <Reveal open={open} id={panelId}>
              <div className="band-acc-panel">{item.content}</div>
            </Reveal>
          </div>
        );
      })}
    </div>
  );
}
