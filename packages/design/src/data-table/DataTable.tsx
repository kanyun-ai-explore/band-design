/**
 * DataTable：可排序、可多选的结构化数据表。
 * 视觉直接复用 Band Design 原生 `.tbl-wrap` / `table.tbl`、`.checkbox` 与 `EmptyValue`；
 * 支持列排序（`aria-sort`）、行多选与全选、等宽右对齐数值列。
 */
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { EmptyValue } from "../empty-value/EmptyValue";
import { Icon } from "../icon";
import "./data-table.css";

export interface DataTableColumn<T> {
  /** 列唯一键。 */
  key: string;
  /** 表头文案。 */
  header: string;
  /** 单元格渲染器；返回 `null` 或 `undefined` 时自动显示 `EmptyValue`。 */
  cell: (row: T) => ReactNode;
  /** 开启列排序，并提供用于比较的原始值（字符串或数字）。 */
  sortValue?: (row: T) => string | number | null | undefined;
  /** 水平对齐：`start`（默认）或 `end`（数值列自动等宽右对齐）。 */
  align?: "start" | "end";
  /** 使用等宽字体展示。 */
  mono?: boolean;
}

export interface DataTableProps<T> {
  /** 列定义。 */
  columns: readonly DataTableColumn<T>[];
  /** 数据行数组。 */
  rows: readonly T[];
  /** 提取每行的唯一键。 */
  getRowKey: (row: T) => string;
  /** 读屏表格标题。 */
  caption?: string;
  /** 启用行勾选时的已选行 key 列表。 */
  selectedKeys?: readonly string[];
  /** 行勾选变化回调；传入时自动显示首列多选框。 */
  onSelectedKeysChange?: (keys: string[]) => void;
  /** 点击某一行时回调。 */
  onRowClick?: (row: T) => void;
  /** 无数据时的提示文案，默认「暂无数据」。 */
  emptyText?: string;
  className?: string;
}

type SortState = { key: string; dir: "asc" | "desc" } | null;

/** 结构化数据表：在 Band Design 原生 `table.tbl` 上提供列排序、行多选与空值占位。 */
export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
  selectedKeys,
  onSelectedKeysChange,
  onRowClick,
  emptyText = "暂无数据",
  className,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState>(null);

  const selectable = Boolean(onSelectedKeysChange);
  const selectedSet = useMemo(() => new Set(selectedKeys ?? []), [selectedKeys]);

  const sortedRows = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortValue) return rows;
    const getVal = col.sortValue;
    return [...rows].sort((a, b) => {
      const av = getVal(a);
      const bv = getVal(b);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      const cmp =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv), "zh-CN");
      return sort.dir === "asc" ? cmp : -cmp;
    });
  }, [columns, rows, sort]);

  const allKeys = useMemo(() => sortedRows.map(getRowKey), [sortedRows, getRowKey]);
  const allSelected = selectable && allKeys.length > 0 && allKeys.every((k) => selectedSet.has(k));

  const cycleSort = (key: string) => {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: "asc" };
      if (prev.dir === "asc") return { key, dir: "desc" };
      return null;
    });
  };

  const toggleAll = (checked: boolean) => {
    onSelectedKeysChange?.(checked ? allKeys : []);
  };

  const toggleOne = (key: string, checked: boolean) => {
    const next = new Set(selectedSet);
    if (checked) next.add(key);
    else next.delete(key);
    onSelectedKeysChange?.(Array.from(next));
  };

  return (
    <div className={className ? `tbl-wrap band-dtbl-wrap ${className}` : "tbl-wrap band-dtbl-wrap"}>
      <table className="tbl">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {selectable && (
              <th className="band-dtbl-check-col" scope="col">
                <input
                  type="checkbox"
                  className="checkbox"
                  aria-label="全选当前列表"
                  checked={allSelected}
                  onChange={(e) => toggleAll(e.target.checked)}
                />
              </th>
            )}
            {columns.map((col) => {
              const activeDir = sort?.key === col.key ? sort.dir : null;
              const ariaSort =
                activeDir === "asc" ? "ascending" : activeDir === "desc" ? "descending" : undefined;
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={ariaSort}
                  className="band-dtbl-cell"
                  data-align={col.align}
                >
                  {col.sortValue ? (
                    <button
                      type="button"
                      className="band-dtbl-sort"
                      data-active={activeDir ? "" : undefined}
                      onClick={() => cycleSort(col.key)}
                    >
                      <span>{col.header}</span>
                      <Icon
                        icon={activeDir === "asc" ? ArrowUp : activeDir === "desc" ? ArrowDown : ArrowUpDown}
                        size={16}
                        className="band-dtbl-sort-icon"
                      />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sortedRows.length === 0 ? (
            <tr>
              <td colSpan={columns.length + (selectable ? 1 : 0)} className="band-dtbl-empty">
                {emptyText}
              </td>
            </tr>
          ) : (
            sortedRows.map((row) => {
              const key = getRowKey(row);
              const isSelected = selectedSet.has(key);
              return (
                <tr
                  key={key}
                  className="band-dtbl-row"
                  data-selected={isSelected ? "" : undefined}
                  data-clickable={onRowClick ? "" : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {selectable && (
                    <td
                      className="band-dtbl-check-col"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        className="checkbox"
                        aria-label={`选择行 ${key}`}
                        checked={isSelected}
                        onChange={(e) => toggleOne(key, e.target.checked)}
                      />
                    </td>
                  )}
                  {columns.map((col) => {
                    const content = col.cell(row);
                    return (
                      <td
                        key={col.key}
                        className="band-dtbl-cell"
                        data-align={col.align}
                        data-mono={col.mono ? "" : undefined}
                      >
                        {content ?? <EmptyValue />}
                      </td>
                    );
                  })}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
