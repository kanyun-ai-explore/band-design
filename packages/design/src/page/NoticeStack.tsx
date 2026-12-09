/**
 * NoticeStack：页头下的一条提醒带（工作台与应用页共用）。
 * 收起时一行：几条提醒、各自一句；点开每条一行，带一个动作。展开收起用 `Reveal`（有高度、收起即 inert）。
 * 按钮是展开 / 收起的开关：`aria-expanded` + `aria-controls` 指着列表，收起时焦点交回它。
 *
 * 琥珀（`--warn-soft` 底、`--warn` 字）是「需要你」的颜色，只给宿主装的界面用。
 * 受众过滤（插件诊断只给工坊管理员）由调用方做：这里只画传进来的条目。
 */
import { Bell, ChevronDown } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { Icon } from "../icon";
import { Reveal } from "../reveal/Reveal";
import "./page.css";

export interface NoticeItem {
  id: string;
  text: string;
  /** 补一句（灰字），比如为什么、影响到哪。 */
  note?: string;
  action?: { label: string; onClick: () => void };
}

export interface NoticeStackProps {
  items: readonly NoticeItem[];
  /** 受控展开；不给就自己记。 */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** 收起那一行的说法；缺省「N 条提醒：第一条 · 第二条」。 */
  summary?: ReactNode;
  className?: string;
}

export function NoticeStack({ items, open, onOpenChange, summary, className }: NoticeStackProps) {
  const [own, setOwn] = useState(false);
  const listId = useId();
  if (items.length === 0) {
    // 清空后复位：下一条提醒来时从收起开始
    if (own) setOwn(false);
    return null;
  }
  const expanded = open ?? own;
  const toggle = () => {
    const next = !expanded;
    if (open === undefined) setOwn(next);
    onOpenChange?.(next);
  };
  return (
    <section
      className={["band-notices", className ?? ""].filter(Boolean).join(" ")}
      aria-label="提醒"
    >
      <button
        type="button"
        className="band-notices-bar"
        aria-expanded={expanded}
        aria-controls={listId}
        onClick={toggle}
      >
        <Icon icon={Bell} />
        <span>{summary ?? `${items.length} 条提醒：${items.map((n) => n.text).join(" · ")}`}</span>
        <Icon icon={ChevronDown} className="band-notices-chev" />
      </button>
      <Reveal open={expanded} id={listId}>
        <ul className="band-notices-list">
          {items.map((n) => (
            <li key={n.id} className="band-notices-item">
              <span>
                {n.text}
                {n.note ? <small>{n.note}</small> : null}
              </span>
              {n.action ? (
                <button type="button" className="btn sm" onClick={n.action.onClick}>
                  {n.action.label}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
