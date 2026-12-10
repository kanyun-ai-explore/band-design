/**
 * Accordion：手风琴折叠组。
 * 行为（单/多项展开、Enter / Space 开关、`aria-controls`、`aria-expanded` 与标题语义）由 `@ui-sdk/react/accordion` 提供；
 * 样式遵循 Band Design shape.md：无外框、无行间分隔线。
 */
import {
  Accordion as UiAccordion,
  AccordionHeader,
  AccordionItem as UiAccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/react/accordion";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Icon } from "../icon";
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
 * Accordion：手风琴折叠组（基于 `@ui-sdk/react/accordion`）。
 */
export function Accordion({
  items,
  multiple = false,
  defaultOpenIds,
  openIds,
  onOpenIdsChange,
  className,
}: AccordionProps) {
  if (items.length === 0) return null;

  return (
    <UiAccordion
      multiple={multiple}
      value={openIds ? [...openIds] : undefined}
      defaultValue={openIds === undefined ? (defaultOpenIds ? [...defaultOpenIds] : []) : undefined}
      onValueChange={(next) => onOpenIdsChange?.(next)}
      className={className ? `band-acc ${className}` : "band-acc"}
    >
      {items.map((item) => (
        <UiAccordionItem
          key={item.id}
          value={item.id}
          disabled={item.disabled}
          className="band-acc-item"
        >
          <AccordionHeader className="band-acc-head">
            <AccordionTrigger className="band-acc-trigger">
              <Icon icon={ChevronRight} size={16} className="band-acc-chev" />
              <span className="band-acc-title">{item.title}</span>
              {item.meta && <span className="band-acc-meta">{item.meta}</span>}
            </AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel className="band-acc-panel">{item.content}</AccordionPanel>
        </UiAccordionItem>
      ))}
    </UiAccordion>
  );
}
