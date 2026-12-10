/**
 * NavMenu：顶栏分级导航菜单。
 * 悬停意图延迟、键盘方向键漫游、Esc 收起与面板切换由 `@ui-sdk/react/navigation-menu` 提供；
 * 样式遵循 Band Design：零内嵌套框，仅浮层最外层一圈极淡描边与阴影。
 */
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@ui-sdk/react/navigation-menu";
import { ChevronDown } from "lucide-react";
import { Icon } from "../icon";
import "./nav-menu.css";

export interface NavMenuLinkItem {
  label: string;
  href: string;
  description?: string;
  onSelect?: () => void;
}

export interface NavMenuEntry {
  /** 条目唯一标识。 */
  id: string;
  /** 顶栏展示文案。 */
  label: string;
  /** 无子面板时的直达链接。 */
  href?: string;
  /** 直达点击回调。 */
  onSelect?: () => void;
  /** 有子链接时展开下拉导航面板。 */
  links?: readonly NavMenuLinkItem[];
}

export interface NavMenuProps {
  /** 顶栏导航条目。 */
  items: readonly NavMenuEntry[];
  /** 读屏导航名，默认「主导航」。 */
  ariaLabel?: string;
  className?: string;
}

/** 顶栏分级导航菜单（基于 `@ui-sdk/react/navigation-menu`）。 */
export function NavMenu({
  items,
  ariaLabel = "主导航",
  className,
}: NavMenuProps) {
  return (
    <NavigationMenu
      aria-label={ariaLabel}
      className={className ? `band-nmenu ${className}` : "band-nmenu"}
    >
      <NavigationMenuList className="band-nmenu-list">
        {items.map((item) => {
          const hasPanel = Boolean(item.links && item.links.length > 0);
          return (
            <NavigationMenuItem key={item.id} value={item.id} className="band-nmenu-item">
              {hasPanel && item.links ? (
                <>
                  <NavigationMenuTrigger className="band-nmenu-trigger">
                    <span>{item.label}</span>
                    <Icon icon={ChevronDown} size={16} className="band-nmenu-chev" />
                  </NavigationMenuTrigger>
                  <NavigationMenuContent className="band-nmenu-content">
                    <ul className="band-nmenu-links">
                      {item.links.map((link) => (
                        <li key={link.label}>
                          <NavigationMenuLink
                            href={link.href}
                            className="band-nmenu-link"
                            onClick={(e) => {
                              if (link.onSelect) {
                                e.preventDefault();
                                link.onSelect();
                              }
                            }}
                          >
                            <span className="band-nmenu-ltitle">{link.label}</span>
                            {link.description && (
                              <span className="band-nmenu-ldesc">{link.description}</span>
                            )}
                          </NavigationMenuLink>
                        </li>
                      ))}
                    </ul>
                  </NavigationMenuContent>
                </>
              ) : (
                <NavigationMenuLink
                  href={item.href ?? "#"}
                  className="band-nmenu-top-link"
                  onClick={(e) => {
                    if (item.onSelect) {
                      e.preventDefault();
                      item.onSelect();
                    }
                  }}
                >
                  {item.label}
                </NavigationMenuLink>
              )}
            </NavigationMenuItem>
          );
        })}
      </NavigationMenuList>
    </NavigationMenu>
  );
}
