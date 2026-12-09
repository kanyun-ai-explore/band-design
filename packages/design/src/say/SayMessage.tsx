/**
 * 线程里 agent 对成员说的话（say 通道 note 第 5 节）：流式态与落下的评论是同一个组件，同一个 Markdown 渲染器。
 * 只认 props：不读 ctx、不发请求。
 *
 * - `streaming`：回合还没收尾。名字后写「正在说」，没有任何可见内容时正文位置是一个灰色的「…」；
 *   各次 `say` 收全后整段出现。回合收尾落成评论时调用方换成 `streaming={false}`，位置与文字不动，只去掉「正在说」。
 * - 某次 `say` 的文本全等于 `SAY_REDACTED`（服务端扫描换进来的占位）：这一次画成一行灰字，文案只用常量，不另写。
 * - 读屏：流式中正文区 `aria-live="off"`，不逐字播报；落成评论后由评论列表按普通新消息播报一次。
 *   不放进 `<output>`（那是播报区）。
 */
import { SAY_REDACTED } from "../display-helpers";
import { Markdown } from "../markdown/Markdown";
import { memberDisplayName } from "../status/member-name";
import type { MemberView } from "../types";
import { AgentAvatar } from "../ui";
import "./say-message.css";

const P = "band-say";

/** 一次 `say`。`text` 是已放行的文本；`ended` 为真表示这次收全。 */
export interface SayPart {
  id: string;
  text: string;
  ended?: boolean | undefined;
}

export interface SayMessageProps {
  /** 说话的 Agent 的 id。 */
  agent: string;
  members: readonly MemberView[] | undefined;
  /** 各次 `say`，按发生顺序；落下的评论传一项（`ended`）。 */
  parts: readonly SayPart[];
  /**
   * 回合还没收尾：名字后写「正在说」、正文区不播报。
   * @default false
   */
  streaming?: boolean;
}

/** 这一次要不要画：已放行的字就画出来（放行后不撤回，note 第 2 节）；一个字都没放行的不画。服务端扫描收全后才放行整次，所以正常情况下有字即收全。 */
export function visibleSayParts(parts: readonly SayPart[]): SayPart[] {
  return parts.filter((p) => p.text !== "");
}

export function SayMessage({ agent, members, parts, streaming = false }: SayMessageProps) {
  const who = memberDisplayName(members, agent, "agent");
  const shown = visibleSayParts(parts);
  return (
    <div className={P} data-streaming={streaming ? "true" : undefined}>
      <span className={`${P}-head`}>
        <AgentAvatar id={agent} members={members} decorative />
        {who}
        {streaming && <span className={`${P}-live`}> · 正在说</span>}
      </span>
      <div className={`${P}-body`} {...(streaming ? { "aria-live": "off" as const } : {})}>
        {shown.length === 0
          ? streaming && (
              <span className={`${P}-pending`} aria-hidden="true">
                …
              </span>
            )
          : shown.map((p) =>
              p.text === SAY_REDACTED ? (
                <p key={p.id} className={`${P}-redacted`}>
                  {SAY_REDACTED}
                </p>
              ) : (
                <Markdown key={p.id} text={p.text} breaks />
              ),
            )}
      </div>
    </div>
  );
}
