import type { LucideIcon } from "lucide-react";
import { useId } from "react";
import { Icon } from "./icon";
import "./user-menu-item.css";

interface UserMenuItemContent {
  icon: LucideIcon;
  label: string;
  className?: string | undefined;
  /** 行尾说明或时刻。 */
  trail?: string | undefined;
  /** 只标示已由调用方绑定的快捷键，不注册按键。 */
  keys?: { label: string; shortcut: string } | undefined;
  /** 有新内容时，用这段文字描述蓝点的含义。 */
  dot?: string | undefined;
  /** 宿主已有的点击事件名。 */
  "data-band-action"?: string | undefined;
}

export type UserMenuItemProps = UserMenuItemContent &
  ({ href: string; onSelect?: (() => void) | undefined } | { href?: never; onSelect: () => void });

/** 个人菜单的一行；保留原生按钮或链接行为，开合与焦点由菜单外框管理。 */
export function UserMenuItem({
  icon,
  label,
  className,
  trail,
  keys,
  dot,
  href,
  onSelect,
  "data-band-action": action,
}: UserMenuItemProps) {
  const id = useId();
  const trailId = `${id}-trail`;
  const dotId = `${id}-dot`;
  const props = {
    className: `btn ghost band-user-menu-item${className ? ` ${className}` : ""}`,
    "data-band-action": action,
    "aria-label": label,
    "aria-describedby": [trail && trailId, dot && dotId].filter(Boolean).join(" ") || undefined,
    "aria-keyshortcuts": keys?.shortcut,
    onClick: onSelect,
  };
  const content = (
    <>
      <Icon icon={icon} />
      <span className="band-user-menu-label">{label}</span>
      {trail ? (
        <span id={trailId} className="band-user-menu-trail">
          {trail}
        </span>
      ) : null}
      {keys ? (
        <span className="band-user-menu-keys" aria-hidden="true">
          <kbd>{keys.label}</kbd>
        </span>
      ) : null}
      {dot ? (
        <>
          <span className="band-user-menu-dot" aria-hidden="true" />
          <span className="sr-only" id={dotId}>
            {dot}
          </span>
        </>
      ) : null}
    </>
  );
  return href !== undefined ? (
    <a href={href} {...props}>
      {content}
    </a>
  ) : (
    <button type="button" {...props}>
      {content}
    </button>
  );
}
