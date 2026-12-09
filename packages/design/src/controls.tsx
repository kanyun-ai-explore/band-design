import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItemText,
  AutocompleteList,
} from "@ui-sdk/react/autocomplete";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/react/collapsible";
import {
  ComboboxCreate,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItemText,
  Combobox as UiCombobox,
  ComboboxContent as UiComboboxContent,
  ComboboxItem as UiComboboxItem,
  createComboboxController,
} from "@ui-sdk/react/combobox";
import type { InputHTMLAttributes, KeyboardEvent } from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
/**
 * 输入类控件：Combobox、TagInput、FilterMenu。
 * `Combobox`（可搜索多选）、`TagInput`（数组值）、`FilterMenu`（分组筛选）。三个都受控：值由调用方给，
 * 改动经 `onChange` 回去；搜索词、展开与否这类只影响本控件外观的状态留在里面。
 *
 * 样式在 controls.css，随本包注入（类名 `band-plugin-react-*`，颜色只用 Band Design token）。组合输入的圈归容器：
 * 容器挂 Band Design 的 `.field-host`，里面的输入写 `.field.bare`（最多一圈边框）。
 * 三个控件都不做过渡，减少动态效果时本来就不动。
 *
 * 键盘：一律经 `withImeGuard`——组字中的回车、Esc、方向键归输入法，不能当成选中与关闭。
 * 自由输入模式的键盘处理在 ui-sdk 里，改在输入框的捕获阶段用 `imeOwns` 拦：归输入法的键不往下传。
 */
import { imeOwns, withImeGuard } from "./ime";
import "./controls.css";

/** 下拉里的一项。`group` 相同的排在一段，段的顺序按它第一次出现的顺序。 */
export interface ComboboxItem {
  value: string;
  label: string;
  group?: string;
  /** 行尾的补充说明（部门、类型），用等宽字体。 */
  meta?: string;
  /** label 之外用来搜索的文字（部门、拼音备注），不进占位提示。 */
  keywords?: string;
}

/** 一段候选（「成员」「产物」……）：组标题不是可选项，读屏只念选项。 */
interface ComboSection {
  title: string | null;
  items: ComboboxItem[];
}

/**
 * 按 `group` 分段，段的顺序按这个组第一次出现的顺序（不看 `items` 里同组是否相邻：调用方按两个来源拼
 * `items` 时同组容易不相邻，相邻合并会出两段同名的，React 的 key 也跟着撞）。没有 `group` 的自成一段，
 * 排第几就看它第一项的位置。
 */
function sectionsOf(items: readonly ComboboxItem[]): ComboSection[] {
  const byTitle = new Map<string | null, ComboboxItem[]>();
  for (const item of items) {
    const title = item.group ?? null;
    const bucket = byTitle.get(title);
    if (bucket) bucket.push(item);
    else byTitle.set(title, [item]);
  }
  return [...byTitle].map(([title, list]) => ({ title, items: list }));
}

/** 按查询过滤候选（label / meta / keywords 里含查询，不分大小写），按显示顺序。纯函数，不读闭包。 */
function filterCandidates(pool: readonly ComboboxItem[], text: string): ComboboxItem[] {
  const t = text.trim().toLowerCase();
  return sectionsOf(pool)
    .flatMap((sec) => sec.items)
    .filter(
      (it) =>
        t === "" ||
        [it.label, it.meta ?? "", it.keywords ?? ""].some((x) => x.toLowerCase().includes(t)),
    );
}

/** 候选在取时列表里那一行的字。 */
const COMBO_LOADING_TEXT = "加载中…";

export interface ComboboxProps {
  /** 输入框的无障碍名，也是空结果那句「没有匹配的<label>」里的名字。 */
  label: string;
  items: readonly ComboboxItem[];
  /** 受控：已选的值，按选中的先后。 */
  value: readonly string[];
  onChange(next: readonly string[]): void;
  /**
   * 多选：回车与空格切换选中、列表不关；单选：回车选中并关闭。
   * @default false
   */
  multiple?: boolean;
  placeholder?: string;
  /** 空结果那一行的整句，缺省「没有匹配的<label>」。 */
  emptyText?: string;
  /**
   * 查询非空、且没有名字正好相同的候选时，列表末尾多一行「新建」。选中它时把这句查询交回调用方
   * （建完由调用方把新值放进 `value`）。
   */
  onCreate?(name: string): void;
  /** 「新建」那行的写法，缺省「新建「<查询>」」。 */
  createLabel?(name: string): string;
  /** @default false */
  disabled?: boolean;
  /**
   * 候选正在取（调用方边搜边取时）：列表里画一行「加载中…」，已有的候选照常显示，空结果那句不说。
   * 只是显示状态：控件不取数，候选仍由调用方给。
   * @default false
   */
  loading?: boolean;
  /** 候选取失败：列表里画这一句（写明原因与怎么办），已有的候选照常显示，空结果那句不说。同时 `loading` 时先说失败。 */
  error?: string;
  /**
   * 自由输入（只用于单选，`multiple` 时忽略）：输入框里的字就是值，候选只是建议。每敲一个字就经
   * `onChange([文字])` 交回；选中候选把它的 `value` 写进框里；没用方向键或鼠标挪到某个候选时回车保留原文，
   * 不会被首个候选顶替。值不画成 chip、不出「没有匹配的」与「新建」行（`emptyText`、`onCreate`、`createLabel`
   * 在这个模式下不用）。输入框空着时 `value` 是 `[]`。
   */
  allowCustom?: boolean;
  /** 只用于自由输入：显式选中候选时调用此函数，`onChange` 只接收未确认的输入。 */
  onSuggestionSelect?(value: string): void;
  /**
   * 透传给输入框的少数原生属性（`label` 之外的 id、长度上限与校验关联），读屏名仍是 `label`。
   * 调用方在外面自画可见的 `<label htmlFor>` 时靠 `id` 关联。只在 `allowCustom` 下有效（`multiple` 时 `allowCustom` 被忽略，`inputProps` 一并无效），运行时只取这四个键，别的键不落到输入框。
   */
  inputProps?: ComboboxInputProps;
  /**
   * 候选一出现（`items` 从无到有或换了一批）就展开列表，不等聚焦。给「填完 key 就想看到可选项」的场景，
   * 只在 `allowCustom` 下有效；焦点进了别的控件时收起，不留一个没人管的下拉。
   */
  autoOpen?: boolean;
}

/** `inputProps` 允许的原生属性：只放不改变控件语义的几项。 */
export type ComboboxInputProps = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  "id" | "maxLength" | "aria-invalid" | "aria-describedby"
>;

/**
 * 可搜索的单选 / 多选（样张 §2「Combobox」）。键盘：↑↓ 移动、回车选中、「空格」在多选里切换选中、
 * Esc 关闭、输入过滤；退格在空输入时删掉最后一个已选。
 *
 * 空格只在查询为空时切换选中：查询里带了字时空格照常输入，否则「Wang Min」这种名字搜不了
 * （样张只演示了空查询下的多选，这一点按能打字优先定）。
 */
function ChoiceCombobox({
  label,
  items,
  value,
  onChange,
  multiple = false,
  placeholder,
  emptyText,
  onCreate,
  createLabel,
  disabled = false,
  loading = false,
  error,
}: ComboboxProps) {
  // 分工：`@ui-sdk/react/combobox` 管方向键与悬停高亮、过滤与分组显隐、aria 关系、顶层定位翻面、点外关；
  // Band 自己管：展开时机（聚焦与点击即开）、选完清空查询（内核缺省写成选项文字）、已选画成 chip 并从候选里去掉、
  // 失焦与 Esc 不动打了一半的字、回车 / 空格 / Esc 的收尾（见 onComboKeyCapture）、空结果一行与「新建」行的文案。
  const [query, setQueryState] = useState("");
  const [open, setOpenState] = useState(false);
  // 键盘处理在同一拍里连着跑（聚焦、输入、回车），闭包里的 state 还是上一拍的：判断用 ref，画面用 state
  const openRef = useRef(false);
  const queryRef = useRef("");
  const setOpen = (next: boolean) => {
    openRef.current = next;
    // 关了就忘掉记住的高亮：重新打开后第一拍回车不能沿用上一次会话的那一项
    if (!next) highlighted.current = undefined;
    setOpenState(next);
  };
  const setQuery = (next: string) => {
    queryRef.current = next;
    setQueryState(next);
  };
  // 经内核自己的打开路径开（聚焦、点击），它才会在开时高亮第一项
  const ctl = useMemo(() => createComboboxController<string, boolean>(), []);
  // 下拉对着整个组合框定位（宽度同它），不是只对着里面的输入框
  const [field, setField] = useState<HTMLDivElement | null>(null);
  /**
   * ui-sdk 报出来的当前高亮项：空格切换要用它（ui-sdk 的空格是输入一个字符）。
   * `undefined` = 还没报（刚聚焦、刚改了查询，高亮要等一拍落定）；`null` = 高亮在「新建」行上。
   */
  const highlighted = useRef<string | null | undefined>(undefined);

  const q = query.trim();
  /** 还没选的候选（已选的画成 chip，不在列表里）。 */
  const pool = useMemo(() => items.filter((it) => !value.includes(it.value)), [items, value]);
  /** 按查询过滤后的候选，按显示顺序（键盘处理里取别的查询时用）。 */
  const candidates = (text: string) => filterCandidates(pool, text);
  // 交给内核的就是已筛过的：被滤掉的行不进 DOM，内核的高亮（与 aria-activedescendant）只会落在看得见的行上
  const shown = useMemo(() => sectionsOf(filterCandidates(pool, q)), [pool, q]);
  const exact = q !== "" && items.some((it) => it.label === q);
  const canCreate = onCreate !== undefined && q !== "" && !exact;

  function pick(v: string) {
    if (multiple) {
      if (!value.includes(v)) onChange([...value, v]);
    } else {
      onChange([v]);
      setOpen(false);
    }
    setQuery("");
  }

  function remove(v: string) {
    onChange(value.filter((x) => x !== v));
    field?.querySelector("input")?.focus();
  }

  /**
   * 回车与空格在捕获阶段自己处理，内核的监听收不到：它的「选中」要等高亮落定（异步一拍）才认，
   * 同一拍里聚焦再回车、或高亮项正被重排时会落空，也不会按本控件「选完清空查询、单选关列表」的写法收尾。
   * 高亮项用内核报出来的（方向键移动、悬停都算）；还没落定就取第一个候选。
   */
  const onComboKeyCapture = withImeGuard((e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      // 列表开着时回车归这个控件：没有可选项也吃掉，别让它隐式提交外面包着的表单
      // （和 plugin-sdk 的 imeOwns 拦 Safari 补发回车是同一个理由）。列表关着就是普通输入框，回车照常交出去。
      if (!openRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      const text = queryRef.current.trim();
      const list = candidates(text);
      const hl = highlighted.current;
      // 高亮在「新建」行上（内核报 null）、且这一行真在：回车新建；高亮项不在当前过滤结果里（陈旧）就不信它
      const onCreateRow = hl === null && canCreate;
      const target = onCreateRow
        ? undefined
        : typeof hl === "string" && list.some((c) => c.value === hl)
          ? hl
          : list[0]?.value;
      if (target !== undefined) pick(target);
      else if (onCreate !== undefined && text !== "" && !items.some((it) => it.label === text)) {
        onCreate(text);
        setQuery("");
        if (!multiple) setOpen(false);
      }
      return;
    }
    if (e.key === " " && multiple && openRef.current && queryRef.current === "") {
      // 查询为空时空格切换选中；查询里有字时让空格照常输入
      const list = candidates("");
      const hl = highlighted.current;
      const v = typeof hl === "string" && list.some((c) => c.value === hl) ? hl : list[0]?.value;
      if (v === undefined) return;
      e.preventDefault();
      e.stopPropagation();
      pick(v);
    }
  });

  const onComboKey = withImeGuard((e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape" && openRef.current) {
      // 列表开着时 Esc 只管关它，不再往外冒（外面的弹层不跟着关）；关着时交出去
      // 内核的 Esc 监听在文档上，这里拦下就收不到，所以关闭自己做
      e.stopPropagation();
      setOpen(false);
      return;
    }
    if (e.key === "Backspace" && !multiple && query === "" && value.length > 0) {
      // 单选：ui-sdk 的退格只管多选；输入框空着时退格删掉那颗已选（样张 §2）
      const last = value[value.length - 1];
      if (last !== undefined) {
        e.preventDefault();
        remove(last);
      }
    }
  });

  /**
   * 已选的 chip：在 `items` 里找得到的用它的 `label`；找不到的（`onCreate` 建出来、调用方只往 `value` 里放
   * 了名字）就用值本身当名字，不能静默丢掉——否则新建在界面上看不出任何变化。
   */
  const selected = value.map((v) => ({
    value: v,
    label: items.find((it) => it.value === v)?.label ?? v,
  }));

  /** 列表里加载 / 失败那一行的字：失败压过加载（重试中的失败说明还在，直到调用方清掉 `error`）。 */
  const state = error ? error : loading ? COMBO_LOADING_TEXT : "";

  const common = {
    open,
    onOpenChange: (next: boolean) => setOpen(next),
    query,
    // 查询只在打字时跟着变；选完清空（ui-sdk 缺省是写成选项文字），失焦、Esc、点外不动打了一半的字
    onQueryChange: (next: string, details: { reason: string }) => {
      if (details.reason === "input-change") {
        setQuery(next);
        // 查询变了，旧的高亮项可能已被滤掉；等内核重新报
        highlighted.current = undefined;
      } else if (details.reason === "item-press" || details.reason === "clear-press") setQuery("");
    },
    itemToLabel: (v: string) => items.find((it) => it.value === v)?.label ?? v,
    controller: ctl,
    autoHighlight: "always" as const,
    disabled,
    onHighlight: (v: string | null) => {
      highlighted.current = v;
    },
  };
  const parts = (
    <>
      <div className="band-plugin-react-combo-field field-host" ref={setField}>
        <ComboboxInput
          className="field bare"
          aria-label={label}
          autoComplete="off"
          placeholder={placeholder ?? label}
          onFocus={() => ctl.setOpen(true, { reason: "trigger-press" })}
          // 选完（单选会关列表）或 Esc 关掉之后焦点还在输入框上，再点它不会触发 focus：
          // 这里补一次展开，不然要把焦点挪开再点回来才能继续选
          onClick={() => ctl.setOpen(true, { reason: "trigger-press" })}
          onBlur={() => setOpen(false)}
          onKeyDownCapture={onComboKeyCapture}
          onKeyDown={onComboKey}
        />
      </div>
      {open && (
        <UiComboboxContent
          anchor={field}
          sideOffset={6}
          aria-label={label}
          aria-busy={loading && !error ? true : undefined}
          className="band-plugin-react-combo-pop"
        >
          {shown.map((section) => {
            const rows = section.items.map((it) => (
              <UiComboboxItem
                key={it.value}
                value={it.value}
                label={it.label}
                keywords={[it.meta ?? "", it.keywords ?? ""].filter((k) => k !== "")}
                className="band-plugin-react-combo-opt"
              >
                <ComboboxItemText className="band-plugin-react-combo-label" />
                {it.meta !== undefined && (
                  <span className="band-plugin-react-combo-meta">{it.meta}</span>
                )}
              </UiComboboxItem>
            ));
            return section.title === null ? (
              <div key="\u0000" className="band-plugin-react-combo-section">
                {rows}
              </div>
            ) : (
              <ComboboxGroup key={section.title} className="band-plugin-react-combo-section">
                <ComboboxGroupLabel className="band-plugin-react-combo-group">
                  {section.title}
                </ComboboxGroupLabel>
                {rows}
              </ComboboxGroup>
            );
          })}
          {/*
            空结果一行说明，和「新建」行可以同时出现（样张 §2：没有候选时先说没有，再说能新建）。
            只在真搜过（`q` 非空）时说「没有匹配的」：多选把候选全选走时也走到这里，那时没搜过，
            再写「没有匹配的」是误导——那种情况什么都不说，已选的 chip 在上面。
          */}
          {q !== "" && shown.length === 0 && !loading && !error && (
            // 自己画而不用内核的 Empty 部件：它的文字要等一拍才写进去，同一拍里读不到
            <div className="band-plugin-react-combo-empty">{emptyText ?? `没有匹配的${label}`}</div>
          )}
          {state !== "" && (
            <div
              className="band-plugin-react-combo-state"
              role="presentation"
              {...(error ? { "data-err": "" } : {})}
            >
              {state}
            </div>
          )}
          {canCreate && (
            <ComboboxCreate
              className="band-plugin-react-combo-opt"
              onCreate={(name) => {
                onCreate?.(name);
              }}
            >
              <span className="band-plugin-react-combo-plus" aria-hidden="true">
                +
              </span>
              <span className="band-plugin-react-combo-label">
                {createLabel ? createLabel(q) : `新建「${q}」`}
              </span>
            </ComboboxCreate>
          )}
        </UiComboboxContent>
      )}
    </>
  );

  return (
    <div className="band-plugin-react-combo">
      {/*
        读屏播报：状态行在列表里，焦点留在输入框读不到它，所以另放一块 live 区域（一直挂着，后写进去的字才会被念）。
        只在列表开着时有字：关着时状态变化不打扰，打开时列表里的那一行与这里一起出现。
      */}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {open ? state : ""}
      </span>
      {selected.length > 0 && (
        <ul className="band-plugin-react-combo-picked" aria-label={`已选${label}`}>
          {selected.map((it) => (
            <li key={it.value} className="band-plugin-react-combo-chip">
              {it.label}
              <button
                type="button"
                aria-label={`移除 ${it.label}`}
                disabled={disabled}
                onClick={() => remove(it.value)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {multiple ? (
        <UiCombobox<string, true>
          {...common}
          multiple
          value={[...value]}
          onValueChange={(next) => {
            onChange(next);
          }}
        >
          {parts}
        </UiCombobox>
      ) : (
        <UiCombobox<string>
          {...common}
          value={value[0] ?? null}
          onValueChange={(next) => {
            if (next !== null) onChange([next]);
            setOpen(false);
          }}
        >
          {parts}
        </UiCombobox>
      )}
    </div>
  );
}

/**
 * 自由输入模式（`allowCustom`）：文字即值，候选是建议。用 `@ui-sdk/react/autocomplete`，它的值就是文字。
 * 不按回车直接离开也保留打出来的字；原文恰好是候选前缀时回车不会被换成候选（不开 `autoHighlight`）。
 * 展开时列全部候选，打过字才按包含过滤（框里已是某个候选原文时也列全部，方便换一个）；一个都不匹配就收起。
 */
function FreeTextCombobox({
  label,
  items,
  value,
  onChange,
  onSuggestionSelect,
  placeholder,
  disabled = false,
  loading = false,
  error,
  inputProps,
  autoOpen = false,
}: ComboboxProps) {
  const text = value[0] ?? "";
  const [open, setOpen] = useState(false);
  /**
   * 上次聚焦（或候选刷新）时框里的字。过滤只看「框里的字和它是否不同」：相同就是刚聚焦、没改，列全部；
   * 不同就是用户在打字，按字过滤。没有「打没打过字」的开关要复位，点击、↓ 也就不碰过滤，只管展开。
   */
  const [anchor, setAnchor] = useState(text);
  const [field, setField] = useState<HTMLDivElement | null>(null);
  const enterOwned = useRef(false);
  const pressed = useRef<string | undefined>(undefined);
  // 候选换了一批：重新判是否自动展开（和调用方给的数组身份无关，只看内容）
  const itemsKey = items.map((it) => it.value).join("\u0000");
  // biome-ignore lint/correctness/useExhaustiveDependencies: itemsKey 是 items 的内容签名，换内容才重新判
  useEffect(() => {
    // 焦点已在输入框里（正在打字、过滤着）时，候选刷新不能把过滤关掉、也不能把列表收起
    if (field?.querySelector("input") === document.activeElement) return;
    setAnchor(text);
    setOpen(autoOpen && items.length > 0);
  }, [itemsKey, autoOpen]);
  // 自动展开时焦点可能在别处：焦点进了别的控件就收起
  useEffect(() => {
    if (!open) return;
    const onFocus = (e: FocusEvent) => {
      if (e.target !== field?.querySelector("input")) setOpen(false);
    };
    document.addEventListener("focusin", onFocus);
    return () => document.removeEventListener("focusin", onFocus);
  }, [open, field]);

  const q = text.trim().toLowerCase();
  const shown =
    text === anchor || q === "" || items.some((it) => it.value === text)
      ? items
      : items.filter((it) =>
          [it.label, it.value, it.meta ?? "", it.keywords ?? ""].some((x) =>
            x.toLowerCase().includes(q),
          ),
        );
  const state = error ? error : loading ? COMBO_LOADING_TEXT : "";
  const expanded = open && (shown.length > 0 || state !== "") && !disabled;

  return (
    <div className="band-plugin-react-combo">
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {expanded ? state : ""}
      </span>
      <Autocomplete
        value={text}
        onValueChange={(next, { reason }) => {
          if (onSuggestionSelect && reason === "item-press") pressed.current = next;
          else onChange(next === "" ? [] : [next]);
        }}
        open={expanded}
        onOpenChange={(next, { reason }) => {
          setOpen(next);
          if (!next && reason === "item-press" && onSuggestionSelect) {
            // 文本与候选相同，内核不再发文本变化，但仍会按候选确认关闭列表。
            const value = pressed.current ?? text;
            pressed.current = undefined;
            onSuggestionSelect(value);
          }
        }}
        openOnFocus
        filter={false}
        disabled={disabled}
      >
        <div
          className="band-plugin-react-combo-field field-host"
          ref={setField}
          // 列表开着时回车归这个控件（选高亮项 / 收起列表），不能顺带隐式提交外面的表单；列表关着就是普通输入框，回车照常交出去。
          // 放在输入框外面一层的冒泡阶段：等 ui-sdk 处理完再拦默认动作，先拦它会当成「已被处理」而不选
          onKeyDown={withImeGuard((e: KeyboardEvent<HTMLDivElement>) => {
            if (e.key === "Enter" && enterOwned.current) e.preventDefault();
          })}
        >
          <AutocompleteInput
            className="field bare"
            aria-label={label}
            autoComplete="off"
            spellCheck={false}
            placeholder={placeholder}
            // 聚焦就是「重新看全部」：把锚点挪到当前的字。点击、↓ 不改过滤，只管展开
            onFocus={() => setAnchor(text)}
            onKeyDownCapture={(e) => {
              if (imeOwns(e)) e.stopPropagation();
              // 捕获阶段先记下回车时列表是不是开着（ui-sdk 处理回车会把它收起）
              else if (e.key === "Enter") enterOwned.current = expanded;
            }}
            id={inputProps?.id}
            maxLength={inputProps?.maxLength}
            aria-invalid={inputProps?.["aria-invalid"]}
            aria-describedby={inputProps?.["aria-describedby"]}
          />
        </div>
        <AutocompleteContent
          anchor={field}
          sideOffset={6}
          aria-label={label}
          aria-busy={loading && !error ? true : undefined}
          className="band-plugin-react-combo-pop band-plugin-react-combo-pop-free"
        >
          {/*
            列表缺省由输入框命名（aria-labelledby 指向输入框，念出来的是框里现在的字）：
            空的 aria-labelledby 让它让位，改用固定的 label。
          */}
          {/* biome-ignore lint/a11y/useValidAriaValues: 空串是有意的，盖掉内核给的 aria-labelledby */}
          <AutocompleteList aria-label={label} aria-labelledby="">
            {shown.map((it) => (
              <AutocompleteItem
                key={it.value}
                value={it.value}
                label={it.value}
                keywords={[it.label, it.meta ?? "", it.keywords ?? ""].filter((k) => k !== "")}
                className="band-plugin-react-combo-opt"
              >
                <AutocompleteItemText className="band-plugin-react-combo-label">
                  {it.label}
                </AutocompleteItemText>
                {it.meta !== undefined && (
                  <span className="band-plugin-react-combo-meta">{it.meta}</span>
                )}
              </AutocompleteItem>
            ))}
          </AutocompleteList>
          {state !== "" && (
            <div
              className="band-plugin-react-combo-state"
              role="presentation"
              {...(error ? { "data-err": "" } : {})}
            >
              {state}
            </div>
          )}
        </AutocompleteContent>
      </Autocomplete>
    </div>
  );
}

/**
 * 可搜索的选择，两种写法：缺省是「值是候选里选出来的」（单选 / 多选，见 {@link ComboboxProps}）；
 * `allowCustom` 且单选时是「文字即值」的自由输入。
 */
export function Combobox(props: ComboboxProps) {
  return props.allowCustom && !props.multiple ? (
    <FreeTextCombobox {...props} />
  ) : (
    <ChoiceCombobox {...props} />
  );
}

/** 粘贴、输入时拆标签的分隔符：半角/全角逗号、换行、制表符（样张 §2）。 */
const TAG_SPLIT = /[,，\n\t]/;

/**
 * 一段文字拆成标签：按逗号（半角、全角）、换行、制表符拆，去掉首尾空白与空串，**不去重**
 * （重复要提示，不能悄悄吃掉）。纯函数，单测与 TagInput 共用。
 */
export function splitTags(text: string): string[] {
  return text
    .split(TAG_SPLIT)
    .map((s) => s.trim())
    .filter((s) => s !== "");
}

/**
 * 数组值（样张 §2「Tag Input」）：值受控，回车或逗号确认一个，粘贴带分隔符时整段拆开；重复的值不加入，
 * 已有的那个闪一下红底并在下面写一句（「「x」重复了，已跳过」，1.8 秒后退回）；输入框空着时退格删最后一个。
 *
 * 输入法：回车、退格都经 `withImeGuard`——组字中选字的回车不能当成「加一个标签」。
 */
export function TagInput({
  label,
  value,
  onChange,
  placeholder,
  hint,
  disabled = false,
  id,
}: {
  /** 输入框的无障碍名。 */
  label: string;
  /** 受控：标签，按加入的先后。 */
  value: readonly string[];
  onChange(next: readonly string[]): void;
  placeholder?: string;
  /** 常态那句说明（「粘贴「五年级, 分数」会拆成两个」）；重复时换成提示，1.8 秒后退回这句。 */
  hint?: string;
  /** @default false */
  disabled?: boolean;
  id?: string;
}) {
  const auto = useId();
  const inputId = id ?? auto;
  const hintId = `${inputId}-hint`;
  const [draft, setDraft] = useState("");
  const [dup, setDup] = useState<string | null>(null);
  const [dupChip, setDupChip] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const input = useRef<HTMLInputElement>(null);
  /** 每颗标签的「移除」按钮，按标签名找：点掉一颗后焦点要交给相邻的那颗。 */
  const removers = useRef(new Map<string, HTMLButtonElement>());

  // 卸载时把闪一下的定时器清掉：它还会 setState
  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  function flash(name: string) {
    setDup(name);
    setDupChip(name);
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setDup(null);
      setDupChip(null);
      timer.current = null;
    }, 1800);
  }

  /** 收掉红底与提示（一起收：只收一边会留下自相矛盾的界面），并把还在跑的定时器停掉。 */
  function clearDup() {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    setDup(null);
    setDupChip(null);
  }

  /** 收下一批文字：已有的、批里重复的都跳过，只加新的；有重复就闪一下并说哪一个是重复的。 */
  function add(raw: string) {
    const parts = splitTags(raw);
    if (parts.length === 0) return;
    const seen = new Set(value);
    const added: string[] = [];
    let repeated: string | null = null;
    for (const part of parts) {
      if (seen.has(part)) {
        repeated = repeated ?? part;
        continue;
      }
      seen.add(part);
      added.push(part);
    }
    // 没有重复的这一批：上一批留下的红底与提示一起收，别让提示挂着一个已经不再提示的标签
    if (repeated !== null) flash(repeated);
    else clearDup();
    if (added.length > 0) onChange([...value, ...added]);
  }

  function removeAt(i: number) {
    const gone = value[i];
    // 焦点先交出去再删：被点的按钮随标签消失，焦点留在它身上就掉回页面。
    // 落到后一颗的「移除」（连续点掉一排），没有后一颗就前一颗，一颗不剩回输入框；
    // 相邻那颗这时还在文档里，不用等重渲染。
    const next = value[i + 1] ?? value[i - 1];
    const target = next !== undefined ? removers.current.get(next) : undefined;
    (target ?? input.current)?.focus();
    onChange(value.filter((_, k) => k !== i));
    // 点掉的就是刚才闪的那颗：提示一并不再成立
    if (gone !== undefined && gone === dupChip) clearDup();
  }

  const onTagsKey = withImeGuard((e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      // 草稿空着也吃掉回车：放进 `<form>` 时别让它隐式提交（同一个理由，见 Combobox 的回车）
      e.preventDefault();
      if (draft.trim() === "") return;
      add(draft);
      setDraft("");
      return;
    }
    if (e.key === "," || e.key === "，") {
      if (draft.trim() === "") return;
      e.preventDefault();
      add(draft);
      setDraft("");
      return;
    }
    if (e.key === "Backspace" && draft === "" && value.length > 0) {
      // 输入框空着时退格删最后一个（样张 §2）
      e.preventDefault();
      const last = value[value.length - 1];
      if (last !== undefined) {
        onChange(value.slice(0, -1));
        // 删掉的如果是刚才闪的那个，提示一起收
        if (dupChip === last) clearDup();
      }
    }
  });

  return (
    <>
      <div className="band-plugin-react-tags field-host">
        {value.map((tag, i) => (
          <span
            key={tag}
            className="band-plugin-react-tag"
            {...(dupChip === tag ? { "data-dup": "" } : {})}
          >
            {tag}
            <button
              type="button"
              aria-label={`移除 ${tag}`}
              disabled={disabled}
              ref={(el) => {
                if (el) removers.current.set(tag, el);
                else removers.current.delete(tag);
              }}
              onClick={() => removeAt(i)}
            >
              ×
            </button>
          </span>
        ))}
        <input
          ref={input}
          id={inputId}
          className="field bare"
          type="text"
          aria-label={label}
          aria-describedby={hintId}
          autoComplete="off"
          disabled={disabled}
          placeholder={value.length === 0 ? (placeholder ?? "粘贴或输入，回车确认") : ""}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onTagsKey}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text");
            if (!TAG_SPLIT.test(text)) return;
            e.preventDefault();
            // 草稿不能丢，要按光标位置接：先打了「五年」再粘贴「级, 分数」得「五年级」「分数」；
            // 有选区时是替换（浏览器本来的语义），不再是拼到末尾
            const el = e.currentTarget;
            const at = el.selectionStart ?? draft.length;
            const end = el.selectionEnd ?? at;
            add(draft.slice(0, at) + text + draft.slice(end));
            setDraft("");
          }}
        />
      </div>
      <p
        className="band-plugin-react-tag-hint"
        id={hintId}
        // live 区域：重复时换字，读屏当下就念（不用等用户再聚焦输入框）；它一直挂着，后换进去的字才会被播报
        aria-live="polite"
        {...(dup !== null ? { "data-err": "" } : {})}
      >
        {dup !== null ? `「${dup}」重复了，已跳过` : hint}
      </p>
    </>
  );
}

/** 筛选项：一段里的一个值。 */
export interface FilterOption {
  value: string;
  label: string;
}

/** 一段筛选：`key` 是行数据里的字段名。 */
export interface FilterGroup {
  key: string;
  label: string;
  options: readonly FilterOption[];
}

/** 一行在各分组上的取值（`row[group.key]`）。 */
export type FilterRow = Readonly<Record<string, string>>;

/** 已选：分组 key → 选中的值（段内是「或」）。 */
export type FilterSelection = Readonly<Record<string, readonly string[]>>;

/**
 * 计数（样张 §2「Filter Menu」的 faceted 口径）：某个选项的计数 = 在**其他**分组的已选条件下还剩多少行，
 * 也带自己这一段——和产物库的「勾了别的组，这一段的数跟着缩」同一口径。纯函数，单测与 FilterMenu 共用。
 */
export function facetedCount(
  rows: readonly FilterRow[],
  groups: readonly FilterGroup[],
  selection: FilterSelection,
  groupKey: string,
  value: string,
): number {
  let n = 0;
  for (const row of rows) {
    if (row[groupKey] !== value) continue;
    let ok = true;
    for (const g of groups) {
      if (g.key === groupKey) continue;
      const picked = selection[g.key] ?? [];
      if (picked.length === 0) continue;
      const v = row[g.key];
      if (v === undefined || !picked.includes(v)) {
        ok = false;
        break;
      }
    }
    if (ok) n++;
  }
  return n;
}

/** 按已选筛行：每组内是「或」，组之间是「且」。纯函数。 */
export function filterRows(
  rows: readonly FilterRow[],
  groups: readonly FilterGroup[],
  selection: FilterSelection,
): readonly FilterRow[] {
  return rows.filter((row) =>
    groups.every((g) => {
      const picked = selection[g.key] ?? [];
      if (picked.length === 0) return true;
      const v = row[g.key];
      return v !== undefined && picked.includes(v);
    }),
  );
}

/**
 * 分组筛选（样张 §2「Filter Menu」）。分组可折叠（组标题是按钮，`aria-expanded`），计数按当前其他分组
 * 的已选算（`facetedCount`），已选的做成 chip 可单个移除，右端「清空」。值受控。
 *
 * 键盘：组标题与每个勾选框都在正常的 Tab 顺序里（勾选框是原生 `<input type="checkbox">`），空格切换；
 * 点组标题只折叠/展开，不改筛选。
 */
export function FilterMenu({
  groups,
  rows,
  value,
  onChange,
  emptyText,
}: {
  groups: readonly FilterGroup[];
  /** 用来算计数的行（通常是未筛选的全量；传筛过的会让计数越筛越小）。 */
  rows: readonly FilterRow[];
  value: FilterSelection;
  onChange(next: FilterSelection): void;
  /** 一段里一个选项都没有时那一行，缺省「没有可筛的」。 */
  emptyText?: string;
}) {
  /** 第一个组标题：已选标签与「清空」点掉后焦点回到这里（面板常驻，没有单独的触发按钮，它是面板里排头的那颗按钮）。 */
  const firstHead = useRef<HTMLButtonElement>(null);
  /** 没有任何分组（`groups` 为空而 `value` 里还留着已选项）时的兜底落点：不让焦点掉回页面。 */
  const root = useRef<HTMLDivElement>(null);
  const refocus = () => (firstHead.current ?? root.current)?.focus();

  function toggle(groupKey: string, option: string) {
    const picked = value[groupKey] ?? [];
    const next = picked.includes(option) ? picked.filter((x) => x !== option) : [...picked, option];
    const merged: Record<string, readonly string[]> = { ...value, [groupKey]: next };
    if (next.length === 0) delete merged[groupKey];
    onChange(merged);
  }
  function clear() {
    refocus();
    onChange({});
  }
  /** 点掉一颗已选标签：被点的按钮随标签消失，焦点先交给面板的第一个组标题再改值。 */
  function removeChip(groupKey: string, option: string) {
    refocus();
    toggle(groupKey, option);
  }

  /**
   * 已选的 chip：按 `value` 走，不按 `groups[].options` 走。选项集合变了（调用方把值存过 URL / 服务端，
   * 后来某一项被删掉）时，找不到 label 的就用值本身当名字——和 Combobox 对「值不在 items 里」的处理一致。
   * 丢掉它等于留下一个看不见、也点不掉的筛选：调用方还在按它筛表，用户看到空表却没法在界面上解除。
   */
  const chips = Object.entries(value).flatMap(([key, values]) => {
    const group = groups.find((g) => g.key === key);
    return values.map((v) => ({
      key,
      value: v,
      label: group?.options.find((o) => o.value === v)?.label ?? v,
    }));
  });

  return (
    <div className="band-plugin-react-filter" ref={root} tabIndex={-1}>
      <div className="band-plugin-react-filter-chips">
        {chips.map((chip) => (
          <span key={`${chip.key}\u0000${chip.value}`} className="band-plugin-react-filter-chip">
            {chip.label}
            <button
              type="button"
              aria-label={`移除 ${chip.label} 筛选`}
              onClick={() => removeChip(chip.key, chip.value)}
            >
              ×
            </button>
          </span>
        ))}
        {chips.length > 0 && (
          <button type="button" className="band-plugin-react-filter-clear" onClick={clear}>
            清空
          </button>
        )}
      </div>
      {groups.map((g, gi) => {
        const picked = value[g.key] ?? [];
        return (
          // 折叠状态（缺省全展开）、aria-expanded / aria-controls 由 ui-sdk 的 Collapsible 管；面板 keepMounted：
          // 收起时仍在文档里（hidden），勾选框的状态与读屏对「选项区」的引用不丢
          <Collapsible key={g.key} defaultOpen className="band-plugin-react-filter-group-box">
            <CollapsibleTrigger
              ref={gi === 0 ? firstHead : undefined}
              className="band-plugin-react-filter-group"
            >
              {g.label}
              <span className="band-plugin-react-filter-group-count">{picked.length}</span>
            </CollapsibleTrigger>
            <CollapsiblePanel keepMounted>
              {g.options.length === 0 && (
                <p className="band-plugin-react-filter-empty">{emptyText ?? "没有可筛的"}</p>
              )}
              {g.options.map((o) => (
                <label key={o.value} className="band-plugin-react-filter-opt choice">
                  <input
                    type="checkbox"
                    className="checkbox"
                    checked={picked.includes(o.value)}
                    onChange={() => toggle(g.key, o.value)}
                  />
                  {o.label}
                  <span className="band-plugin-react-filter-count">
                    {facetedCount(rows, groups, value, g.key, o.value)}
                  </span>
                </label>
              ))}
            </CollapsiblePanel>
          </Collapsible>
        );
      })}
    </div>
  );
}
