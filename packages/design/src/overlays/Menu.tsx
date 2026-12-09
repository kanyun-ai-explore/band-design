import {
  Menu as UiMenu,
  MenuCheckboxItem as UiMenuCheckboxItem,
  MenuContent as UiMenuContent,
  MenuContextTrigger as UiMenuContextTrigger,
  MenuGroup as UiMenuGroup,
  MenuGroupLabel as UiMenuGroupLabel,
  MenuItem as UiMenuItem,
  MenuItemIndicator as UiMenuItemIndicator,
  MenuSeparator as UiMenuSeparator,
  MenuTrigger as UiMenuTrigger,
} from "@ui-sdk/react/menu";
import { Check, type LucideIcon } from "lucide-react";
import { type KeyboardEvent, type ReactElement, useState } from "react";
import { Icon } from "../icon";
/**
 * Menu：一个按钮弹出一列动作，数据驱动（给数组就行）。行为（方向键、首字母、Esc 归还焦点、点外关、Tab 关、
 * 输入法组字中的 Esc 不关）用 `@ui-sdk/react/menu` 的部件；不用它的 `items` 数据模式（关着也会注册全局快捷键）和
 * `presentation="auto"`（自带一套小屏判据，绕开 plugin-sdk 的 `NARROW_QUERY`）。
 */
import { withImeGuard } from "../ime";
import "./overlays.css";

export type MenuEntry =
  | {
      kind?: "item";
      id: string;
      label: string;
      onSelect: () => void;
      disabled?: boolean;
      /** 危险动作：字用 --bad；别放在第一项 */
      danger?: boolean;
      /**
       * 快捷键。单个字符时菜单开着按这个键（不分大小写、不带修饰键、输入法组字中不算）等于点这一项，不画键帽
       * （「⋯」菜单里不出快捷键提示），读屏从 `aria-keyshortcuts` 读到；
       * 多个字符（如 `⌘S`）只是提示、画成键帽，不绑按键。菜单关着时不响应，不注册全局快捷键。
       */
      shortcut?: string;
      /** 灰色的一行补充说明 */
      hint?: string;
      /** 由调用方按词表传入；至少三项动作且每项都有图标时才画。 */
      icon?: LucideIcon;
    }
  | {
      kind: "check";
      id: string;
      label: string;
      checked: boolean;
      onCheckedChange: (next: boolean) => void;
      disabled?: boolean;
      /** 选完关上菜单：几项里只能选一种（如显示方式）时用；缺省开着，方便连着勾几项 */
      closeOnSelect?: boolean;
      /** 灰色的一行补充说明（同普通项） */
      hint?: string;
    }
  | { kind: "separator" }
  | { kind: "group"; label: string; items: readonly MenuEntry[] };

export interface MenuProps {
  /** 菜单的无障碍名（也用于触发器没有文字时） */
  label: string;
  /** 触发器：一个 button 元素 */
  trigger: ReactElement;
  items: readonly MenuEntry[];
  /**
   * 缺省 bottom，放不下翻面
   * @default "bottom"
   */
  side?: "bottom" | "top";
  /**
   * 缺省 start：贴着触发它的元素弹出，左边对齐，右边放不下改右对齐
   * @default "start"
   */
  align?: "start" | "end";
  /** 受控：菜单开没开。不传由菜单自己管。 */
  open?: boolean;
  /** 菜单要开或关时调（点触发器、点外面、Esc、选了一项、按了快捷键）。 */
  onOpenChange?: (open: boolean) => void;
  /**
   * 右键区域：右键、触屏长按、Shift+F10 在这块上也弹同一份菜单，菜单贴着指针。给一个元素（通常是列表行里打开它的
   * 那个按钮），菜单把它画在触发器前面；它和触发器是兄弟，别把触发器放进它里面。
   */
  contextArea?: ReactElement;
  /**
   * 关上后焦点去哪：缺省回触发器。触发器不在 Tab 序里时（如 treegrid 行里的「⋯」，行自己管键盘）给出那一行，
   * 返回 null 时仍回触发器。
   */
  finalFocus?: () => HTMLElement | null | undefined;
}

/** 按单字符快捷键找一项：只找可点的普通项，分组里也找。 */
function byShortcut(
  entries: readonly MenuEntry[],
  key: string,
): (MenuEntry & { kind?: "item" }) | undefined {
  for (const e of entries) {
    if (e.kind === "group") {
      const hit = byShortcut(e.items, key);
      if (hit) return hit;
      continue;
    }
    if (e.kind !== undefined && e.kind !== "item") continue;
    if (e.disabled || !e.shortcut || [...e.shortcut].length !== 1) continue;
    if (e.shortcut.toLowerCase() === key.toLowerCase()) return e;
  }
  return undefined;
}

/** 同一层里有没有勾选项：有就整层都留出勾选位，没有的话文字顶到左边。 */
function hasCheck(entries: readonly MenuEntry[]): boolean {
  return entries.some((e) => e.kind === "check" || (e.kind === "group" && hasCheck(e.items)));
}

/** 各组算作同一个菜单；有勾选项或未显式配图标的动作项就不画图标。 */
function countIcons(entries: readonly MenuEntry[]): number {
  let count = 0;
  for (const entry of entries) {
    if (entry.kind === "separator") continue;
    if (entry.kind === "group") {
      const groupCount = countIcons(entry.items);
      if (groupCount < 0) return -1;
      count += groupCount;
    } else {
      if (entry.kind === "check" || !entry.icon) return -1;
      count++;
    }
  }
  return count;
}

/** 普通菜单和触屏操作单共用整组图标规则。 */
export function canShowMenuIcons(entries: readonly MenuEntry[]): boolean {
  return countIcons(entries) >= 3;
}

function Entries({
  entries,
  indent,
  showIcons,
}: {
  entries: readonly MenuEntry[];
  indent: boolean;
  showIcons: boolean;
}) {
  return (
    <>
      {entries.map((entry, i) => {
        if (entry.kind === "separator")
          // 分隔线不是焦点停靠点，ui-sdk 的 Separator 自带 role=separator
          // biome-ignore lint/suspicious/noArrayIndexKey: 分隔线没有 id，位置就是它的身份
          return <UiMenuSeparator key={`sep-${i}`} className="band-plugin-react-menu-sep" />;
        if (entry.kind === "group")
          return (
            // 分组没有 id，label 也不保证唯一（两组都叫「显示」时 key 重复、勾选状态串组）：位置就是它的身份
            // biome-ignore lint/suspicious/noArrayIndexKey: 同上
            <UiMenuGroup key={`group-${i}`} className="band-plugin-react-menu-group">
              <UiMenuGroupLabel className="band-plugin-react-menu-group-label">
                {entry.label}
              </UiMenuGroupLabel>
              <Entries entries={entry.items} indent={indent} showIcons={showIcons} />
            </UiMenuGroup>
          );
        const icon = showIcons && entry.kind !== "check" ? entry.icon : undefined;
        const cls = `band-plugin-react-menu-item${indent || icon ? " band-plugin-react-menu-has-check" : ""}${icon ? " band-plugin-react-menu-has-icon" : ""}`;
        if (entry.kind === "check")
          return (
            <UiMenuCheckboxItem
              key={entry.id}
              value={entry.id}
              label={entry.label}
              className={cls}
              checked={entry.checked}
              disabled={entry.disabled}
              closeOnSelect={entry.closeOnSelect}
              onCheckedChange={(next) => entry.onCheckedChange(next)}
            >
              <UiMenuItemIndicator keepMounted className="band-plugin-react-menu-check">
                <Icon icon={Check} />
              </UiMenuItemIndicator>
              <span className="band-plugin-react-menu-label">{entry.label}</span>
              {entry.hint ? (
                <span className="band-plugin-react-menu-hint">{entry.hint}</span>
              ) : null}
            </UiMenuCheckboxItem>
          );
        return (
          <UiMenuItem
            key={entry.id}
            value={entry.id}
            label={entry.label}
            className={cls}
            disabled={entry.disabled}
            destructive={entry.danger}
            // 单字符快捷键真能按（见 Menu 的 onKeyDown）：告诉读屏这一项的键，键帽本身读屏不念
            aria-keyshortcuts={
              entry.shortcut && [...entry.shortcut].length === 1
                ? entry.shortcut.toUpperCase()
                : undefined
            }
            // 返回值丢掉：返回 Promise 会让 ui-sdk 把这一项当「进行中」挂着、菜单不关
            onSelect={() => {
              entry.onSelect();
            }}
          >
            {icon ? (
              <span className="band-plugin-react-menu-check band-plugin-react-menu-icon">
                <Icon icon={icon} />
              </span>
            ) : indent ? (
              <span className="band-plugin-react-menu-check" />
            ) : null}
            <span className="band-plugin-react-menu-label">{entry.label}</span>
            {/* 单字符键不画键帽（「⋯」菜单里不出快捷键提示），按键照样能用、读屏从 aria-keyshortcuts 读到；
                多字符（⌘S）只是提示、不绑按键，照旧画 */}
            {entry.shortcut && [...entry.shortcut].length > 1 ? (
              <kbd className="band-plugin-react-menu-keys">{entry.shortcut}</kbd>
            ) : null}
            {entry.hint ? <span className="band-plugin-react-menu-hint">{entry.hint}</span> : null}
          </UiMenuItem>
        );
      })}
    </>
  );
}

/** 空的 idref 列表等于没写：浏览器取名字时跳过它，落到 aria-label（lint 认不出这种写法，所以走展开） */
const CLEAR_LABELLEDBY = { "aria-labelledby": "" };

export function Menu({
  label,
  trigger,
  items,
  side = "bottom",
  align = "start",
  open: openProp,
  onOpenChange,
  contextArea,
  finalFocus,
}: MenuProps) {
  const [inner, setInner] = useState(false);
  const open = openProp ?? inner;
  const setOpen = (next: boolean) => {
    setInner(next);
    onOpenChange?.(next);
  };
  const onKeyDown = withImeGuard((e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if ([...e.key].length !== 1 || e.key === " ") return;
    const hit = byShortcut(items, e.key);
    if (!hit) return;
    // 先拦下：别让 ui-sdk 的首字母跳转再挪一次高亮
    e.preventDefault();
    e.stopPropagation();
    setOpen(false);
    hit.onSelect();
  });
  return (
    <UiMenu open={open} onOpenChange={(next) => setOpen(next)}>
      {contextArea ? (
        <UiMenuContextTrigger render={contextArea as ReactElement<Record<string, unknown>>} />
      ) : null}
      <UiMenuTrigger render={trigger as ReactElement<Record<string, unknown>>} />
      <UiMenuContent
        onKeyDown={onKeyDown}
        aria-label={label}
        // ui-sdk 缺省拿触发器当菜单的名字（aria-labelledby 指过去），而 labelledby 比 aria-label 优先；
        // 这里的 label 才是菜单的名字，所以把它清空，让位给 aria-label
        {...CLEAR_LABELLEDBY}
        side={side}
        align={align}
        sideOffset={4}
        finalFocus={finalFocus}
        className="band-plugin-react-menu"
      >
        <Entries entries={items} indent={hasCheck(items)} showIcons={canShowMenuIcons(items)} />
      </UiMenuContent>
    </UiMenu>
  );
}
