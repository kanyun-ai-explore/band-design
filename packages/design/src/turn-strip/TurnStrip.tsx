import { ChevronUp } from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";
import { useId } from "react";
/**
 * TurnStrip：回合条，贴在发送框上沿。收起时一行，从左到右：
 * 状态符号 → 一句话 → 进度小段 → 用时 → 排队徽标 → 展开箭头 → 动作；任何状态都不超过这几格，放不下时只截「一句话」。
 * 点那一行展开（向上长，发送框不动）。纯展示、只认 props：读什么数据、调什么写口由插件决定。
 *
 * 条里的按钮一律 `btn sm ghost`、不填底（调用方画在 `action`、`menu` 与展开区里）；悬停在收起那一行上时整条一起变，
 * 不另画一块灰底。要人拍板的按钮加 `data-ink`（墨色字、字重 500）。
 */
import { withImeGuard } from "../ime";
import { Glyph } from "../ui";
import "./turn-strip.css";

export interface TurnStripProps {
  glyph: "working" | "queued" | "failed" | "done" | "idle";
  /** 一句话（粗体）。 */
  text: string;
  /** 这句话开头要优先保留的名字；手机档先省略其余文字。 */
  prioritizedPrefix?: string | undefined;
  /** 灰字补充：「2/3」、失败原因。 */
  sub?: string | undefined;
  /** 步骤进度：每步一小段（完成 / 当前 / 未到）。手机上由 `narrow` 控制是否写 sub，进度小段照画。 */
  progress?: { total: number; at: number } | undefined;
  /** 用时格；`warn` 时琥珀色。 */
  time?: string | undefined;
  warn?: boolean | undefined;
  /** 排队徽标，如「排队 1」。 */
  badge?: string | undefined;
  /** 窄屏：收起行不写 sub（手机上进度小段已经说了）。 */
  narrow?: boolean | undefined;
  open: boolean;
  /** 不给就不能展开（没有展开区、也不画箭头）。 */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** 收起行最右的常驻动作（停止 / 重试）与「⋯」菜单。 */
  action?: ReactNode;
  menu?: ReactNode;
  /** 有它时整行被换成确认行（原地问一句，不弹窗）。 */
  confirm?: ReactNode;
  /** 展开区。 */
  children?: ReactNode;
  /** 给读屏与测试：这一条是什么状态。 */
  state?: string | undefined;
  /** 根元素上的别的属性（新用户指引按它找位置）。 */
  attrs?: Record<string, string> | undefined;
  className?: string | undefined;
}

export function TurnStrip(props: TurnStripProps) {
  const {
    glyph,
    text,
    prioritizedPrefix,
    sub,
    progress,
    time,
    warn,
    badge,
    narrow,
    open,
    onOpenChange,
    action,
    menu,
    confirm,
    children,
    state,
    attrs,
    className,
  } = props;
  const bodyId = useId();
  const prefix =
    prioritizedPrefix && text.startsWith(prioritizedPrefix) ? prioritizedPrefix : undefined;
  const expandable = onOpenChange !== undefined && children !== undefined && children !== null;
  const head = (
    <>
      {glyph === "idle" ? (
        <span className="band-turn-strip-idle" aria-hidden="true" />
      ) : (
        <span className="band-turn-strip-glyph">
          <Glyph kind={glyph} />
        </span>
      )}
      <span className="band-turn-strip-name">
        {prefix ? (
          <b className="band-turn-strip-priority">
            <span className="band-turn-strip-prefix">{prefix}</span>
            <span className="band-turn-strip-suffix">{text.slice(prefix.length)}</span>
          </b>
        ) : (
          <b>{text}</b>
        )}
        {sub && !narrow && <span> · {sub}</span>}
      </span>
      {progress && progress.total > 0 && (
        <span className="band-turn-strip-pg" aria-hidden="true">
          {Array.from({ length: progress.total }, (_, i) => (
            <i
              // biome-ignore lint/suspicious/noArrayIndexKey: 进度小段只有序号
              key={i}
              data-mark={i < progress.at ? "ok" : i === progress.at ? "run" : "todo"}
            />
          ))}
        </span>
      )}
      {time && (
        <span className="band-turn-strip-time" {...(warn ? { "data-tone": "warn" } : {})}>
          {time}
        </span>
      )}
      {badge && <span className="band-turn-strip-badge">{badge}</span>}
      {expandable && <ChevronUp className="band-turn-strip-chev" aria-hidden="true" />}
    </>
  );
  return (
    <div
      className={`band-turn-strip${className ? ` ${className}` : ""}`}
      data-band-turn-strip=""
      {...attrs}
      {...(state ? { "data-state": state } : {})}
      {...(open && expandable ? { "data-open": "" } : {})}
      onKeyDown={withImeGuard((e: KeyboardEvent<HTMLDivElement>) => {
        // Esc 收起展开区（里面的菜单自己先处理 Esc，已处理的不再收；组字中的 Esc 归输入法，withImeGuard 不交过来）
        if (e.key !== "Escape" || e.defaultPrevented) return;
        if (!open || !expandable) return;
        e.preventDefault();
        onOpenChange(false);
        e.currentTarget.querySelector<HTMLElement>(".band-turn-strip-main")?.focus();
      })}
    >
      {confirm ? (
        <div className="band-turn-strip-confirm">{confirm}</div>
      ) : (
        <div className="band-turn-strip-head">
          {expandable ? (
            <button
              type="button"
              className="band-turn-strip-main"
              aria-expanded={open}
              aria-controls={bodyId}
              onClick={() => onOpenChange(!open)}
            >
              {head}
            </button>
          ) : (
            <div className="band-turn-strip-main" data-static="">
              {head}
            </div>
          )}
          {action}
          {menu}
        </div>
      )}
      {open && expandable && (
        <div className="band-turn-strip-body" id={bodyId}>
          {children}
        </div>
      )}
    </div>
  );
}
