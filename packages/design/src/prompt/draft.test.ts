import { describe, expect, it } from "vitest";
import {
  type Draft,
  afterSend,
  beforeSend,
  checkFiles,
  emptyDraft,
  filterByQuery,
  formatBytes,
  hasContent,
  parseDraft,
  persistable,
  rejectionText,
  replaceRange,
  toMessageExtras,
  triggerAt,
} from "./draft";
import { ATTACHMENT_LIMITS, attachmentKind } from "./limits";

const f = (name: string, type: string, size: number) => ({ name, type, size });

describe("草稿", () => {
  it("唤起字符要在行首或空白后；/ 只认段首或行首", () => {
    const all = ["@", "#", "/"] as const;
    expect(triggerAt("请 @李", 4, all)).toEqual({ trigger: "@", query: "李", start: 2 });
    expect(triggerAt("a@b", 3, all)).toBeNull();
    expect(triggerAt("请@李", 3, all)).toEqual({ trigger: "@", query: "李", start: 1 });
    expect(triggerAt("大一点，@", 5, all)).toEqual({ trigger: "@", query: "", start: 4 });
    expect(triggerAt("和#2", 3, all)).toEqual({ trigger: "#", query: "2", start: 1 });
    expect(triggerAt("看 #3", 4, all)).toEqual({ trigger: "#", query: "3", start: 2 });
    expect(triggerAt("/dep", 4, all)).toEqual({ trigger: "/", query: "dep", start: 0 });
    expect(triggerAt("第一行\n/pl", 7, all)).toEqual({ trigger: "/", query: "pl", start: 4 });
    expect(triggerAt("左 /右", 4, all)).toBeNull();
    expect(triggerAt("/dep", 4, ["@"])).toBeNull();
  });

  it("替换唤起段并给出新光标", () => {
    expect(replaceRange("请 @李 看", 2, 4, "@李然 ")).toEqual({ text: "请 @李然  看", caret: 6 });
  });

  it("加文件前核限额：个数、图片 5 MB、其他 20 MB、空文件", () => {
    const r = checkFiles(
      [
        f("a.png", "image/png", 6 * 1024 * 1024),
        f("b.pdf", "application/pdf", 6 * 1024 * 1024),
        f("c.txt", "text/plain", 0),
      ],
      0,
      ATTACHMENT_LIMITS,
    );
    expect(r.accepted.map((x) => x.name)).toEqual(["a.png", "b.pdf"]);
    expect(r.rejected.map((x) => x.reason)).toEqual(["是空文件"]);
    const full = checkFiles([f("d.png", "image/png", 1)], 20, ATTACHMENT_LIMITS);
    expect(full.rejected[0]?.reason).toBe("一条消息最多 20 个附件");
    expect(rejectionText(r.rejected)).toContain("没加上");
    expect(rejectionText([])).toBeNull();
  });

  it("图片允许交给上传口压缩，GIF 按文件；合计包含已有附件且边界可收", () => {
    expect(
      checkFiles([f("a.png", "image/png", 6_000_000)], 0, ATTACHMENT_LIMITS).accepted,
    ).toHaveLength(1);
    expect(
      checkFiles([f("a.gif", "image/gif", 19_000_000)], 0, ATTACHMENT_LIMITS).accepted,
    ).toHaveLength(1);
    // 原图超过 20 MB 的要先压缩的图片：浏览器不解码，加入前就拒
    expect(
      checkFiles([f("a.png", "image/png", 21_000_000)], 0, ATTACHMENT_LIMITS).rejected[0]?.reason,
    ).toContain("太大压缩不了");
    const files = [f("a.pdf", "application/pdf", 1_000_000_000), f("b.pdf", "application/pdf", 1)];
    const result = checkFiles(files, 1, ATTACHMENT_LIMITS, 1_000_000_000);
    expect(result.accepted).toEqual([files[0]]);
    expect(result.rejected[0]?.reason).toContain("合计不能超过 2 GB");
  });

  it("自定义总限额小于全局：未超全局的文件也拒收，文案按传入限额写", () => {
    const result = checkFiles([f("a.pdf", "application/pdf", 2_000_000)], 0, {
      ...ATTACHMENT_LIMITS,
      maxTotalBytes: 1_000_000,
    });
    expect(result.accepted).toEqual([]);
    expect(result.rejected).toEqual([{ name: "a.pdf", reason: "一条消息的附件合计不能超过 1 MB" }]);
  });

  it("文件大类与字节显示", () => {
    expect(attachmentKind("a.png", "image/png")).toBe("image");
    expect(attachmentKind("x.ipynb", "")).toBe("notebook");
    expect(attachmentKind("App.vue", "")).toBe("code");
    expect(attachmentKind("教案.pdf", "application/pdf")).toBe("document");
    expect(attachmentKind("a.bin", "application/octet-stream")).toBe("other");
    expect(attachmentKind("报表.xlsx", "")).toBe("document");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1536)).toBe("1.54 KB");
    expect(formatBytes(20_971_520)).toBe("20.97 MB");
  });

  it("候选按前缀优先、其次包含", () => {
    const xs = [{ n: "plan" }, { n: "deploy-preview" }, { n: "preview" }];
    expect(filterByQuery(xs, "pre", (x) => [x.n]).map((x) => x.n)).toEqual([
      "preview",
      "deploy-preview",
    ]);
  });

  it("有内容才能发；存本机只留传完的文件；读回来形状不对当没有", () => {
    const d = emptyDraft();
    expect(hasContent(d)).toBe(false);
    expect(hasContent({ ...d, capabilities: ["plan"] })).toBe(false);
    // 只当背景的引用（整份产物的「发起新版」）单独不算内容，写了字或带了别的东西才算
    const bg = {
      kind: "ref",
      key: "bg",
      label: "发起新版 · 基于 v2",
      versionId: "v2",
      context: true,
    } as const;
    expect(hasContent({ ...d, items: [bg] })).toBe(false);
    expect(hasContent({ ...d, text: "改标题", items: [bg] })).toBe(true);
    expect(hasContent({ ...d, items: [bg, { ...bg, key: "r2", context: undefined }] })).toBe(true);
    expect(toMessageExtras({ ...d, items: [bg] }).refs?.[0]).not.toHaveProperty("context");
    const withFiles = {
      ...d,
      text: "x",
      items: [
        { kind: "file", key: "1", name: "a", size: 1, mime: "", state: "uploading" },
        {
          kind: "file",
          key: "2",
          name: "b",
          size: 1,
          mime: "",
          state: "done",
          attachmentId: "att",
        },
      ],
    } as const;
    expect(
      persistable({ ...withFiles, items: [...withFiles.items] }).items.map((i) => i.key),
    ).toEqual(["2"]);
    expect(parseDraft({ text: 1 })).toBeNull();
    expect(
      parseDraft({ text: "a", items: [{ kind: "nope", key: "k" }], capabilities: [1, "p"] }),
    ).toEqual({
      text: "a",
      items: [],
      capabilities: ["p"],
      connectors: [],
    });
  });
});

describe("toMessageExtras", () => {
  it("引用卡片上给人看的 detail 不随消息发出（MessageRef 是 strict 的）", () => {
    const d: Draft = {
      ...emptyDraft(),
      items: [{ kind: "ref", key: "r", label: "#3 第二段", threadId: "thr_3", detail: "原文" }],
    };
    expect(toMessageExtras(d)).toEqual({ refs: [{ label: "#3 第二段", threadId: "thr_3" }] });
  });

  it("只带传完的文件；文字成带 text 的引用；空字段不写", () => {
    expect(toMessageExtras(emptyDraft())).toEqual({});
    expect(
      toMessageExtras({
        text: "看这些",
        items: [
          {
            kind: "file",
            key: "1",
            name: "a.png",
            size: 1,
            mime: "image/png",
            state: "done",
            attachmentId: "att_1",
          },
          { kind: "file", key: "2", name: "b.png", size: 1, mime: "image/png", state: "failed" },
          {
            kind: "text",
            key: "3",
            label: "users 表结构",
            text: "id int",
            source: "@rush/band-db",
          },
          { kind: "ref", key: "4", label: "#3", threadId: "thr_3" },
          { kind: "ref", key: "5", label: "空引用" },
        ],
        capabilities: ["plan"],
        connectors: [],
      }),
    ).toEqual({
      attachments: ["att_1"],
      refs: [
        { label: "users 表结构", text: "id int", source: "@rush/band-db" },
        { label: "#3", threadId: "thr_3" },
      ],
      capabilities: ["plan"],
    });
  });

  it("发送成功后只去掉发出去的那份：途中新敲的字、新加的附件留着", () => {
    const sent: Draft = {
      text: "改首屏",
      items: [{ kind: "text", key: "t1", label: "粘贴的文本", text: "x" }],
      capabilities: ["deploy-preview"],
      connectors: [],
    };
    expect(afterSend(sent, sent)).toEqual(emptyDraft());
    const cur: Draft = {
      ...sent,
      text: "改首屏 还有按钮",
      items: [...sent.items, { kind: "text", key: "t2", label: "新的", text: "y" }],
    };
    expect(afterSend(sent, cur)).toEqual({
      text: "还有按钮",
      items: [{ kind: "text", key: "t2", label: "新的", text: "y" }],
      capabilities: [],
      connectors: [],
    });
    // 已发的正文被改过：整段留下，不猜
    expect(afterSend(sent, { ...sent, text: "改了" }).text).toBe("改了");
    // 去向（宿主记的 target）跟着发送途中接着写的那一份走；发完全空照旧清掉
    expect(afterSend(sent, { ...cur, target: "analysis" }).target).toBe("analysis");
    const whole: Draft = { ...sent, target: "analysis" };
    expect(afterSend(whole, whole)).toEqual(emptyDraft());
  });

  it("恢复草稿时去向 target 原样带回，空串当没有", () => {
    expect(parseDraft({ text: "a", items: [], target: "analysis" })?.target).toBe("analysis");
    expect(parseDraft({ text: "a", items: [], target: "" })).not.toHaveProperty("target");
  });

  it("恢复草稿时丢掉不是恰好一个目标的引用", () => {
    const d = parseDraft({
      text: "",
      items: [
        { kind: "ref", key: "r0", label: "空" },
        { kind: "ref", key: "r1", label: "线程", threadId: "th" },
        { kind: "ref", key: "r2", label: "两个", threadId: "th", versionId: "v" },
      ],
    });
    expect(d?.items.map((i) => i.key)).toEqual(["r1"]);
    expect(toMessageExtras(d ?? emptyDraft()).refs).toEqual([{ label: "线程", threadId: "th" }]);
  });
});

describe("beforeSend：先清空再发没发成时放回", () => {
  const sent: Draft = {
    text: "改首屏",
    items: [{ kind: "text", key: "t1", label: "粘贴的文本", text: "x" }],
    capabilities: ["deploy-preview"],
    connectors: [],
    target: "analysis",
  };
  it("框里没新东西：原样放回", () => {
    expect(beforeSend(sent, afterSend(sent, sent))).toEqual(sent);
  });
  it("途中新敲的字接在后面，附件与能力去重并回", () => {
    const cur: Draft = {
      text: "还有按钮",
      items: [{ kind: "text", key: "t2", label: "新的", text: "y" }],
      capabilities: ["deploy-preview"],
      connectors: [],
    };
    expect(beforeSend(sent, cur)).toEqual({
      text: "改首屏\n还有按钮",
      items: [...sent.items, ...cur.items],
      capabilities: ["deploy-preview"],
      connectors: [],
      target: "analysis",
    });
  });
});
