import { describe, expect, it } from "vitest";
import { durationText, isHumanReceipt, receiptFooter } from "./model";

describe("用时", () => {
  it.each([
    [0, "0 秒"],
    [400, "1 秒"],
    [40_000, "40 秒"],
    [60_000, "1 分"],
    [192_000, "3 分 12 秒"],
    [3_600_000, "1 小时"],
    [3_900_000, "1 小时 5 分"],
    [-5, "0 秒"],
    [Number.NaN, "0 秒"],
  ])("%s 毫秒念作 %s", (ms, text) => {
    expect(durationText(ms)).toBe(text);
  });
});

describe("回执页脚", () => {
  const receipt = (over: Record<string, unknown>) =>
    ({
      kind: "receipt",
      receipt: {
        changeRequestId: "cr",
        turnId: "turn",
        outcome: "changed",
        files: ["a.md", "b.md"],
        durationMs: 192_000,
        ...over,
      },
    }) as never;
  it("按结论写", () => {
    expect(receiptFooter(receipt({}))).toBe("用了 3 分 12 秒，改了 2 个文件");
    expect(receiptFooter(receipt({ files: [] }))).toBe("用了 3 分 12 秒，改好了");
    // 第一版：回执正文已经说了做好，页脚只写用时（不说「改」，文件数不念）
    expect(receiptFooter(receipt({ firstVersion: true }))).toBe("用了 3 分 12 秒");
    expect(receiptFooter(receipt({ outcome: "no-change", files: [], durationMs: 40_000 }))).toBe(
      "用了 40 秒，没有改文件",
    );
    expect(receiptFooter(receipt({ outcome: "needs-input", durationMs: 65_000 }))).toBe(
      "用了 1 分 5 秒，等待回答",
    );
    expect(
      receiptFooter(receipt({ outcome: "upstream", suggestUpstream: "script" }), (s) =>
        s === "script" ? "脚本" : s,
      ),
    ).toBe("用了 3 分 12 秒，建议回到「脚本」改");
  });
  it("旧回执没有用时、不是回执：不写", () => {
    expect(receiptFooter(receipt({ durationMs: undefined }))).toBeNull();
    expect(receiptFooter({ kind: "comment" } as never)).toBeNull();
  });
});

describe("人工回执（人交版本带的回执）", () => {
  // 引擎 #applyHumanReceipt 写出的形状：没有 turnId、没有 durationMs，结论只有 changed，锚在人交的版本上
  const human = (over: Record<string, unknown> = {}) =>
    ({
      kind: "receipt",
      receipt: { outcome: "changed", files: [], versionId: "a1@h2", ...over },
    }) as Parameters<typeof receiptFooter>[0];

  it("页脚写「交了 <版本名>」；解不出版本名写「交了新版本」", () => {
    expect(
      receiptFooter(human(), undefined, (id) => (id === "a1@h2" ? "第 2 轮" : undefined)),
    ).toBe("交了第 2 轮");
    expect(receiptFooter(human(), undefined, (id) => (id === "a1@h2" ? "v2" : undefined))).toBe(
      "交了 v2",
    );
    expect(receiptFooter(human(), undefined, () => undefined)).toBe("交了新版本");
    expect(receiptFooter(human())).toBe("交了新版本");
  });

  it("只认人交版本的形状：有 turnId、有用时、不是 changed、没有版本、不是回执，都不算", () => {
    expect(isHumanReceipt(human())).toBe(true);
    expect(isHumanReceipt(human({ turnId: "t1" }))).toBe(false);
    expect(isHumanReceipt(human({ durationMs: 1000 }))).toBe(false);
    expect(isHumanReceipt(human({ outcome: "no-change" }))).toBe(false);
    expect(isHumanReceipt(human({ versionId: undefined }))).toBe(false);
    expect(isHumanReceipt({ kind: "comment", receipt: undefined })).toBe(false);
  });

  it("Agent 回执的页脚不受影响：没有用时仍是 null，有用时照旧写用时", () => {
    expect(receiptFooter(human({ turnId: "t1" }))).toBeNull();
    expect(receiptFooter(human({ turnId: "t1", durationMs: 192_000 }))).toBe(
      "用了 3 分 12 秒，改好了",
    );
  });
});
