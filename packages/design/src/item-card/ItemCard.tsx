import { ChevronDown, Undo2 } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import type { ProjectCardStage } from "../file-card";
import { Icon } from "../icon";
import { ItemStageTrack } from "../stage-track/StageTrack";
/**
 * ItemCard（事项卡）：一项「下一步」一张——项目是谁、走到哪一步、要做什么，能就地办完，也能进入项目。
 * 首页「待处理」、项目页「下一步」、手机首页共用。
 * 类型与服务端 `NextStep` 同四类：approve 批准、question 回答、confirm 确认、submit 上传。
 * 只认 props：数据、动作、锁定插件挂的批准按钮都由调用方给，组件只管排版、展开收起与「已处理 + 撤销」。
 * 琥珀的动作名表示需要本人处理；进度与项目卡共用 StageTrack。
 * 展开的一项垫中性的 `--fill`（当前项，与侧栏当前项同一种做法），不加边框和阴影，也不另套卡片。
 */
import type { ProjectFlow } from "../types";
import "../file-card/project-card.css";
import "./item-card.css";

export type ItemCardKind = "approve" | "question" | "confirm" | "submit";

/** 动作名：琥珀色，一个词。 */
export const ITEM_KIND_LABEL: Record<ItemCardKind, string> = {
  approve: "批准",
  question: "回答",
  confirm: "确认",
  submit: "上传",
};

const ITEM_STATUS: Record<ItemCardKind, string> = {
  approve: "待评审（你可批准）",
  question: "待回答",
  confirm: "待确认",
  submit: "待上传",
};

export interface ItemCardProps {
  kind: ItemCardKind;
  /** 要做什么：阶段名 + 版本 + 状态词（「「制作」第 3 版待批准」）。 */
  ask: string;
  /** 给「要做什么」那行文字的 id：展开区里的动作按钮用 `aria-describedby` 指向它，不在展开区再写一遍同一句话。 */
  askId?: string;
  /** 灰字跟在标题后面的身份或区分项（「以老师身份」「意见 #51」）。 */
  role?: string;
  /** 项目名；在项目里使用时不给，不重复项目名。 */
  project?: string;
  /** 项目名前的小图标（工坊图标）。 */
  lead?: ReactNode;
  /** 这一项对应产物的最新一版缩略图。 */
  thumb?: ReactNode;
  /** 事项自身的阶段窗口和完整步数，不使用项目摘要的当前步骤。 */
  flow?: Pick<ProjectFlow, "stages" | "step" | "steps" | "offset">;
  /** @deprecated 无精确步骤时保留旧宿主的阶段条。 */
  stages?: readonly ProjectCardStage[];
  /** 「第 2 步，共 3 步」。 */
  step?: string;
  /** 相对时间，已写好。 */
  when?: string;
  /** 缺省按卡片宽度排列；`narrow` 为已有调用方保留强制窄栏样式。 */
  density?: "main" | "narrow";
  open: boolean;
  onToggle: () => void;
  /** 展开区：用 `ItemCardDetail` 排版；`open` 为假时不渲染。 */
  children?: ReactNode;
  /** 已处理：收成灰色一行，带「撤销」；给了它就不画头部与展开区。 */
  done?: { text: string; onUndo?: () => void };
  className?: string;
}

export function ItemCard({
  kind,
  ask,
  askId,
  role,
  project,
  lead,
  thumb,
  flow,
  stages,
  step,
  when,
  density = "main",
  open,
  onToggle,
  children,
  done,
  className,
}: ItemCardProps) {
  const bodyId = useId();
  const stepText = flow ? `第 ${flow.step} 步，共 ${flow.steps} 步` : step;
  const root = useRef<HTMLDivElement>(null);
  // 焦点在卡片里时进出「已处理」，被卸载的按钮会把焦点丢到 body：记住焦点是否在卡内，转换后交给新出现的按钮。
  // 卸载不一定触发 blur，所以只在焦点移到别处（relatedTarget 非空）时清掉记号。
  const focusIn = useRef(false);
  const isDone = done !== undefined;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!focusIn.current) return;
    const lost = document.activeElement === null || document.activeElement === document.body;
    if (!lost) return;
    root.current?.querySelector<HTMLElement>(isDone ? ".band-ic-undo" : ".band-ic-head")?.focus();
  }, [isDone]);
  const track = {
    ref: root,
    onFocus: () => {
      focusIn.current = true;
    },
    onBlur: (e: { relatedTarget: EventTarget | null }) => {
      if (e.relatedTarget !== null && !root.current?.contains(e.relatedTarget as Node))
        focusIn.current = false;
    },
  };
  const cls = ["band-ic", density === "narrow" ? "is-narrow" : "", className ?? ""]
    .filter(Boolean)
    .join(" ");
  if (done) {
    return (
      <div {...track} className={`${cls} is-done`} data-kind={kind}>
        <span className="band-ic-done-i" aria-hidden="true" />
        <span className="band-ic-done-t">{done.text}</span>
        {done.onUndo ? (
          <button type="button" className="band-ic-undo" onClick={done.onUndo}>
            <Icon icon={Undo2} />
            撤销
          </button>
        ) : null}
      </div>
    );
  }
  return (
    <div
      {...track}
      className={`${cls}${open ? " is-open" : ""}${thumb ? " has-thumb" : ""}`}
      data-kind={kind}
    >
      <button
        type="button"
        className={thumb ? "band-ic-head" : "band-ic-head no-thumb"}
        aria-expanded={open}
        aria-controls={open && children ? bodyId : undefined}
        onClick={onToggle}
      >
        {thumb ? (
          <span className="band-ic-th" aria-hidden="true">
            {thumb}
          </span>
        ) : null}
        <span className="band-ic-main">
          <span className="band-ic-ask" {...(askId ? { id: askId } : {})}>
            {ask}
            {role ? <em>{role}</em> : null}
          </span>
          <span className="band-ic-proj" data-progress={flow ? true : undefined}>
            {lead}
            {project ? <b>{project}</b> : null}
            {flow ? (
              <span className="band-ic-track">
                <ItemStageTrack position={flow} status={ITEM_STATUS[kind]} />
              </span>
            ) : stages?.length ? (
              <span className="band-pc-stages" aria-hidden="true">
                {stages.map((s) => (
                  <i key={s.label} className={s.state} />
                ))}
              </span>
            ) : null}
            {stepText ? (
              <span className="band-ic-step" aria-hidden={flow ? true : undefined}>
                {stepText}
              </span>
            ) : null}
            {when ? <span className="band-ic-when">{when}</span> : null}
          </span>
        </span>
        <span className="band-ic-kind">{ITEM_KIND_LABEL[kind]}</span>
        <span className="band-ic-chev" aria-hidden="true">
          <Icon icon={ChevronDown} />
        </span>
      </button>
      {open && children ? (
        <div id={bodyId} className="band-ic-body">
          {children}
        </div>
      ) : null}
    </div>
  );
}

/** 展开区排版：有 `preview` 时，按事项卡自身的宽度左右或上下排列。 */
export function ItemCardDetail({
  preview,
  children,
}: { preview?: ReactNode; children: ReactNode }) {
  return (
    <div className={preview ? "band-ic-detail has-preview" : "band-ic-detail"}>
      {preview ? <div className="band-ic-prev">{preview}</div> : null}
      <div className="band-ic-info">{children}</div>
    </div>
  );
}

/** 改动 / 回执清单：圆点中性色（`tone="ok"` 时回执用 `--ok`）。 */
export function ItemCardList({ items, tone }: { items: readonly string[]; tone?: "ok" }) {
  return (
    <ul className={tone === "ok" ? "band-ic-list is-ok" : "band-ic-list"}>
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

/** 按钮行：主按钮与次按钮在前，「进入项目」等链接用 `trailing` 靠右。 */
export function ItemCardActions({
  children,
  trailing,
}: { children: ReactNode; trailing?: ReactNode }) {
  return (
    <div className="band-ic-acts">
      {children}
      <span className="band-ic-sp" />
      {trailing}
    </div>
  );
}
