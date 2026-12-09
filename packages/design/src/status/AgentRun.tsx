import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Icon } from "../icon";
/**
 * AgentRun：Agent 在处理一件事时留在线程末尾的一条只读状态（头像与名字、工作中的电平条、「已用 1 分 20 秒」、
 * 一句话正文、当前动作、步骤）。只认 props：不读 ctx、不发请求；「停止」由宿主放进 `stop` 插槽（宿主侧的
 * `StopTurn` 自带先问再停与权限判断，组件不重做一遍）。
 *
 * 用时在页面上自己走表（`useElapsed`，全页共用一只表，不靠轮询）。
 * 最下面一行「要等多久、能不能先走」：参考时长（`usualMs` / 阶段的 `estimateMinutes`，超过平时 2 倍换「比平时久」）
 * 与长回合的「可以先离开」，规则在 `turnWaitOf`；宿主给了这些字段就有，不用另开。
 * 正文取舍：正在停下 → 「<谁> 点了停止，正在停下…」；带 `say` 的 agent（`turn.say` 给了）→ 不写正文；否则取 `activity.note`；宿主没给 `activity`（旧宿主）退回 `summary`。
 */
import type { MemberView } from "../types";
import { AgentAvatar } from "../ui";
import { useElapsed, useNow } from "./clock";
import { memberDisplayName } from "./member-name";
import { type StallView, durationText, stallNoteOf, turnWaitOf } from "./model";
import { TURN_STATUS_ATTR } from "./on-page";
import "./status.css";

const P = "band-plugin-react-status";

/** 一次回合要画的数据：{@link AgentRun} 只用这些字段，宿主给的回合状态（`TurnState.current`）直接符合。 */
export interface AgentRunTurn {
  /** 回合所属修改请求的 id；`stopOnPage` 时写进 `data-band-turn-status`。 */
  changeRequestId: string;
  /** 在做这件事的 Agent 的 id。 */
  agent: string;
  /** 回合开始的时刻（ISO）；不给就不显示用时。 */
  startedAt?: string | undefined;
  /** 回合摘要：宿主没给 `activity` 时当正文。 */
  summary: string;
  /** 现在在做什么：`note` 是一句给成员看的话，`action` 是「动词 + 路径」。 */
  activity?: { note?: string | undefined; action?: string | undefined } | undefined;
  /** 步骤名；空数组不画步骤列表。 */
  steps: readonly string[];
  /** 正在进行的步骤下标：之前的算做完，之后的算还没到。 */
  step: number;
  /** 有人点了停止、在等收尾；`by` 是点的人的 id。 */
  stopping?: { by: string } | undefined;
  /** 很久没有新进展的判断依据；不给就不提示。 */
  stall?: StallView | undefined;
  /**
   * 给了（哪怕空数组）就是带 `say` 的 agent：对成员说的话在线程里画成它自己的消息（`SayMessage`），状态消息只留工具翻译，
   * 不再写 `activity.note` 与回合摘要那一句。不给（旧 agent、旧宿主）照旧。点了停止时「正在停下」那句照写。
   */
  say?: readonly unknown[] | undefined;
  /** 回合种类：改工坊回合不写「可以先离开」那半句。 */
  kind?: "project" | "workshop-edit" | undefined;
  /** 同工坊同阶段最近成功回合时长的中位数（毫秒）：「一般约 X 分钟」与「比平时久」的依据；不给就只看 `estimateMinutes`。 */
  usualMs?: number | undefined;
  /** 交付后没人需要处理（没有门禁、Agent 自己确认）：「可以先离开」不许诺提醒。 */
  deliveryNotifiesNobody?: true | undefined;
}

export interface AgentRunProps {
  turn: AgentRunTurn;
  /** 成员表：用来把 id 换成显示名；没有（刚开始读）时 Rondo 写「Rondo」，其余写 id。 */
  members: readonly MemberView[] | undefined;
  /** 名字后面的一小段（如「改「讲义」」「回合 #3」）；不给就只写名字。 */
  context?: ReactNode;
  /**
   * 「停止」插槽：放在状态下面，不在读屏播报区里。宿主放自己的 `StopTurn`（先问再停、没有权限不显示）；不给就没有。
   * 正在停下（`turn.stopping`）时不画，那句话已经说明白了。
   */
  stop?: ReactNode;
  /**
   * 页面上这条状态带着「停止」：在外层标 `data-band-turn-status`（值是回合 id），回合栏据此不再重复写一份。
   * 缺省随 `stop` 里有没有真东西（不是 undefined、null、false、空串）；宿主因没有权限没放 `stop`、但仍要占住回合栏的位置时，显式传 true。
   * @default 随 stop 是否存在
   */
  stopOnPage?: boolean;
  /**
   * 卡片最下面一行的入口（轨迹稿 v7：「执行过程」，点开这一回合的完整轨迹）。宿主放自己的按钮；不给就没有这一行。
   * 放在读屏播报区外面，同 `stop`。
   */
  trace?: ReactNode;
  /**
   * 正在停下时那一句换成这句（缺省「<谁> 点了停止，正在停下…」）。立即发送停下当前回合时写清为什么停：
   * 「<谁> 要先做下一条，正在停下…」（插话与排队稿）。
   */
  stopNote?: string | undefined;
  /**
   * 这一回合所在阶段工坊声明的预计时长（阶段的 `estimateMinutes`，`[最短, 最长]` 分钟）：给了就写「一般 3–8 分钟」，
   * 不给退回 `turn.usualMs`。回合状态里只有阶段 id，名字与预计时长在阶段列表里，由宿主查好传进来。
   */
  estimateMinutes?: readonly [number, number] | undefined;
}

export function AgentRun({
  turn,
  members,
  context,
  stop,
  stopOnPage,
  trace,
  stopNote,
  estimateMinutes,
}: AgentRunProps) {
  const who = memberDisplayName(members, turn.agent, "agent");
  const elapsed = useElapsed(turn.startedAt);
  // 长回合：很久没有新进展时把那一句写在动作下面，说清能做什么
  const now = useNow(turn.stall !== undefined || turn.startedAt !== undefined);
  const stallNote = stallNoteOf(turn, now);
  const wait = turnWaitOf(turn, estimateMinutes, now);
  const waitLine = [wait.reference, wait.away].filter(Boolean).join(" · ");
  const note = turn.stopping
    ? (stopNote ?? `${memberDisplayName(members, turn.stopping.by)} 点了停止，正在停下…`)
    : turn.say !== undefined
      ? undefined
      : (turn.activity?.note ?? (turn.activity ? undefined : turn.summary));
  const action = turn.activity?.action;
  const steps = turn.steps.length > 0;
  // 那一句挂进清单：要有一步正在做（step 没越界），且没有人在停下
  const inline = steps && turn.step >= 0 && turn.step < turn.steps.length && !turn.stopping;
  // `stop={can && <StopTurn/>}` 会给出 false：插槽里没有东西就既不标、也不画空容器
  const hasStop = stop !== undefined && stop !== null && stop !== false && stop !== "";
  const marked = stopOnPage ?? hasStop;
  const status = (
    <output
      className={P}
      aria-label={`${who}正在处理`}
      {...(marked ? { [TURN_STATUS_ATTR]: turn.changeRequestId } : {})}
    >
      <span className={`${P}-head`}>
        <AgentAvatar id={turn.agent} members={members} decorative />
        <span className={`${P}-who`}>{who}</span>
        {context && <span className={`${P}-context`}>{context}</span>}
        <span className={`glyph working ${P}-glyph`} aria-hidden="true" />
        <span className={`${P}-spacer`} />
        {elapsed !== null && (
          // 每秒都变：不进读屏的实时播报
          <span className={`${P}-elapsed`} aria-hidden="true">
            已用 {durationText(elapsed)}
          </span>
        )}
      </span>
      {/* 有步骤时画成一张简单清单（轨迹稿 v7）：在做什么那一句挂在正在做的那一步下面，不另起两行。
          步骤都做完了还在收尾（step 越界），或有人点了停止：照旧写正文与动作行，那句话不能丢 */}
      {!inline && note && <span className={`${P}-note`}>{note}</span>}
      {!inline && action && <span className={`${P}-action`}>{action}</span>}
      {/* 「已 N 分钟没有新进展」：正在停下时不再说这句，那句话已经说明白了 */}
      {stallNote && !turn.stopping && <span className={`${P}-stall`}>{stallNote}</span>}
      {steps && (
        <ol className={`${P}-steps`}>
          {turn.steps.map((step, i) => {
            const state = i < turn.step ? "done" : i === turn.step ? "now" : "next";
            const now = inline && state === "now" ? (note ?? action) : undefined;
            return (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: 步骤名可以重复，顺序就是身份。
                key={i}
                {...(state === "now" ? { "aria-current": "step" as const } : {})}
                data-state={state}
              >
                <span className={`${P}-mark`} aria-hidden="true">
                  {state === "done" && <Icon icon={Check} strokeWidth={3} />}
                </span>
                <span className={`${P}-step`}>
                  {step}
                  {/* 读屏不靠划线判断做没做完 */}
                  {state === "done" && <span className="sr-only">（已完成）</span>}
                </span>
                {now && <span className={`${P}-now`}>{now}</span>}
              </li>
            );
          })}
        </ol>
      )}
      {/* 要等多久、能不能先走：清单下面一行小字 */}
      {waitLine && <span className={`${P}-wait`}>{waitLine}</span>}
    </output>
  );
  const showStop = hasStop && !turn.stopping;
  const hasTrace = trace !== undefined && trace !== null && trace !== false && trace !== "";
  if (!showStop && !hasTrace) return status;
  return (
    <>
      {status}
      {showStop && <div className={`${P}-stop`}>{stop}</div>}
      {hasTrace && <div className={`${P}-foot`}>{trace}</div>}
    </>
  );
}
