import { Pagination, PaginationNext, PaginationPrevious } from "@ui-sdk/react/pagination";
import { ChevronDown, ChevronLeft, ChevronRight, History } from "lucide-react";
import type { KeyboardEvent } from "react";
import { Icon } from "../icon";
/**
 * VersionPager：一份产物的版本一步一版地翻（版本切换稿）。一组三件：
 * 「‹ v9 / 13 ›」夹着版本号的两颗箭头、最右一颗版本历史图标；看的不是最新时左边多一个「最新版本 v13」，点了回到最新。
 * 版本号只展示、不能点（一个地方一种行为）；只有一版时整组不画。聚焦在组里时 ← → 也能翻，界面上不写快捷键。
 *
 * 行为（上一页 / 下一页、到头 `aria-disabled` 但仍可聚焦，焦点不丢）用 `@ui-sdk/react/pagination`；样式归 Band Design。
 * 只认 props：哪一版、怎么切、版本历史开在哪，由调用方（项目页、产物页、详情弹窗）给。
 */
import { withImeGuard } from "../ime";
import { Tooltip } from "../overlays";
import "./version-pager.css";

export interface VersionPagerProps {
  /** 一共几版。不到两版整组不画。 */
  count: number;
  /** 正在看第几版：1 起，旧 → 新。 */
  index: number;
  /** 正在看的那一版写什么，如「v9」（写在「/ 13」前面）。 */
  label: string;
  /**
   * 版本号后面写不写「/ 一共几版」。版本号不按先后连着排时（导入的「新版本」、中间缺号）写了会对不上，
   * 调用方传 false，只写版本号，一共几版放悬停。
   * @default true
   */
  showCount?: boolean;
  /** 要看第几版（1 起）。 */
  onChange: (index: number) => void;
  /** 箭头悬停时那一版的说明，如「v12 · Rondo · 11-19」；不给只写「上一版」「下一版」。 */
  describe?: (index: number) => string;
  /** 正在看的不是最新：版本号画墨色，左边出「最新版本 …」，点了回到最新。 */
  latest?: { label: string; onSelect: () => void } | undefined;
  /** 版本历史图标被点了，交回这颗按钮当锚点；不给就不画这颗图标。 */
  onHistory?: ((anchor: HTMLElement) => void) | undefined;
  /**
   * 工具栏里的一格：版本号本身就是开版本历史的按钮，不另画历史图标；
   * 看的不是最新时版本号后面写「· 非最新」，不出左边那个「最新版本 …」（回到最新走历史列表或箭头）。
   * @default false
   */
  compact?: boolean;
  className?: string;
}

export function VersionPager(props: VersionPagerProps) {
  const {
    count,
    index,
    label,
    showCount = true,
    onChange,
    describe,
    latest,
    onHistory,
    compact = false,
    className,
  } = props;
  if (count < 2) return null;
  const page = Math.min(Math.max(index, 1), count);
  const go = (to: number) => {
    if (to >= 1 && to <= count && to !== page) onChange(to);
  };
  const tip = (to: number, step: string, none: string) => {
    if (to < 1 || to > count) return none;
    const d = describe?.(to);
    return d ? `${step} · ${d}` : step;
  };
  // 聚焦在组里（箭头、历史图标）时 ← → 翻；组字中（withImeGuard）、带修饰键的组合不接
  const onKeyDown = withImeGuard((e: KeyboardEvent<HTMLElement>) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(page - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(page + 1);
    }
  });
  return (
    <span
      className={["band-vpager", latest ? "is-old" : "", className ?? ""].filter(Boolean).join(" ")}
    >
      {latest && !compact && (
        // 「版本 v13」包一层：放不下的地方（手机上的弹窗页头）由宿主只留「最新」两个字，读屏名照旧是全句
        <button
          type="button"
          className="band-vpager-latest"
          aria-label={`最新版本 ${latest.label}`}
          onClick={latest.onSelect}
        >
          最新<span className="band-vpager-latest-rest">版本 {latest.label}</span>
        </button>
      )}
      <Pagination
        aria-label="版本"
        className="band-vpager-group"
        page={page}
        pageCount={count}
        onPageChange={(to) => go(to)}
        onKeyDown={onKeyDown}
      >
        <Tooltip label={tip(page - 1, "上一版", "没有更早的版本")}>
          <PaginationPrevious className="iconbtn band-vpager-step" aria-label="上一版">
            <Icon icon={ChevronLeft} size={16} />
          </PaginationPrevious>
        </Tooltip>
        {compact && onHistory ? (
          // 工具栏里：版本号就是开版本历史的按钮（替掉右边那颗历史图标）
          <Tooltip label="版本历史">
            <button
              type="button"
              className="band-vpager-num band-vpager-num-btn"
              aria-haspopup="dialog"
              aria-label={`${label}${latest ? "，非最新" : ""}，共 ${count} 个版本，打开版本历史`}
              onClick={(e) => onHistory(e.currentTarget)}
            >
              {label}
              {latest ? (
                <span className="band-vpager-stale"> · 非最新</span>
              ) : (
                showCount && <span className="band-vpager-of"> / {count}</span>
              )}
              <Icon icon={ChevronDown} size={16} className="band-vpager-caret" />
            </button>
          </Tooltip>
        ) : null}
        {/* 工具栏里版本号是按钮，读屏名换了不会念：箭头翻页后由这一格念出新的版本号 */}
        {compact && onHistory ? (
          <output className="sr-only" aria-live="polite">
            {label}
            {latest ? "，非最新" : ""}
          </output>
        ) : (
          /* 只展示：读屏在箭头翻页后念出新的版本号 */
          <output
            className="band-vpager-num"
            aria-live="polite"
            title={showCount ? undefined : `共 ${count} 个版本`}
          >
            {label}
            {/* 「/ 13」包一层：放不下的地方（手机上的弹窗页头）由宿主收掉，只留版本号；
                工具栏里没有「最新版本」按钮，看旧版时这里写「· 非最新」 */}
            {compact && latest ? (
              <span className="band-vpager-stale"> · 非最新</span>
            ) : (
              showCount && <span className="band-vpager-of"> / {count}</span>
            )}
          </output>
        )}
        <Tooltip label={tip(page + 1, "下一版", "已经是最后一版")}>
          <PaginationNext className="iconbtn band-vpager-step" aria-label="下一版">
            <Icon icon={ChevronRight} size={16} />
          </PaginationNext>
        </Tooltip>
        {onHistory && !compact && (
          <Tooltip label="版本历史">
            <button
              type="button"
              className="iconbtn band-vpager-history"
              aria-label="版本历史"
              aria-haspopup="dialog"
              onClick={(e) => onHistory(e.currentTarget)}
            >
              <Icon icon={History} size={16} />
            </button>
          </Tooltip>
        )}
      </Pagination>
    </span>
  );
}
