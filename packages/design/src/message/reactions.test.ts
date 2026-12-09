import { describe, expect, it } from "vitest";
import { formatByteSize } from "../prompt/limits";
import { fileExt, formatBytes } from "./file-format";
import {
  MESSAGE_EMOJI,
  MESSAGE_EMOJI_MEANING,
  type PendingReaction,
  mergeMessageReactions,
  plainText,
  settledMessagePending,
  whoReacted,
} from "./reactions";

const EXPECTED_EMOJI = ["👀", "👍", "❤️", "🎉", "🚀", "🙏"] as const;

describe("展示件的常量与格式化口径", () => {
  it("六个表情固定集合与顺序不变，每个都有说法", () => {
    expect([...MESSAGE_EMOJI]).toEqual([...EXPECTED_EMOJI]);
    for (const e of MESSAGE_EMOJI) expect(MESSAGE_EMOJI_MEANING[e]).toBeTruthy();
  });

  it("formatBytes 与 formatByteSize 逐档一致", () => {
    for (const n of [0, 1, 512, 999, 1000, 1500, 999_999, 1e6, 1_234_567, 1e9, 5e10])
      expect(formatBytes(n), String(n)).toBe(formatByteSize(n));
  });

  it("fileExt：扩展名大写，没有写「文件」", () => {
    expect(fileExt("封面.png")).toBe("PNG");
    expect(fileExt("README")).toBe("文件");
    expect(fileExt("a.tar.gz")).toBe("GZ");
  });
});

describe("展示件的回应合并（泛型版，不认契约包类型）", () => {
  const me = { kind: "human", id: "zhou" } as const;
  const rondo = { kind: "agent", id: "rondo" } as const;
  it("本地加的叠上去排末尾、取消到没人的去掉；同 id 的人与 Agent 不混", () => {
    const live = [
      { emoji: "👀" as const, actors: [rondo] },
      { emoji: "🎉" as const, actors: [me] },
    ];
    const p = new Map<"👀" | "🎉" | "👍", PendingReaction>([
      ["🎉", { on: false, state: "sending" }],
      ["👍", { on: true, state: "sending" }],
    ]);
    expect(mergeMessageReactions(live, p, me).map((r) => [r.emoji, r.mine, r.pending])).toEqual([
      ["👀", false, false],
      ["👍", true, true],
    ]);
    expect(mergeMessageReactions(live, new Map(), { kind: "agent", id: "zhou" })[1]?.mine).toBe(
      false,
    );
  });
  it("服务端数据已经带上我的回应时，本地未落定的「加」不再叠第二份", () => {
    const live = [{ emoji: "👍" as const, actors: [me] }];
    const p = new Map<"👍", PendingReaction>([["👍", { on: true, state: "sending" }]]);
    const shown = mergeMessageReactions(live, p, me);
    expect(shown).toHaveLength(1);
    expect(shown[0]?.actors).toEqual([me]);
    expect(shown[0]?.pending).toBe(false);
  });
  it("只有请求成功（sent）且数据已一致的才算落定", () => {
    const live = [{ emoji: "👍" as const, actors: [me] }];
    const p = new Map<"👍" | "🚀", PendingReaction>([
      ["👍", { on: true, state: "sent" }],
      ["🚀", { on: true, state: "sending" }],
    ]);
    expect(settledMessagePending(live, p, me)).toEqual(["👍"]);
  });
  it("whoReacted：五人以内全写，超过写前三个加「等 N 人」", () => {
    const names = (a: { id: string }) => a.id;
    const ids = ["a", "b", "c", "d", "e", "f"].map((id) => ({ kind: "human" as const, id }));
    expect(whoReacted(ids.slice(0, 5), names)).toBe("a、b、c、d、e");
    expect(whoReacted(ids, names)).toBe("a、b、c等 6 人");
  });
  it("plainText 去 Markdown 记号，代码块原样", () => {
    expect(plainText("# 标题\n- **粗** [链接](http://x) ![图](http://img)\n```\n# 不动\n```")).toBe(
      "标题\n• 粗 链接 图\n# 不动",
    );
    expect(plainText("[]() [a] ![b](u) [c](v)")).toBe("[]() [a] b c");
    // 未闭合括号重复序列保持线性时间
    const unclosed = "![\\".repeat(5_000);
    expect(plainText(unclosed)).toBe(unclosed);
    const unclosedParen = "![](".repeat(5_000);
    expect(plainText(unclosedParen)).toBe(unclosedParen);
  });
});
