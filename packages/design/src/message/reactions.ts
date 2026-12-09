/**
 * 消息回应与复制文本的纯逻辑，展示件 `MessageView` 与读 ctx 的 `Message` 共用。
 * 只依赖本包类型，不碰协议包 / 契约包的运行时（`components` 子路径只许带展示件，见 `components.test.ts`）。
 */

/** 六个表情，顺序就是回应菜单里的顺序；与契约包的 `REACTION_EMOJI` 一致（`reactions.test.ts` 对着判）。 */
/** 复制成功的对勾停四拍：展示件与外层共用，不进 `components` 公开面。 */
export const COPIED_MS = 2000;

export const MESSAGE_EMOJI = ["👀", "👍", "❤️", "🎉", "🚀", "🙏"] as const;
export type MessageEmoji = (typeof MESSAGE_EMOJI)[number];

/** 六个表情读屏时的意思（§4.1）。 */
export const MESSAGE_EMOJI_MEANING: Record<MessageEmoji, string> = {
  "👀": "看到了",
  "👍": "同意",
  "❤️": "喜欢",
  "🎉": "庆祝",
  "🚀": "上线",
  "🙏": "谢谢",
};

/** 谁回的：只认 `kind` 与 `id`，名字由调用方经 `nameOf` 给。 */
export interface MessageActor {
  kind: "human" | "agent";
  id: string;
}

/** 一种表情的回应：谁点了它。 */
export interface MessageReaction {
  emoji: MessageEmoji;
  actors: readonly MessageActor[];
}

/** 一个还没落到服务端的回应：发送中先显示（半透明），失败退回原样。 */
export interface PendingReaction {
  on: boolean;
  /** `sending` 等服务端回话；`sent` 服务端成功了、等回应事件把新数据带回来。 */
  state: "sending" | "sent";
}

export interface ShownMessageReaction {
  emoji: MessageEmoji;
  actors: readonly MessageActor[];
  mine: boolean;
  pending: boolean;
}

const same = (a: MessageActor, b: MessageActor) => a.kind === b.kind && a.id === b.id;

export function reactedBy(r: Pick<MessageReaction, "actors"> | undefined, me: MessageActor) {
  return Boolean(r?.actors.some((a) => same(a, me)));
}

/** 把本地未落定的回应叠到服务端给的回应上：加的排到末尾，取消到没人的去掉；顺序照第一次出现。 */
export function mergeMessageReactions(
  live: readonly MessageReaction[] | undefined,
  pending: ReadonlyMap<MessageEmoji, PendingReaction>,
  me: MessageActor,
): ShownMessageReaction[] {
  const out: ShownMessageReaction[] = (live ?? []).map((r) => ({
    emoji: r.emoji,
    actors: [...r.actors],
    mine: reactedBy(r, me),
    pending: false,
  }));
  for (const [emoji, p] of pending) {
    const hit = out.find((r) => r.emoji === emoji);
    if (p.on) {
      if (!hit) out.push({ emoji, actors: [me], mine: true, pending: true });
      else if (!hit.mine) {
        hit.actors = [...hit.actors, me];
        hit.mine = true;
        hit.pending = true;
      }
    } else if (hit?.mine) {
      hit.actors = hit.actors.filter((a) => !same(a, me));
      hit.mine = false;
      hit.pending = true;
    }
  }
  return out.filter((r) => r.actors.length > 0);
}

/** 服务端数据已经和本地意图一致的未落定回应可以丢掉（发送中的不丢：还不知道结果）。 */
export function settledMessagePending(
  live: readonly MessageReaction[] | undefined,
  pending: ReadonlyMap<MessageEmoji, PendingReaction>,
  me: MessageActor,
): MessageEmoji[] {
  return [...pending]
    .filter(([emoji, p]) => {
      if (p.state !== "sent") return false;
      return (
        reactedBy(
          live?.find((r) => r.emoji === emoji),
          me,
        ) === p.on
      );
    })
    .map(([emoji]) => emoji);
}

/** 胶囊上的提示：谁回的。超过 5 人写前三个名字加「等 N 人」（§3.3）。 */
export function whoReacted(
  actors: readonly MessageActor[],
  nameOf: (a: MessageActor) => string,
): string {
  const names = actors.map(nameOf);
  if (names.length > 5) return `${names.slice(0, 3).join("、")}等 ${names.length} 人`;
  return names.join("、");
}

/** 读屏念的：「👀，Rondo 和林晓，按下可添加」。两个人用「和」，多人照提示。 */
export function reactionAriaLabel(
  r: ShownMessageReaction,
  nameOf: (a: MessageActor) => string,
  canReact: boolean,
): string {
  const names = r.actors.map(nameOf);
  const who = names.length === 2 ? `${names[0]}和${names[1]}` : whoReacted(r.actors, nameOf);
  const act = canReact ? (r.mine ? "，按下取消" : "，按下可添加") : "";
  return `${r.emoji}，${who}${act}`;
}

/**
 * 「复制」用的纯文本：去掉 Markdown 记号，保留换行。列表项换成「• 」，代码块只留代码，链接只留文字。
 */
export function plainText(md: string): string {
  let code = false;
  const out: string[] = [];
  for (const line of md.split("\n")) {
    if (/^\s*```/.test(line)) {
      code = !code;
      continue;
    }
    // 代码块里原样保留：`#`、`__x__` 在代码里不是记号
    out.push(code ? line : stripInline(line));
  }
  return out.join("\n");
}

/** 线性时间剥离 `![alt](url)`（image=true）或 `[text](url)`（image=false），避免未闭合括号触发正则二次回溯。 */
function stripLinks(input: string, image: boolean): string {
  const open = image ? "![" : "[";
  let out = "";
  let i = 0;
  while (i < input.length) {
    const start = input.indexOf(open, i);
    if (start === -1) {
      out += input.slice(i);
      break;
    }
    const textStart = start + open.length;
    const closeBracket = input.indexOf("]", textStart);
    if (closeBracket === -1) {
      out += input.slice(i);
      break;
    }
    if ((image || closeBracket > textStart) && input[closeBracket + 1] === "(") {
      const closeParen = input.indexOf(")", closeBracket + 2);
      if (closeParen !== -1) {
        out += input.slice(i, start) + input.slice(textStart, closeBracket);
        i = closeParen + 1;
        continue;
      }
      out += input.slice(i);
      break;
    }
    out += input.slice(i, closeBracket + 1);
    i = closeBracket + 1;
  }
  return out;
}

function stripInline(line: string): string {
  const cleaned = line
    .replace(/^\s{0,3}#{1,6}\s+/, "")
    .replace(/^\s*>\s?/, "")
    .replace(/^(\s*)[-*+]\s+(?:\[[ xX]\]\s+)?/, "$1• ");
  return stripLinks(stripLinks(cleaned, true), false)
    .replace(/`([^`]+)`/g, "$1")
    .replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, "$2")
    .replace(/(^|[^\w*])\*(?=\S)(.+?)(?<=\S)\*(?!\w)/g, "$1$2")
    .replace(/(^|[^\w])_(?=\S)(.+?)(?<=\S)_(?!\w)/g, "$1$2")
    .replace(/~~(.+?)~~/g, "$1");
}

/** 写剪贴板；浏览器不给权限时退回到选中一段文字再复制，都不行返回 false。 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 权限被拒：走下面的退路
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand?.("copy") ?? false;
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
