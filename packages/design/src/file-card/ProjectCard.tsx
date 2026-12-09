import type { ReactNode } from "react";
/**
 * ProjectCard：一个项目一张卡，批次页、工坊页、首页「最近」、搜索结果共用同一张。
 * 纸沿用 `FileCard` 的几何、圈与选中态，纸上是这个项目「最新的东西」：有产物就是最新一版的缩略图（`art`），
 * 还没有就是题卡（`brief`：建项目时交给 agent 的要求，每个值前写字段名；自由创作用 `prompt`：开场那句话）。
 * 在跑和失败压成纸底一条；纸下是状态符号 + 项目名，阶段条 + 一个词的状态 + 时间。
 * 项目色按 id 从成员头像那组五色里取（`--av1`…`--av5`，不是状态色），不新增 token。
 * 只认 props：缩略图、字段名与值、阶段都由调用方从已有读口给，不读 ctx、不发请求。
 */
import { flowText } from "../display-helpers";
import { StageTrack, StageWord } from "../stage-track/StageTrack";
import type { ProjectFlow } from "../types";
import { Hit, type Open } from "./FileCard";
import "./project-card.css";

/** 项目走到哪：与侧栏、首页同一套状态符号（等你、在跑、排队、失败、完成）。 */
/** `idle`：只是放着，没有状态可说，不画符号。 */
export type ProjectPhase = "gate" | "running" | "queued" | "draft" | "failed" | "done" | "idle";

const GLYPH: Record<ProjectPhase, string> = {
  gate: "needs",
  running: "working",
  queued: "queued",
  draft: "queued",
  failed: "failed",
  done: "done",
  idle: "",
};

/** 阶段条的一格：工坊声明的一个阶段。名字不占字，悬停与读屏给出。 */
export interface ProjectCardStage {
  label: string;
  /** 完成 ok、等你 warn、在跑 accent、失败 bad、还没到灰。 */
  state: "done" | "gate" | "run" | "bad" | "todo";
}

/** 题卡：第一个字段做标题，其余逐行「字段名 值」。字段名取工坊表单里的标题，不写死。 */
export interface ProjectBrief {
  /** `[字段名, 值]`，值的首字画在左上的色块里。 */
  title: readonly [string, string];
  rows?: readonly (readonly [string, string])[];
  /** 链接类字段：`[字段名, 域名]`，只露域名并带外链符号。 */
  link?: readonly [string, string];
}

export interface ProjectCardProps extends Open {
  /** 项目 id：项目色按它取。 */
  id: string;
  name: string;
  phase: ProjectPhase;
  /** 一个词的状态（「等你评审」「第 2 轮」「失败」），阶段条右边。 */
  where: string;
  /** 相对时间，已按 Band 的相对写法写好。 */
  when?: string;
  /** 最新一版的缩略图：满铺的画面或文档缩影，调用方给。 */
  art?: ReactNode;
  brief?: ProjectBrief;
  /** 自由创作的题卡：开场那句话与谁说的。 */
  prompt?: { text: string; who: string };
  /**
   * 还没有缩略图也没有题卡时纸面上的一句话（「排队，等前面的建完」）：小字、最多两行、不带首字色块，
   * 不重复项目名；有 `art`、`brief`、`prompt` 时不画。
   */
  note?: string;
  /** 服务端给的流程进度；未提供时保留原有状态词。 */
  flow?: ProjectFlow | undefined;
  /** @deprecated 旧宿主的阶段条；新调用方传 `flow`。 */
  stages?: readonly ProjectCardStage[];
  /** 在跑时 agent 此刻在干什么；压在纸底一条，带脉动点。 */
  live?: string;
  /** 失败原因；压在纸底一条。 */
  fail?: string;
  /** 工坊名：跨工坊混排时画在纸左上角（同一工坊的页面不给）。 */
  workshop?: string;
  picked?: boolean;
  /** 卡下面的动作（「重试」）：不在链接里面，由调用方画。 */
  action?: ReactNode;
}

/** 项目色：同一个 id 永远同一个，五色循环；两个 id 撞色没关系，它只是区分，不表达状态。 */
export function projectTone(id: string): 1 | 2 | 3 | 4 | 5 {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = (h ^ (h >>> 12)) >>> 0;
  return ((h % 5) + 1) as 1 | 2 | 3 | 4 | 5;
}

export function ProjectCard({
  id,
  name,
  phase,
  where,
  when,
  art,
  brief,
  prompt,
  note,
  flow,
  stages,
  live,
  fail,
  workshop,
  picked,
  action,
  href,
  onOpen,
  className,
  expanded,
}: ProjectCardProps) {
  const strip = phase === "failed" && fail ? fail : live;
  const stripBad = phase === "failed" && fail !== undefined;
  const hasBrief = art === undefined && (brief !== undefined || prompt !== undefined);
  const hasNote = art === undefined && !hasBrief && note !== undefined;
  const sheet = [
    "band-fc-sheet",
    hasBrief || hasNote ? "band-pc-sheet-brief" : "",
    strip ? "has-strip" : "",
    workshop ? "has-badge" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const progress = flow?.stages.length ? flow : undefined;
  const stageText = stages?.length ? `，阶段 ${stages.map((s) => s.label).join("、")}` : "";
  const label = `${name}，${progress ? flowText(progress) : where}${when ? `，${when}` : ""}${strip ? `，${strip}` : ""}${workshop ? `，${workshop}` : ""}${progress ? "" : stageText}${picked ? "，已选" : ""}`;
  return (
    <div className="band-pc">
      <Hit
        href={href}
        onOpen={onOpen}
        expanded={expanded}
        label={label}
        className={
          [picked ? "is-picked" : "", className ?? ""].filter(Boolean).join(" ") || undefined
        }
      >
        <span className="band-fc-file" aria-hidden="true">
          <span className="band-fc-file-shadow" />
          <span className={sheet} style={{ "--pc-tone": `var(--av${projectTone(id)})` } as never}>
            {art !== undefined ? <span className="band-fc-art">{art}</span> : null}
            {hasBrief && brief ? <Brief brief={brief} /> : null}
            {hasBrief && !brief && prompt ? (
              <span className="band-pc-brief is-prompt">
                <span className="band-pc-k">你的要求</span>
                <q>{prompt.text}</q>
                <span className="band-pc-who">{prompt.who}</span>
              </span>
            ) : null}
            {hasNote ? <span className="band-pc-note">{note}</span> : null}
            {workshop ? (
              <span className={art !== undefined ? "band-fc-badge on-art" : "band-fc-badge"}>
                {workshop}
              </span>
            ) : null}
            {strip ? (
              <span className={stripBad ? "band-pc-live is-bad" : "band-pc-live"} title={strip}>
                {stripBad ? null : <span className="band-pc-dot" />}
                <span className="band-pc-live-t">{strip}</span>
              </span>
            ) : null}
          </span>
          <span className="band-fc-ring" />
        </span>
        <span className="band-pc-cap" aria-hidden="true">
          <span className="band-pc-t">
            {GLYPH[phase] ? <span className={`glyph ${GLYPH[phase]}`} /> : null}
            <b>{name}</b>
          </span>
          <span className="band-pc-m">
            {progress ? (
              <span className="band-pc-track">
                <StageTrack flow={progress} size="sm" />
              </span>
            ) : stages?.length ? (
              <span className="band-pc-stages">
                {stages.map((s) => (
                  <i key={s.label} className={s.state} title={s.label} />
                ))}
              </span>
            ) : null}
            <span className="band-pc-where">
              {progress ? <StageWord flow={progress} statusOnly /> : where}
            </span>
            {when ? <span className="band-pc-when">{when}</span> : null}
          </span>
        </span>
      </Hit>
      {action ? <div className="band-pc-act">{action}</div> : null}
    </div>
  );
}

function Brief({ brief }: { brief: ProjectBrief }) {
  const [k, v] = brief.title;
  const first = [...v][0] ?? "";
  return (
    <span className="band-pc-brief">
      <span className="band-pc-mono">{first}</span>
      <span className="band-pc-k">{k}</span>
      <b>{v}</b>
      <span className="band-pc-rows">
        {brief.rows?.map(([rk, rv]) => (
          <span key={rk}>
            <i>{rk}</i>
            <u>{rv}</u>
          </span>
        ))}
        {brief.link ? (
          <span>
            <i>{brief.link[0]}</i>
            <u>{brief.link[1]} ↗</u>
          </span>
        ) : null}
      </span>
    </span>
  );
}
