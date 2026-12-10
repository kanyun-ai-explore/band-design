/**
 * CommandPalette：命令搜索与快速执行面板。
 * 过滤、上下键高亮、Enter 执行、快捷键标注由 `@ui-sdk/react/command` 提供；
 * 模态弹窗模式下的焦点困住、归还与 IME 安全 Esc 由 `@ui-sdk/react/dialog` 提供。
 */
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandList,
} from "@ui-sdk/react/command";
import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from "@ui-sdk/react/dialog";
import { Search } from "lucide-react";
import { type ReactNode, useMemo } from "react";
import { Icon } from "../icon";
import "./command-palette.css";

export interface CommandPaletteItem {
  /** 命令唯一标识。 */
  id: string;
  /** 命令展示名称。 */
  label: string;
  /** 所属分组名（可选）。 */
  group?: string;
  /** 额外检索关键词。 */
  keywords?: string;
  /** 展示用快捷键文案（如 `⌘K`、`G P`）。 */
  shortcut?: string;
  /** 可选前置图标（16px `Icon`）。 */
  icon?: ReactNode;
  /** 禁用该命令。 */
  disabled?: boolean;
}

export interface CommandPaletteProps {
  /** 命令列表。 */
  items: readonly CommandPaletteItem[];
  /** 执行某条命令时回调。 */
  onSelect: (item: CommandPaletteItem) => void;
  /** 搜索框占位文案，默认「搜索命令或跳转…」。 */
  placeholder?: string;
  /** 无匹配结果时文案，默认「未找到匹配命令」。 */
  emptyText?: string;
  /** 以模态弹窗打开（传入 `open` 时按弹窗模式渲染；省略时作为内联面板直接渲染）。 */
  open?: boolean;
  /** 模态弹窗开关变化回调。 */
  onOpenChange?: (open: boolean) => void;
  /** 读屏标题，默认「命令面板」。 */
  title?: string;
  className?: string;
}

/**
 * 命令面板：基于 `@ui-sdk/react/command`（可选 `@ui-sdk/react/dialog` 模态承载）。
 */
export function CommandPalette({
  items,
  onSelect,
  placeholder = "搜索命令或跳转…",
  emptyText = "未找到匹配命令",
  open,
  onOpenChange,
  title = "命令面板",
  className,
}: CommandPaletteProps) {
  const itemMap = useMemo(() => new Map(items.map((it) => [it.id, it])), [items]);

  const groups = useMemo(() => {
    const map = new Map<string, CommandPaletteItem[]>();
    for (const item of items) {
      const key = item.group ?? "";
      const bucket = map.get(key);
      if (bucket) bucket.push(item);
      else map.set(key, [item]);
    }
    return Array.from(map.entries());
  }, [items]);

  const panel = (
    <Command
      autoHighlight
      loop
      className={className ? `band-cmdp ${className}` : "band-cmdp"}
      onAction={(val) => {
        const found = itemMap.get(val);
        if (!found) return;
        onSelect(found);
        if (open) onOpenChange?.(false);
      }}
    >
      <div className="band-cmdp-head">
        <Icon icon={Search} size={16} className="band-cmdp-search-icon" />
        <CommandInput
          className="band-cmdp-input"
          aria-label={title}
          placeholder={placeholder}
        />
      </div>
      <CommandEmpty className="band-cmdp-empty">{emptyText}</CommandEmpty>
      <CommandList className="band-cmdp-list">
        {groups.map(([groupName, groupItems]) =>
          groupName ? (
            <CommandGroup key={groupName} className="band-cmdp-group">
              <CommandGroupLabel className="band-cmdp-glabel">{groupName}</CommandGroupLabel>
              {groupItems.map((item) => (
                <CommandItem
                  key={item.id}
                  value={item.id}
                  keywords={item.keywords ? [item.label, item.keywords] : [item.label]}
                  disabled={item.disabled}
                  className="band-cmdp-item"
                >
                  <CommandItemIcon className="band-cmdp-icon">{item.icon}</CommandItemIcon>
                  <span className="band-cmdp-label">{item.label}</span>
                  {item.shortcut && <kbd className="band-cmdp-kbd">{item.shortcut}</kbd>}
                </CommandItem>
              ))}
            </CommandGroup>
          ) : (
            groupItems.map((item) => (
              <CommandItem
                key={item.id}
                value={item.id}
                keywords={item.keywords ? [item.label, item.keywords] : [item.label]}
                disabled={item.disabled}
                className="band-cmdp-item"
              >
                <CommandItemIcon className="band-cmdp-icon">{item.icon}</CommandItemIcon>
                <span className="band-cmdp-label">{item.label}</span>
                {item.shortcut && <kbd className="band-cmdp-kbd">{item.shortcut}</kbd>}
              </CommandItem>
            ))
          ),
        )}
      </CommandList>
    </Command>
  );

  if (open === undefined) return panel;

  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange?.(next)}>
      <DialogBackdrop className="band-cmdp-scrim" />
      <DialogContent className="band-cmdp-dialog" data-band-modal={open ? "" : undefined}>
        <DialogTitle className="sr-only">{title}</DialogTitle>
        {panel}
      </DialogContent>
    </Dialog>
  );
}
