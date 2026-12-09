import { Check, Copy, Ellipsis, type LucideIcon, SmilePlus } from "lucide-react";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { errorText } from "../errors";
import { Icon } from "../icon";
/**
 * 消息（展示件）：内容 + 回应胶囊 + 悬停操作条 + 菜单 / 触屏长按的操作单（消息交互约定）。
 * 只由 props 决定画什么：不认识 ctx、不发请求；回应、复制之外的动作由调用方经 `moreActions` 给。
 * 读 ctx 的 `Message`（`Message.tsx`，`band-chat` 与 `band-comment` 共用）把线程数据转成这里的 props。
 *
 * 没有 `onReact` 时回应只读（只画胶囊，没有「回应」入口）；系统消息（`system`）没有回应。
 */
import { withImeGuard } from "../ime";
import { Dialog, Menu, type MenuEntry } from "../overlays";
import { canShowMenuIcons } from "../overlays/Menu";
import { AttachmentList, type AttachmentListProps } from "./AttachmentList";
import "./message.css";
import {
  COPIED_MS,
  MESSAGE_EMOJI,
  MESSAGE_EMOJI_MEANING,
  type MessageActor,
  type MessageEmoji,
  type MessageReaction,
  type PendingReaction,
  type ShownMessageReaction,
  copyText,
  mergeMessageReactions,
  plainText,
  reactionAriaLabel,
  settledMessagePending,
  whoReacted,
} from "./reactions";

const P = "band-plugin-react-msg";
/** 长按多久弹出操作单（§3.2）。 */
const LONG_PRESS_MS = 500;
/** 长按弹出后多久之内的点击算长按带出来的（抬手那一下）。 */
const SWALLOW_MS = 800;
/** 回应请求成功后最多等多久服务端数据追上来；过了就以服务端为准，不再叠本地的。 */
const SETTLE_MS = 5000;

/** 一条消息的数据。 */
export interface MessageData {
  /** 回调里带回去的标识（`onReact` 由调用方按它找到那条消息）。 */
  id: string;
  /** Markdown 正文：「复制」取它的纯文本。 */
  body: string;
  /** 系统消息：没有回应、没有「更多」，仍有「复制」。 */
  system?: boolean;
  /** 实时回应；没有实时来源就传消息自带的。 */
  reactions?: readonly MessageReaction[];
}

export interface MessageProps {
  message: MessageData;
  /** 我是谁：回应里「你」「我回过的」按它认。 */
  me: MessageActor;
  /** 回应胶囊上谁的名字；缺省写 id。 */
  actorName?: (a: MessageActor) => string;
  /** 读屏念的消息名，如「林晓的消息」。 */
  label: string;
  /**
   * 点回应（`on` 为 true 是加上、false 是取消）。返回的承诺失败时胶囊退回原样并写出原因、给「重试」。
   * 不给就只读：没有「回应」入口，胶囊点不动。
   */
  onReact?: (emoji: MessageEmoji, on: boolean) => Promise<void> | void;
  /** 「复制」做完了（`ok` 是剪贴板写没写成）；复制本身由消息自己做。 */
  onCopy?: (text: string, ok: boolean) => void;
  /**
   * 「更多」菜单里的动作；空数组或不给就没有「更多」。触屏长按的操作单里也是这几项。
   * @default []
   */
  moreActions?: readonly MenuEntry[];
  /** 正文下的附件；不给就不画。 */
  attachments?: AttachmentListProps;
  /**
   * 读屏播报的一句（「已复制」「复制不了：…」）。给了（哪怕是空串）就由调用方管，消息自己的「复制」只经 `onCopy` 交出结果；
   * 不给就由消息自己播报「复制」的结果。
   */
  notice?: string;
  /**
   * 「复制」按钮的对勾：调用方自己做了复制（「更多」里的复制为 Markdown、复制链接）时由它点亮，
   * 让所有复制都有同一个可见确认。给了就以它为准（调用方管计时）；不给由消息自己的「复制」点亮两秒。
   */
  copied?: boolean;
  /**
   * 操作条贴哪：`bubble` 消息只占气泡宽、贴气泡右上角；`row` 占整行（回执）。
   * @default "row"
   */
  fit?: "bubble" | "row";
  /**
   * 自己的消息：悬停条只有「更多」，「复制」收进菜单第一项，不给「回应」入口（给自己点表情没有意义）；
   * 胶囊照常显示，触屏长按的操作单不变（对话流 v3 稿）。
   * @default false
   */
  own?: boolean;
  className?: string;
  /** 消息内容（气泡、回执）。 */
  children: ReactNode;
}

/** 一条消息：内容 + 回应胶囊 + 悬停操作条 + 菜单 / 操作单。 */
export function Message({
  message: c,
  me,
  actorName,
  label,
  onReact,
  onCopy,
  moreActions = [],
  attachments,
  notice: given,
  copied: givenCopied,
  fit = "row",
  own: ownMessage = false,
  className,
  children,
}: MessageProps) {
  const nameOf = (a: MessageActor) =>
    a.kind === me.kind && a.id === me.id ? "你" : (actorName?.(a) ?? a.id);
  const canReact = !c.system && Boolean(onReact);
  const [pending, setPending] = useState<ReadonlyMap<MessageEmoji, PendingReaction>>(new Map());
  const [failed, setFailed] = useState<{ emoji: MessageEmoji; on: boolean; text: string }>();
  const [sheet, setSheet] = useState(false);
  const [copied, setCopied] = useState(false);
  const [own, setOwn] = useState("");
  const root = useRef<HTMLElement>(null);
  // 卸载后不再 setState、不再起定时器；在途的「已发送」落定计时器一并清掉
  const alive = useRef(true);
  const settleTimers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    alive.current = true;
    const timers = settleTimers.current;
    return () => {
      alive.current = false;
      for (const t of timers) clearTimeout(t);
      timers.clear();
    };
  }, []);

  // 服务端数据追上了本地意图，就不再叠本地的
  useEffect(() => {
    const done = settledMessagePending(c.reactions, pending, me);
    if (done.length === 0) return;
    setPending((p) => {
      const next = new Map(p);
      for (const e of done) next.delete(e);
      return next;
    });
  });

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(t);
  }, [copied]);

  const shown = mergeMessageReactions(c.reactions, pending, me);

  const toggle = (emoji: MessageEmoji, on?: boolean) => {
    if (!onReact || !canReact) return;
    const target = on ?? !shown.find((r) => r.emoji === emoji)?.mine;
    setFailed(undefined);
    setPending((p) => new Map(p).set(emoji, { on: target, state: "sending" }));
    // 同步调出去：调用方在点击的那一刻就拿到回调；抛错与返回失败的承诺一样处理
    let sent: Promise<void> | void;
    try {
      sent = onReact(emoji, target);
    } catch (e) {
      sent = Promise.reject(e);
    }
    Promise.resolve(sent).then(
      () => {
        if (!alive.current) return;
        const settled: PendingReaction = { on: target, state: "sent" };
        setPending((p) => (p.get(emoji)?.on !== target ? p : new Map(p).set(emoji, settled)));
        // 别处（另一个标签页）同时改了它时服务端数据可能永远对不上本地意图：到点以服务端为准
        const timers = settleTimers.current;
        const t = setTimeout(() => {
          timers.delete(t);
          setPending((p) => {
            if (p.get(emoji) !== settled) return p;
            const next = new Map(p);
            next.delete(emoji);
            return next;
          });
        }, SETTLE_MS);
        timers.add(t);
      },
      (e: unknown) => {
        if (!alive.current) return;
        setPending((p) => {
          if (p.get(emoji)?.on !== target) return p;
          const next = new Map(p);
          next.delete(emoji);
          return next;
        });
        setFailed({ emoji, on: target, text: errorText(e) });
      },
    );
  };

  const copy = async () => {
    const text = plainText(c.body);
    const ok = await copyText(text);
    if (ok) setCopied(true);
    setOwn(ok ? "已复制" : "复制不了：浏览器没给剪贴板权限，请手动选中复制");
    onCopy?.(text, ok);
  };

  // 长按：触屏按住内容不动 500ms 弹出操作单；弹出后短时间内吞掉随之而来的点击（不再打开线程）。
  // 有的浏览器长按后不发 click，所以只吞一小会儿，免得把操作单里的第一下也吞掉。
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  const swallowUntil = useRef(0);
  const cancelPress = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
  };
  useEffect(
    () => () => {
      if (press.current) clearTimeout(press.current.timer);
    },
    [],
  );
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    cancelPress();
    // 只认内容上的长按：操作条和回应胶囊各有自己的动作
    const t = e.target as Element;
    if (!root.current?.contains(t) || t.closest(`.${P}-bar, .${P}-rx, .${P}-err`)) return;
    press.current = {
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        press.current = null;
        swallowUntil.current = Date.now() + SWALLOW_MS;
        setSheet(true);
      }, LONG_PRESS_MS),
    };
  };
  const onPointerMove = (e: PointerEvent) => {
    const p = press.current;
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) cancelPress();
  };

  const emojiEntries: MenuEntry[] = canReact
    ? MESSAGE_EMOJI.map((emoji) => {
        const mine = Boolean(shown.find((r) => r.emoji === emoji)?.mine);
        return {
          id: emoji,
          label: `${emoji} ${MESSAGE_EMOJI_MEANING[emoji]}`,
          hint: mine ? "你回应过，再点取消" : undefined,
          onSelect: () => toggle(emoji),
        };
      })
    : [];
  const noticeText = given ?? own;
  const shownCopied = givenCopied ?? copied;
  const hasMore = !c.system && moreActions.length > 0;
  // 自己的消息：悬停条只有「更多」，复制是菜单第一项。触屏操作单也把复制放在第一项。
  const sheetItems: readonly MenuEntry[] = [
    { id: "copy", label: "复制", icon: Copy, onSelect: () => void copy() },
    ...(hasMore ? moreActions : []),
  ];
  const barMore = ownMessage ? sheetItems : moreActions;

  return (
    <article
      ref={root}
      className={`${P}${fit === "bubble" ? " fit" : ""}${className ? ` ${className}` : ""}`}
      data-band-message=""
      tabIndex={-1}
      aria-label={label}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={cancelPress}
      onPointerCancel={cancelPress}
      onContextMenu={(e) => {
        if (press.current || sheet) e.preventDefault();
      }}
      onClickCapture={(e) => {
        if (Date.now() >= swallowUntil.current) return;
        if (!root.current?.contains(e.target as Node)) return;
        swallowUntil.current = 0;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {/* 操作条在内容之前：焦点停在消息上时 Tab 先进操作条（§3.2）；位置由样式定 */}
      <Toolbar>
        {canReact && !ownMessage && (
          <Menu
            label="回应"
            items={emojiEntries}
            align="end"
            trigger={
              <button type="button" className={`${P}-ib`} aria-label="回应" title="回应">
                {ICON.react}
              </button>
            }
          />
        )}
        {!ownMessage && (
          <button
            type="button"
            className={`${P}-ib${shownCopied ? " done" : ""}`}
            aria-label={shownCopied ? "已复制" : "复制"}
            title="复制"
            onClick={(e) => {
              e.stopPropagation();
              void copy();
            }}
          >
            {shownCopied ? ICON.check : ICON.copy}
          </button>
        )}
        {(hasMore || ownMessage) && (
          <Menu
            label="更多"
            items={barMore}
            align="end"
            trigger={
              <button type="button" className={`${P}-ib`} aria-label="更多" title="更多">
                {ICON.more}
              </button>
            }
          />
        )}
      </Toolbar>
      {children}
      {attachments && <AttachmentList {...attachments} />}
      {shown.length > 0 && (
        <div className={`${P}-rx`}>
          {shown.map((r) => (
            <Chip
              key={r.emoji}
              r={r}
              who={whoReacted(r.actors, nameOf)}
              label={reactionAriaLabel(r, nameOf, canReact)}
              onToggle={canReact ? () => toggle(r.emoji) : undefined}
            />
          ))}
          {canReact && (
            <Menu
              label="回应"
              items={emojiEntries}
              trigger={
                <button type="button" className={`${P}-chip add`} aria-label="加回应">
                  {ICON.react}
                </button>
              }
            />
          )}
        </div>
      )}
      {failed && (
        <div className={`${P}-err`} role="alert">
          回应没发出去：{failed.text}
          <button type="button" onClick={() => toggle(failed.emoji, failed.on)}>
            重试
          </button>
        </div>
      )}
      <Dialog
        open={sheet}
        onOpenChange={(open) => {
          setSheet(open);
          if (!open) swallowUntil.current = 0;
        }}
        title="消息操作"
        size="sm"
      >
        <div className={`${P}-sheet`}>
          {canReact && (
            <fieldset className={`${P}-emo`}>
              <legend className="sr-only">回应</legend>
              {MESSAGE_EMOJI.map((emoji) => {
                const mine = Boolean(shown.find((r) => r.emoji === emoji)?.mine);
                return (
                  <button
                    key={emoji}
                    type="button"
                    aria-pressed={mine}
                    aria-label={`${emoji} ${MESSAGE_EMOJI_MEANING[emoji]}`}
                    className={mine ? "mine" : undefined}
                    onClick={() => {
                      setSheet(false);
                      toggle(emoji);
                    }}
                  >
                    {emoji}
                  </button>
                );
              })}
            </fieldset>
          )}
          <SheetEntries
            entries={sheetItems}
            showIcons={canShowMenuIcons(sheetItems)}
            onDone={() => setSheet(false)}
          />
        </div>
      </Dialog>
      {noticeText && <output className="sr-only">{noticeText}</output>}
    </article>
  );
}

/** 操作条：`←` `→` 在按钮间移动（§3.2）。 */
function Toolbar({ children }: { children: ReactNode }) {
  const onToolbarKey = withImeGuard((e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const btns = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    const to = btns[(i + (e.key === "ArrowRight" ? 1 : -1) + btns.length) % btns.length];
    e.preventDefault();
    e.stopPropagation();
    to?.focus();
  });
  return (
    <div className={`${P}-bar`} role="toolbar" aria-label="消息操作" onKeyDown={onToolbarKey}>
      {children}
    </div>
  );
}

function Chip({
  r,
  who,
  label,
  onToggle,
}: {
  r: ShownMessageReaction;
  who: string;
  label: string;
  onToggle: (() => void) | undefined;
}) {
  const cls = `${P}-chip${r.mine ? " mine" : ""}${r.pending ? " pending" : ""}`;
  const inner = (
    <>
      <span className={`${P}-e`} aria-hidden="true">
        {r.emoji}
      </span>
      <span aria-hidden="true">{r.actors.length}</span>
      <span className={`${P}-tip`} aria-hidden="true">
        {who}
      </span>
    </>
  );
  if (!onToggle)
    return (
      <span className={cls} role="img" aria-label={label}>
        {inner}
      </span>
    );
  return (
    <button
      type="button"
      className={cls}
      aria-label={label}
      aria-pressed={r.mine}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      {inner}
    </button>
  );
}

function SheetItem({
  label,
  icon,
  danger,
  disabled,
  onPick,
}: {
  label: string;
  icon?: LucideIcon | undefined;
  danger?: boolean;
  disabled?: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      className={`${P}-mi${danger ? " danger" : ""}`}
      disabled={disabled}
      onClick={onPick}
    >
      {icon && <Icon icon={icon} size={20} />}
      {label}
    </button>
  );
}

/** 操作单里把「更多」的菜单项按平铺的按钮列出来：分隔线与分组标题省掉，勾选项连着当前状态写出来。 */
function SheetEntries({
  entries,
  showIcons,
  onDone,
}: {
  entries: readonly MenuEntry[];
  showIcons: boolean;
  onDone: () => void;
}) {
  return (
    <>
      {entries.map((e, i) => {
        if (e.kind === "separator") return null;
        if (e.kind === "group")
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: 分组没有 id，位置就是它的身份
            <SheetEntries key={`g-${i}`} entries={e.items} showIcons={showIcons} onDone={onDone} />
          );
        if (e.kind === "check")
          return (
            <SheetItem
              key={e.id}
              label={`${e.label}${e.checked ? "（已开）" : ""}`}
              disabled={e.disabled}
              onPick={() => {
                onDone();
                e.onCheckedChange(!e.checked);
              }}
            />
          );
        return (
          <SheetItem
            key={e.id}
            label={e.label}
            icon={showIcons ? e.icon : undefined}
            danger={e.danger}
            disabled={e.disabled}
            onPick={() => {
              onDone();
              e.onSelect();
            }}
          />
        );
      })}
    </>
  );
}

/** 图标：lucide，经 Icon 包装。 */
const ICON = {
  react: <Icon icon={SmilePlus} />,
  copy: <Icon icon={Copy} />,
  check: <Icon icon={Check} />,
  more: <Icon icon={Ellipsis} />,
};
