// @vitest-environment jsdom
import { createHash } from "node:crypto";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NETWORK_LOST_CODE } from "../errors";
import type { MemberView } from "../types";
import {
  type AttachSource,
  PromptInput,
  type PromptInputProps,
  type Uploader,
} from "./PromptInput";
import { type Draft, emptyDraft } from "./draft";
import { ATTACHMENT_LIMITS, MESSAGE_REF_TEXT_MAX } from "./limits";

afterEach(cleanup);

const members: MemberView[] = [
  { actor: { kind: "human", id: "liran" }, displayName: "李然", roles: ["owner"] },
  { actor: { kind: "agent", id: "rondo" }, displayName: "Rondo", roles: [] },
];

/** 受控包一层，拿到每次草稿。 */
function Host({
  draft: initialDraft,
  ...p
}: Partial<PromptInputProps> & { onSubmit: PromptInputProps["onSubmit"] }) {
  const [draft, setDraft] = useState<Draft>(() => initialDraft ?? emptyDraft());
  return (
    <PromptInput
      variant="prompt"
      label="对话"
      draft={draft}
      onDraft={setDraft}
      mentions={{ members }}
      {...p}
    />
  );
}

/** 手动控制的上传：测试决定什么时候成功或失败。 */
function manualUploader() {
  const calls: { file: File; resolve(id: string, name?: string): void; reject(e: Error): void }[] =
    [];
  const up: Uploader = {
    limits: ATTACHMENT_LIMITS,
    upload: (file) =>
      new Promise((res, rej) =>
        calls.push({ file, resolve: (id, name) => res({ attachmentId: id, name }), reject: rej }),
      ),
  };
  return { up, calls };
}

const box = () => screen.getByRole("combobox", { name: "对话" }) as HTMLTextAreaElement;
const type = (text: string) =>
  fireEvent.change(box(), { target: { value: text, selectionStart: text.length } });
const png = (name = "截图.png", size = 10) =>
  new File([new Uint8Array(size)], name, { type: "image/png" });
const paste = (files: File[], text = "") =>
  fireEvent.paste(box(), { clipboardData: { files, getData: () => text } });

describe("PromptInput", () => {
  it("「+」菜单：上传和每个导入源都带图标位（没 logo 的回落通用图标），没图标的项留同宽空位", () => {
    const source = (label: string, logo?: string) => ({
      label,
      ...(logo ? { logo } : {}),
      connected: async () => true,
      read: async () => ({ attachmentId: "a", name: "n" }) as never,
      manage: () => {},
    });
    render(
      <Host
        onSubmit={vi.fn()}
        attach={manualUploader().up}
        externalImport={[source("Docz", "data:image/png;base64,AAAA"), source("石墨")]}
        plusMenuItems={[{ id: "q", label: "在对话里引用", onSelect: () => {} }]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "添加文件、来源与在对话里引用" }));
    const slot = (name: RegExp) =>
      screen.getByRole("menuitem", { name }).querySelector(".band-plugin-react-prompt-ico");
    expect(slot(/上传文件/)?.querySelector("svg.lucide-file-up")).toBeTruthy();
    expect(slot(/从 Docz 导入/)?.querySelector("image")).toBeTruthy();
    expect(slot(/从石墨导入/)?.querySelector("svg")).toBeTruthy();
    const empty = slot(/在对话里引用/);
    expect(empty).toBeTruthy();
    expect(empty?.childElementCount).toBe(0);
  });

  it("「+」的可及名与悬浮提示写出菜单里真正能添加的内容", () => {
    const source: AttachSource = {
      id: "db-table",
      label: "从数据库添加",
      source: "@rush/band-db",
      mount: () => () => {},
    };
    render(
      <Host
        onSubmit={vi.fn()}
        attach={manualUploader().up}
        sources={[source]}
        capabilities={{ list: [{ id: "q", name: "查询", kind: "skill" }] }}
        connectors={{ list: [{ id: "lin", name: "Linear", builtIn: false, authorized: true }] }}
        plusMenuItems={[{ id: "quote", label: "在对话里引用", onSelect: vi.fn() }]}
      />,
    );
    const name = "添加文件、来源、能力、连接器与在对话里引用";
    const plus = screen.getByRole("button", { name });
    expect(plus.getAttribute("title")).toMatch(
      /^添加文件（(?:⌘|Ctrl\+)U）、来源、能力、连接器与在对话里引用$/,
    );
    fireEvent.click(plus);
    expect(screen.getByRole("menu", { name })).toBeTruthy();
  });

  it("长粘贴：缺省折成「粘贴的文本」条目；foldPaste=false 不折、不拦，留给输入框粘进正文", () => {
    const long = "需".repeat(3000);
    const folded = vi.fn();
    const { unmount } = render(<Host onSubmit={folded} />);
    expect(fireEvent.paste(box(), { clipboardData: { files: [], getData: () => long } })).toBe(
      false,
    );
    expect(screen.getByText("粘贴的文本 · 1 行")).toBeTruthy();
    unmount();
    render(<Host onSubmit={vi.fn()} foldPaste={false} />);
    // 没拦（返回 true = 没 preventDefault），浏览器照常把字粘进输入框
    expect(fireEvent.paste(box(), { clipboardData: { files: [], getData: () => long } })).toBe(
      true,
    );
    expect(screen.queryByText(/粘贴的文本/)).toBeNull();
    const huge = "需".repeat(MESSAGE_REF_TEXT_MAX + 1);
    expect(fireEvent.paste(box(), { clipboardData: { files: [], getData: () => huge } })).toBe(
      true,
    );
    expect(screen.queryByText(/太长/)).toBeNull();
  });

  it("回合在跑（给了 stop）：空框时发送键是停止键，点了报一声；一打字变回发送键，清空又变回停止键", async () => {
    const onStop = vi.fn();
    const onSubmit = vi.fn(async (_d: Draft) => undefined);
    render(<Host onSubmit={onSubmit} stop={{ onStop, label: "停止这一回合" }} />);
    const stopKey = screen.getByRole("button", { name: "停止这一回合" });
    expect(stopKey.hasAttribute("data-stop")).toBe(true);
    expect((stopKey as HTMLButtonElement).disabled).toBe(false);
    expect(screen.queryByRole("button", { name: "发送" })).toBeNull();
    fireEvent.click(stopKey);
    expect(onStop).toHaveBeenCalledOnce();
    // 空框按 Enter 不停也不发：停止只走按键
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(onStop).toHaveBeenCalledOnce();
    const host = () => document.querySelector("[data-band-stop-host]");
    expect(host()).not.toBeNull();
    type("补一句");
    expect(screen.queryByRole("button", { name: "停止这一回合" })).toBeNull();
    // 打字时停止键变回发送键，框照样标着给了停止键：页面上别处的「停止」不趁机冒出来
    expect(host()).not.toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "发送" }));
    });
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onStop).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "停止这一回合" })).toBeTruthy();
  });

  it("prompt：Enter 发送、Shift+Enter 与输入法组字不发；发出后清空", async () => {
    const onSubmit = vi.fn();
    render(<Host onSubmit={onSubmit} />);
    type("首屏改一下");
    fireEvent.keyDown(box(), { key: "Enter", shiftKey: true });
    fireEvent.keyDown(box(), { key: "Enter", keyCode: 229 });
    expect(onSubmit).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.keyDown(box(), { key: "Enter" });
    });
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ text: "首屏改一下" }));
    expect(box().value).toBe("");
  });

  it("正文空着：发送键灰、回车不发；required 时能按，按了不发，正文标红、焦点回去、告诉宿主，填上字就消", async () => {
    const onSubmit = vi.fn();
    const onMissing = vi.fn();
    const { unmount } = render(<Host onSubmit={onSubmit} />);
    expect(screen.getByRole("button", { name: "发送" }).hasAttribute("disabled")).toBe(true);
    unmount();
    render(<Host onSubmit={onSubmit} required onMissing={onMissing} />);
    const send = screen.getByRole("button", { name: "发送" });
    expect(send.hasAttribute("disabled")).toBe(false);
    expect(box().getAttribute("aria-invalid")).toBeNull();
    fireEvent.click(send);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onMissing).toHaveBeenCalledTimes(1);
    expect(box().getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(box());
    // 回车同样当成点了发送
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(onMissing).toHaveBeenCalledTimes(2);
    type("首屏改一下");
    expect(box().getAttribute("aria-invalid")).toBeNull();
    await act(async () => {
      fireEvent.click(send);
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onMissing).toHaveBeenCalledTimes(2);
    // 发出去后框清空：不当成又没填，不标红（发完不跳走的宿主）
    expect(box().value).toBe("");
    expect(box().getAttribute("aria-invalid")).toBeNull();
  });

  it("allowEmpty：透传给 Composer，空草稿可点发送和 Enter 提交", async () => {
    const onSubmit = vi.fn();
    render(<Host onSubmit={onSubmit} allowEmpty />);
    const send = screen.getByRole("button", { name: "发送" }) as HTMLButtonElement;
    expect(send.disabled).toBe(false);
    await act(async () => {
      fireEvent.click(send);
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await act(async () => {
      fireEvent.keyDown(box(), { key: "Enter" });
    });
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it.each(["prompt", "comment", "reply"] as const)(
    "%s：组字中的 ⌘Enter / Ctrl+Enter 不发（回车不随组合键放行），组字结束后才发",
    async (variant) => {
      const onSubmit = vi.fn();
      render(<Host variant={variant} onSubmit={onSubmit} />);
      type("yijian");
      for (const mod of [{ metaKey: true }, { ctrlKey: true }])
        fireEvent.keyDown(box(), { key: "Enter", keyCode: 229, isComposing: true, ...mod });
      expect(onSubmit).not.toHaveBeenCalled();
      type("意见");
      await act(async () => {
        fireEvent.keyDown(box(), { key: "Enter", metaKey: true });
      });
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ text: "意见" }));
    },
  );

  // 走查 B6：同屏两个框（「在这一刻评论」与右栏对话框）的 Enter 意思一样，都是发送；Shift+Enter 换行
  it.each(["prompt", "comment", "reply"] as const)(
    "%s：Enter 发送，Shift+Enter 换行",
    async (variant) => {
      const onSubmit = vi.fn();
      render(<Host variant={variant} onSubmit={onSubmit} />);
      type("意见");
      fireEvent.keyDown(box(), { key: "Enter", shiftKey: true });
      expect(onSubmit).not.toHaveBeenCalled();
      await act(async () => {
        fireEvent.keyDown(box(), { key: "Enter" });
      });
      expect(onSubmit).toHaveBeenCalledTimes(1);
    },
  );

  it("底栏的动词跟着按钮走：按钮写「打回」，说明也写「Enter 打回」", () => {
    render(<Host variant="reply" submitText="打回" onSubmit={vi.fn()} />);
    expect(screen.getByText("Enter 打回，Shift+Enter 换行")).toBeTruthy();
  });

  it.each(["prompt", "comment", "reply"] as const)(
    "%s：底栏的按键说明写「Enter 发送，Shift+Enter 换行」，不再写 ⌘Enter",
    (variant) => {
      render(<Host variant={variant} onSubmit={vi.fn()} />);
      expect(screen.getByText("Enter 发送，Shift+Enter 换行")).toBeTruthy();
      expect(screen.queryByText(/⌘Enter|Ctrl\+Enter/)).toBeNull();
    },
  );

  it("onSubmit 返回 false：没发出去，草稿和附件原样留着，也不写错误", async () => {
    const { up, calls } = manualUploader();
    render(<Host onSubmit={() => Promise.resolve(false)} attach={up} />);
    type("先填仓库");
    paste([png()]);
    await act(async () => {
      calls[0]?.resolve("att_1");
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "发送" }));
    });
    expect(box().value).toBe("先填仓库");
    expect(screen.getByRole("list", { name: "附件" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("发送失败：草稿留着，错误写在上方", async () => {
    render(<Host onSubmit={() => Promise.reject(new Error("网络断了"))} />);
    type("留着我");
    await act(async () => {
      fireEvent.keyDown(box(), { key: "Enter" });
    });
    expect(screen.getByRole("alert").textContent).toContain("网络断了");
    expect(box().value).toBe("留着我");
  });

  it("@ 候选：上下键选、Enter 插入，不发送", () => {
    const onSubmit = vi.fn();
    render(<Host onSubmit={onSubmit} />);
    type("请 @");
    expect(screen.getByRole("listbox").textContent).toContain("李然");
    fireEvent.keyDown(box(), { key: "ArrowDown" });
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(box().value).toBe("请 @Rondo ");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("@ 候选：组字期间不按半截拼音找，选成字再找", () => {
    render(<Host onSubmit={vi.fn()} />);
    type("请 @");
    fireEvent.compositionStart(box());
    // 「zh」谁也匹配不上：按它找候选就关了
    type("请 @zh");
    expect(screen.getByRole("listbox").textContent).toContain("李然");
    expect(screen.getByRole("listbox").textContent).toContain("Rondo");
    type("请 @李");
    fireEvent.compositionEnd(box());
    expect(screen.getByRole("listbox").textContent).toContain("李然");
    expect(screen.getByRole("listbox").textContent).not.toContain("Rondo");
  });

  it("/ 选能力：正文里的 /查询 去掉，能力成 chip，可移除", () => {
    render(
      <Host
        onSubmit={vi.fn()}
        capabilities={{
          list: [
            { id: "deploy-preview", name: "deploy-preview", kind: "skill", description: "发预览" },
          ],
        }}
      />,
    );
    type("/dep");
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(box().value).toBe("");
    expect(screen.getByRole("list", { name: "引用、能力与连接器" }).textContent).toContain(
      "deploy-preview",
    );
    fireEvent.click(screen.getByRole("button", { name: "移除 deploy-preview" }));
    expect(screen.queryByRole("list", { name: "引用、能力与连接器" })).toBeNull();
  });

  it("粘贴图片成附件并上传；传完前点发送会等，传完自动发", async () => {
    const { up, calls } = manualUploader();
    const onSubmit = vi.fn();
    render(<Host onSubmit={onSubmit} attach={up} />);
    paste([png()]);
    expect(calls).toHaveLength(1);
    expect(screen.getByRole("button", { name: "截图.png，上传中 0%" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "发送" }));
    expect(onSubmit).not.toHaveBeenCalled();
    const waiting = screen.getByRole("button", { name: /等 1 个附件传完就发送/ });
    expect(waiting.getAttribute("title")).toBe("等 1 个附件传完就发送，再点一次取消");
    expect(waiting.querySelector(".band-plugin-react-prompt-ring")).toBeTruthy();
    expect(waiting.querySelector(".lucide")).toBeNull();
    await act(async () => {
      calls[0]?.resolve("att_1");
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const sent = onSubmit.mock.calls[0]?.[0] as Draft;
    expect(sent.items).toEqual([
      expect.objectContaining({ kind: "file", state: "done", attachmentId: "att_1" }),
    ]);
  });

  it("等附件时额度用完（宿主刷新用量、模型按钮暂时禁用）：传完也不自动发，等待停下", async () => {
    const { up, calls } = manualUploader();
    const onSubmit = vi.fn();
    const model = (ratio: number, disabled = false) => ({
      groups: [
        {
          title: "这个项目的 key",
          keys: [
            {
              id: "mg",
              name: "我的团队网关",
              from: "Band 开通",
              models: [{ id: "ds", name: "DeepSeek" }],
              usage: { used: "$100", total: "$200", ratio },
            },
          ],
        },
      ],
      value: { key: "mg", model: "ds" },
      onChange: vi.fn(),
      disabled,
    });
    const { rerender } = render(<Host onSubmit={onSubmit} attach={up} model={model(0.5)} />);
    paste([png()]);
    fireEvent.click(screen.getByRole("button", { name: "发送" }));
    expect(screen.getByRole("button", { name: /等 1 个附件传完就发送/ })).toBeTruthy();
    rerender(<Host onSubmit={onSubmit} attach={up} model={model(1, true)} />);
    await act(async () => {
      calls[0]?.resolve("att_1");
    });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /等 \d+ 个附件传完/ })).toBeNull();
  });

  it("大文件分片上传断网：写「已传 N%，可继续」，按钮叫「继续」，点了进度不归零、接着传（成员大文件分片 note 决定 12）", async () => {
    const calls: { onProgress(p: number): void; resolve(): void; reject(e: unknown): void }[] = [];
    const up: Uploader = {
      limits: ATTACHMENT_LIMITS,
      upload: (_file, o) =>
        new Promise((res, rej) =>
          calls.push({
            onProgress: o.onProgress,
            resolve: () => res({ attachmentId: "att_big" }),
            reject: rej,
          }),
        ),
    };
    render(<Host onSubmit={vi.fn()} attach={up} />);
    const big = new File([new Uint8Array(20_000_001)], "剪辑.mp4", { type: "video/mp4" });
    paste([big]);
    await act(async () => {
      calls[0]?.onProgress(0.43);
      calls[0]?.reject(Object.assign(new Error("网络断了"), { code: NETWORK_LOST_CODE }));
    });
    expect(screen.getByRole("button", { name: "剪辑.mp4，已传 43%，可继续" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "继续" }));
    expect(calls).toHaveLength(2);
    expect(screen.getByRole("button", { name: "剪辑.mp4，上传中 43%" })).toBeTruthy();
    await act(async () => {
      calls[1]?.resolve();
    });
    expect(screen.queryByRole("button", { name: "继续" })).toBeNull();
  });

  it("小文件断网照旧：写「没传上去」，按钮叫「重试」", async () => {
    const { up, calls } = manualUploader();
    render(<Host onSubmit={vi.fn()} attach={up} />);
    paste([png()]);
    await act(async () => {
      calls[0]?.reject(Object.assign(new Error("网络断了"), { code: NETWORK_LOST_CODE }));
    });
    expect(screen.getByRole("button", { name: "重试" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "继续" })).toBeNull();
  });

  it("上传失败不发送，给重试；重试成功后能发", async () => {
    const { up, calls } = manualUploader();
    const onSubmit = vi.fn();
    render(<Host onSubmit={onSubmit} attach={up} />);
    paste([png()]);
    await act(async () => {
      calls[0]?.reject(new Error("超时"));
    });
    // 原因写在输入框上方：图片卡片只有缩略图，写不下
    expect(screen.getByRole("alert").textContent).toBe("「截图.png」没传上去：超时");
    fireEvent.click(screen.getByRole("button", { name: "发送" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain("1 个附件没传上去：重试或移除后再发");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    expect(calls).toHaveLength(2);
    await act(async () => {
      calls[1]?.resolve("att_2");
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "发送" }));
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("上传到一半输入框卸载（草稿留在宿主手里）：再挂上时那项标成没传完、说移除后重新添加，不卡在等附件；传完的不动", async () => {
    const { up, calls } = manualUploader();
    const onSubmit = vi.fn();
    let toggle: (on: boolean) => void = () => {};
    /** 宿主持有草稿，输入框可以卸下再挂上（对话框在普通模式和补发模式之间切换就是这样）。 */
    function Swap() {
      const [draft, setDraft] = useState<Draft>(emptyDraft());
      const [on, setOn] = useState(true);
      toggle = setOn;
      return on ? (
        <PromptInput
          variant="prompt"
          label="对话"
          draft={draft}
          onDraft={setDraft}
          onSubmit={onSubmit}
          attach={up}
          mentions={{ members }}
        />
      ) : null;
    }
    render(<Swap />);
    paste([png("已传完.png"), png("传一半.png")]);
    await act(async () => {
      calls[0]?.resolve("att_1");
    });
    act(() => toggle(false));
    act(() => toggle(true));
    expect(screen.getByRole("alert").textContent).toBe(
      "「传一半.png」没传上去：上传没完成，请移除后重新添加",
    );
    expect(screen.queryByRole("button", { name: /等 \d+ 个附件传完/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "重试" })).toBeNull();
    // 按发送：不发，提示只说移除后重新添加，不叫人去点没有的「重试」
    type("照这张改");
    fireEvent.click(screen.getByRole("button", { name: "发送" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain("1 个附件没传上去：移除后重新添加");
    expect(screen.getByRole("alert").textContent).not.toContain("重试");
    fireEvent.click(screen.getByRole("button", { name: "移除 传一半.png" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "发送" }));
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect((onSubmit.mock.calls[0]?.[0] as Draft).items).toEqual([
      expect.objectContaining({ name: "已传完.png", state: "done", attachmentId: "att_1" }),
    ]);
  });

  it("已经失败（断网）的条目在输入框卸载后再挂上：也改成移除后重新添加，整框只有这一行、没有「重试」", async () => {
    const { up, calls } = manualUploader();
    let toggle: (on: boolean) => void = () => {};
    function Swap() {
      const [draft, setDraft] = useState<Draft>(emptyDraft());
      const [on, setOn] = useState(true);
      toggle = setOn;
      return on ? (
        <PromptInput
          variant="prompt"
          label="对话"
          draft={draft}
          onDraft={setDraft}
          onSubmit={vi.fn()}
          attach={up}
          mentions={{ members }}
        />
      ) : null;
    }
    render(<Swap />);
    paste([png("断网.png")]);
    await act(async () => {
      calls[0]?.reject(Object.assign(new Error("Failed to fetch"), { code: NETWORK_LOST_CODE }));
    });
    expect(screen.getByRole("alert").textContent).toContain("点重试");
    act(() => toggle(false));
    act(() => toggle(true));
    type("照这张改");
    fireEvent.click(screen.getByRole("button", { name: "发送" }));
    const alert = screen.getByRole("alert");
    expect([...alert.querySelectorAll("span > span")].map((s) => s.textContent)).toEqual([
      "1 个附件没传上去：移除后重新添加",
      "「断网.png」没传上去：上传没完成，请移除后重新添加",
    ]);
    expect(alert.textContent).not.toContain("重试");
    expect(screen.queryByRole("button", { name: "重试" })).toBeNull();
  });

  it("没传上去的原因整句写在上方：原因相同的合成一行，不同的各一行，最多两行；网络断了写「点重试」", async () => {
    const { up, calls } = manualUploader();
    render(<Host onSubmit={vi.fn()} attach={up} />);
    paste([png("a.png"), png("b.png"), png("c.png"), png("d.png")]);
    const quota =
      "首页最多先放 40 个还没用上的附件，现在满了。用它们新建项目就会腾出位置，不用的大约 5 小时后自动清掉。";
    await act(async () => {
      calls[0]?.reject(new Error(quota));
      calls[1]?.reject(new Error(quota));
      calls[2]?.reject(Object.assign(new Error("Failed to fetch"), { code: NETWORK_LOST_CODE }));
      calls[3]?.reject(new Error("图片不能超过 5 MB"));
    });
    const lines = [...screen.getByRole("alert").querySelectorAll("span > span")].map(
      (s) => s.textContent,
    );
    expect(lines).toEqual([
      `「a.png」、「b.png」没传上去：${quota}`,
      "「c.png」没传上去：网络断了，点重试",
      "还有 1 个没传上去",
    ]);
    // 移掉一个，它那一行跟着没了
    fireEvent.click(screen.getByRole("button", { name: "移除 c.png" }));
    expect(screen.getByRole("alert").textContent).toContain("「d.png」没传上去：图片不能超过 5 MB");
  });

  it("上限提示统一写「单个 X、合计 Y 以内」，不分图片和其他（图片超限会先压缩）", () => {
    const { up } = manualUploader();
    const { container } = render(<Host onSubmit={vi.fn()} attach={up} />);
    const hint = "单个 1 GB、合计 2 GB 以内";
    fireEvent.click(screen.getByRole("button", { name: "添加文件" }));
    const item = screen.getByRole("menuitem", { name: /上传文件/ });
    expect(item.textContent).toContain(hint);
    expect(item.textContent).not.toContain("图片");
    fireEvent.keyDown(item, { key: "Escape" });
    const root = container.firstElementChild as HTMLElement;
    fireEvent.dragEnter(root, { dataTransfer: { types: ["Files"] } });
    const layer = container.querySelector(".band-plugin-react-prompt-drop");
    expect(layer?.textContent).toBe(`松开添加 · ${hint}，最多 20 个`);
  });

  it("分落点：拖进来按块显示，松在哪块走哪块；不写 onDrop 的块照常加成附件", () => {
    const { up, calls } = manualUploader();
    const discuss = vi.fn();
    const { container } = render(
      <Host
        onSubmit={vi.fn()}
        attach={up}
        dropTargets={[
          { id: "rondo", label: "交给 Rondo 接着做" },
          { id: "discuss", label: "发起讨论", onDrop: discuss },
        ]}
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    const file = png("稿.png");
    const drag = { dataTransfer: { types: ["Files"], files: [file] } };
    fireEvent.dragEnter(root, drag);
    const blocks = container.querySelectorAll(".band-plugin-react-prompt-drop-target");
    expect(Array.from(blocks, (b) => b.querySelector("b")?.textContent)).toEqual([
      "交给 Rondo 接着做",
      "发起讨论",
    ]);
    // 没悬到哪块时第一块亮
    expect(blocks[0]?.hasAttribute("data-on")).toBe(true);
    fireEvent.dragOver(blocks[1] as Element, drag);
    expect(blocks[1]?.hasAttribute("data-on")).toBe(true);
    expect(blocks[0]?.hasAttribute("data-on")).toBe(false);
    fireEvent.drop(blocks[1] as Element, drag);
    expect(discuss).toHaveBeenCalledWith([file]);
    expect(calls).toHaveLength(0);
    expect(container.querySelector(".band-plugin-react-prompt-drop")).toBeNull();
    // 再拖一次松在第一块：加成附件
    fireEvent.dragEnter(root, drag);
    const again = container.querySelectorAll(".band-plugin-react-prompt-drop-target");
    fireEvent.dragOver(again[0] as Element, drag);
    fireEvent.drop(again[0] as Element, drag);
    expect(calls.map((c) => c.file.name)).toEqual(["稿.png"]);
    expect(discuss).toHaveBeenCalledTimes(1);
  });

  it("拖入层收不到 dragleave 时兜底收起：拖到窗口外松手、按 Esc 取消、在框外松手", () => {
    const { up, calls } = manualUploader();
    const discuss = vi.fn();
    const { container } = render(
      <Host
        onSubmit={vi.fn()}
        attach={up}
        dropTargets={[
          { id: "rondo", label: "交给 Rondo 接着做" },
          { id: "discuss", label: "发起讨论", onDrop: discuss },
        ]}
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    const drag = { dataTransfer: { types: ["Files"], files: [png()] } };
    const layer = () => container.querySelector(".band-plugin-react-prompt-drop");
    for (const end of ["dragend", "drop", "blur"]) {
      fireEvent.dragEnter(root, drag);
      expect(layer(), end).not.toBeNull();
      act(() => {
        window.dispatchEvent(new Event(end));
      });
      expect(layer(), end).toBeNull();
    }
    // 收起时不当成松在哪块：既不发起讨论，也不加附件
    expect(discuss).not.toHaveBeenCalled();
    expect(calls).toHaveLength(0);
  });

  it("分落点只有宿主接的块时，没有 attach 也能拖；只给一块照旧不分", () => {
    const discuss = vi.fn();
    const { container, unmount } = render(
      <Host
        onSubmit={vi.fn()}
        dropTargets={[
          { id: "rondo", label: "交给 Rondo 接着做" },
          { id: "discuss", label: "发起讨论", onDrop: discuss },
        ]}
      />,
    );
    const drag = { dataTransfer: { types: ["Files"], files: [png()] } };
    fireEvent.dragEnter(container.firstElementChild as HTMLElement, drag);
    // 没 attach 时「加成附件」那块不出现，只剩一块，不分也不接
    expect(container.querySelector(".band-plugin-react-prompt-drop")).toBeNull();
    unmount();
    const { up } = manualUploader();
    const one = render(
      <Host onSubmit={vi.fn()} attach={up} dropTargets={[{ id: "rondo", label: "接着做" }]} />,
    );
    fireEvent.dragEnter(one.container.firstElementChild as HTMLElement, drag);
    expect(one.container.querySelector(".band-plugin-react-prompt-drop.is-split")).toBeNull();
    expect(one.container.querySelector(".band-plugin-react-prompt-drop")).not.toBeNull();
  });

  it("超限的文件加入前就拒，说清原因", () => {
    const { up, calls } = manualUploader();
    render(<Host onSubmit={vi.fn()} attach={up} />);
    // 不真的分配 1 GB：只要 size 对
    const huge = Object.defineProperty(new File([], "大.mp4", { type: "video/mp4" }), "size", {
      value: ATTACHMENT_LIMITS.maxFileBytes + 1,
    });
    paste([huge, png("大.png", 21_000_000)]);
    expect(calls).toHaveLength(0);
    const text = screen.getByRole("status").textContent;
    expect(text).toContain("「大.mp4」文件不能超过 1 GB");
    expect(text).toContain("「大.png」图片不能超过 20 MB，太大压缩不了");
  });

  it("压缩后显示原大小和实际大小，更新托盘文件信息", async () => {
    const up: Uploader = {
      limits: ATTACHMENT_LIMITS,
      upload: async () => ({
        attachmentId: "compressed",
        name: "大.jpg",
        mime: "image/jpeg",
        size: 1_400_000,
      }),
    };
    render(<Host onSubmit={vi.fn()} attach={up} />);
    await act(async () => paste([png("大.png", 6_200_000)]));
    expect(screen.getByText("已压缩 6.2 MB → 1.4 MB")).toBeTruthy();
    expect(screen.getByText("大.jpg")).toBeTruthy();
  });

  it("项目里已有同一份字节：托盘里是回包给的名字（通常是那一条原来的名字），框上提示「已有同一份：<回包的名字>」", async () => {
    const up: Uploader = {
      limits: ATTACHMENT_LIMITS,
      upload: async () => ({ attachmentId: "old", name: "门店照片.png", size: 10, existing: true }),
    };
    render(<Host onSubmit={vi.fn()} attach={up} />);
    await act(async () => paste([png("IMG_0001.png")]));
    expect(screen.getByText("已有同一份：门店照片.png，发送时用原来那份，不再上传")).toBeTruthy();
    expect(screen.getByRole("button", { name: "门店照片.png，10 B" })).toBeTruthy();
  });

  it("首页托盘按选取顺序去重：首件读得慢、仍在传或已传完，都只传原件", async () => {
    const { up, calls } = manualUploader();
    const original = png("草图.png");
    let finishReading!: () => void;
    const originalBytes = new Promise<ArrayBuffer>((resolve) => {
      finishReading = () => resolve(new ArrayBuffer(original.size));
    });
    const chunk = original.slice();
    vi.spyOn(chunk, "arrayBuffer").mockReturnValue(originalBytes);
    vi.spyOn(original, "slice").mockReturnValue(chunk);
    render(<Host onSubmit={vi.fn()} attach={{ ...up, dedupeInTray: true }} />);

    paste([original]);
    await act(async () => paste([png("草图副本.png")]));
    expect(calls.map(({ file }) => file.name)).toEqual([]);
    await act(async () => finishReading());
    const notice = "已有同一份：草图.png，发送时用原来那份，不再上传";
    await screen.findByText(notice);
    expect(calls.map(({ file }) => file.name)).toEqual(["草图.png"]);
    expect(screen.getByRole("button", { name: "草图.png，上传中 0%" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /草图副本\.png/ })).toBeNull();

    await act(async () => calls[0]?.resolve("sketch"));
    expect(screen.getByRole("button", { name: "草图.png，10 B" })).toBeTruthy();
    paste([png("另一个副本.png")]);
    await screen.findByText(notice);
    expect(calls.map(({ file }) => file.name)).toEqual(["草图.png"]);
    expect(screen.queryByRole("button", { name: /另一个副本\.png/ })).toBeNull();

    const different = new File([new Uint8Array(original.size).fill(1)], "同样大小.png", {
      type: "image/png",
    });
    paste([different]);
    await waitFor(() =>
      expect(calls.map(({ file }) => file.name)).toEqual(["草图.png", "同样大小.png"]),
    );
  });

  it("首页暂存有不同字节的同名文件时，重复提示跟随首件的登记名字", async () => {
    const { up, calls } = manualUploader();
    render(<Host onSubmit={vi.fn()} attach={{ ...up, dedupeInTray: true }} />);
    paste([png("草图.png"), png("副本.png")]);
    await screen.findByText("已有同一份：草图.png，发送时用原来那份，不再上传");
    await act(async () => calls[0]?.resolve("sketch", "草图 (2).png"));
    expect(screen.getByText("已有同一份：草图 (2).png，发送时用原来那份，不再上传")).toBeTruthy();
    expect(screen.getByRole("button", { name: "草图 (2).png，10 B" })).toBeTruthy();
    expect(calls).toHaveLength(1);
  });

  it("首页先判重再扣名额，满额可以识别副本，批量选择不挤掉不同字节的新文件", async () => {
    const { up, calls } = manualUploader();
    const limits = { ...up.limits, maxPerMessage: 2, maxTotalBytes: 20, maxImageBytes: 20 };
    const onSubmit = vi.fn();
    render(<Host onSubmit={onSubmit} attach={{ ...up, limits, dedupeInTray: true }} />);
    paste([png("草图.png")]);
    await waitFor(() => expect(calls).toHaveLength(1));
    const different = new File([new Uint8Array(10).fill(1)], "新图.png", { type: "image/png" });
    paste([png("副本.png"), different]);
    await waitFor(() =>
      expect(calls.map(({ file }) => file.name)).toEqual(["草图.png", "新图.png"]),
    );
    const notice = "已有同一份：草图.png，发送时用原来那份，不再上传";
    paste([png("满额再选副本.png")]);
    await screen.findByText(notice);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(calls).toHaveLength(2);
    await act(async () => {
      calls[0]?.resolve("sketch");
      calls[1]?.resolve("other");
    });

    const overflowBytes = new Uint8Array(10).fill(2);
    const overflow = new File([overflowBytes], "超额的新图.png", { type: "image/png" });
    let finishReading!: () => void;
    const delayedRead = new Promise<ArrayBuffer>((resolve) => {
      finishReading = () => resolve(overflowBytes.buffer);
    });
    const chunk = overflow.slice();
    vi.spyOn(chunk, "arrayBuffer").mockReturnValue(delayedRead);
    vi.spyOn(overflow, "slice").mockReturnValue(chunk);
    paste([overflow, png("超额之后的副本.png")]);
    expect(screen.getByRole("button", { name: "超额的新图.png，上传中 0%" })).toBeTruthy();
    type("看看这两幅图");
    fireEvent.keyDown(box(), { key: "Enter" });
    await act(async () => finishReading());
    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(2));
    expect(screen.getByText(/超额的新图\.png.*一条消息最多 2 个附件/)).toBeTruthy();
    expect(calls).toHaveLength(2);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([true, false])("首页恢复的附件保留原名（原文件哈希存在：%s）", async (hasHash) => {
    const upload = vi.fn(async () => ({
      attachmentId: "sketch",
      name: "回包名字.png",
      existing: true,
    }));
    const copy = png("草图副本.png");
    const selectedSha256 = createHash("sha256").update(new Uint8Array(copy.size)).digest("hex");
    render(
      <Host
        onSubmit={vi.fn()}
        attach={{ limits: ATTACHMENT_LIMITS, dedupeInTray: true, upload }}
        draft={{
          ...emptyDraft(),
          items: [
            {
              kind: "file",
              key: "saved",
              state: "done",
              attachmentId: "sketch",
              name: "草图.png",
              mime: "image/png",
              size: copy.size,
              ...(hasHash ? { selectedSha256 } : {}),
            },
          ],
        }}
      />,
    );

    paste([copy]);
    await screen.findByText("已有同一份：草图.png，发送时用原来那份，不再上传");
    expect(upload).toHaveBeenCalledTimes(hasHash ? 0 : 1);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "草图.png，10 B" })).toBeTruthy();
    paste([png("第二次重选.png")]);
    await screen.findByText("已有同一份：草图.png，发送时用原来那份，不再上传");
    expect(upload).toHaveBeenCalledTimes(hasHash ? 0 : 1);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it.each(["failed", "done"] as const)(
    "首页同字节重新选取会替换失败或过期的附件（%s）",
    async (state) => {
      const { up, calls } = manualUploader();
      const copy = png("新选的草图.png");
      render(
        <Host
          onSubmit={vi.fn()}
          attach={{ ...up, dedupeInTray: true, limits: { ...up.limits, maxPerMessage: 1 } }}
          draft={{
            ...emptyDraft(),
            items: [
              {
                kind: "file",
                key: "stale",
                state,
                attachmentId: "old",
                name: "旧草图.png",
                mime: "image/png",
                size: copy.size,
                selectedSha256: createHash("sha256")
                  .update(new Uint8Array(copy.size))
                  .digest("hex"),
                ...(state === "done" ? { reuseUntil: 0 } : {}),
              },
            ],
          }}
        />,
      );
      paste([copy]);
      await waitFor(() => expect(calls.map(({ file }) => file.name)).toEqual([copy.name]));
      expect(screen.queryByRole("button", { name: "移除 旧草图.png" })).toBeNull();
      expect(screen.getAllByRole("listitem")).toHaveLength(1);
      expect(screen.queryByText(/已有同一份/)).toBeNull();
    },
  );

  it("移掉引出「已有同一份」的那一项：提示跟着清；移掉别的项不动它", async () => {
    let n = 0;
    const up: Uploader = {
      limits: ATTACHMENT_LIMITS,
      upload: async () =>
        ++n === 1
          ? { attachmentId: "new", name: "别的.png", size: 10 }
          : { attachmentId: "old", name: "门店照片.png", size: 10, existing: true },
    };
    render(<Host onSubmit={vi.fn()} attach={up} />);
    await act(async () => paste([png("别的.png")]));
    await act(async () => paste([png("IMG_0001.png")]));
    const text = "已有同一份：门店照片.png，发送时用原来那份，不再上传";
    expect(screen.getByText(text)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "移除 别的.png" }));
    expect(screen.getByText(text)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "移除 门店照片.png" }));
    expect(screen.queryByText(text)).toBeNull();
  });

  it("新附件（含撞名改了名的）不提示「已有同一份」", async () => {
    const up: Uploader = {
      limits: ATTACHMENT_LIMITS,
      upload: async () => ({ attachmentId: "new", name: "截图 (2).png", size: 10 }),
    };
    render(<Host onSubmit={vi.fn()} attach={up} />);
    await act(async () => paste([png("截图.png")]));
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByRole("button", { name: "截图 (2).png，10 B" })).toBeTruthy();
  });

  it("分两次加文件也核已有合计，拒绝项不发上传", () => {
    const { up, calls } = manualUploader();
    render(<Host onSubmit={vi.fn()} attach={up} />);
    // 不真的分配字节：只要 size 对
    const pdf = (name: string, size: number) =>
      Object.defineProperty(new File([], name, { type: "application/pdf" }), "size", {
        value: size,
      });
    paste([pdf("a.pdf", 1_000_000_000), pdf("b.pdf", 1_000_000_000)]);
    paste([pdf("c.pdf", 1)]);
    expect(calls).toHaveLength(2);
    expect(screen.getByRole("status").textContent).toContain("合计不能超过 2 GB");
  });

  it("长文本粘贴折成附件，可以放回正文", () => {
    render(<Host onSubmit={vi.fn()} />);
    const long = "日志\n".repeat(1100);
    paste([], long);
    expect(box().value).toBe("");
    const card = screen.getByRole("button", { name: /^粘贴的文本/ });
    fireEvent.click(card);
    fireEvent.click(screen.getByRole("button", { name: "放回正文" }));
    expect(box().value).toBe(long);
  });

  it("插件来源只能往草稿里加，条目带来源", () => {
    const source: AttachSource = {
      id: "db-table",
      label: "从数据库添加",
      source: "@rush/band-db",
      mount(el, owner) {
        const b = document.createElement("button");
        b.textContent = "users";
        b.onclick = () => {
          owner.add([{ kind: "text", label: "users 表结构", text: "id int, name text" }]);
          owner.close();
        };
        el.appendChild(b);
        return () => b.remove();
      },
    };
    render(<Host onSubmit={vi.fn()} sources={[source]} />);
    fireEvent.click(screen.getByRole("button", { name: "添加来源" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /从数据库添加/ }));
    fireEvent.click(screen.getByRole("button", { name: "users" }));
    const tray = screen.getByRole("list", { name: "附件" });
    expect(tray.textContent).toContain("users 表结构");
    expect(tray.textContent).toContain("来自 @rush/band-db");
    expect(screen.queryByRole("region", { name: "从数据库添加" })).toBeNull();
  });

  it("插件给的引用不是恰好一个目标：不进草稿，并告诉用户", () => {
    const source: AttachSource = {
      id: "shots",
      label: "选镜头",
      source: "@acme/shots",
      mount(el, owner) {
        const b = document.createElement("button");
        b.textContent = "镜头 3";
        b.onclick = () => {
          owner.add([
            { kind: "ref", label: "镜头 3" },
            { kind: "ref", label: "镜头 4", threadId: "th-4" },
          ]);
        };
        el.appendChild(b);
        return () => b.remove();
      },
    };
    render(<Host onSubmit={vi.fn()} sources={[source]} />);
    fireEvent.click(screen.getByRole("button", { name: "添加来源" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /选镜头/ }));
    fireEvent.click(screen.getByRole("button", { name: "镜头 3" }));
    const chips = screen.getByRole("list", { name: "引用、能力与连接器" });
    expect(chips.textContent).toContain("镜头 4");
    expect(chips.textContent).not.toContain("镜头 3");
    expect(screen.getByRole("status").textContent).toContain("@acme/shots 给的 1 项格式不对");
  });

  it("引用卡片：有原文只画原文一次，没有原文才回落到标签", () => {
    const draft: Draft = {
      ...emptyDraft(),
      items: [
        {
          kind: "ref",
          key: "r1",
          label: "#3 把一块饼平均切成 2 份或",
          threadId: "th-3",
          detail: "把一块饼平均切成 2 份或 4 份后，指出其中的一份",
        },
        { kind: "ref", key: "r2", label: "镜头 4", threadId: "th-4" },
      ],
    };
    render(
      <PromptInput
        variant="prompt"
        label="对话"
        draft={draft}
        onDraft={vi.fn()}
        mentions={{ members }}
        onSubmit={vi.fn()}
      />,
    );
    const text = document.body.textContent ?? "";
    // 卡片只画原文：标签（原文的截断写法）不再单独出现一遍
    expect(text.split("把一块饼平均切成 2 份或").length - 1).toBe(1);
    expect(text).not.toContain("#3 把一块饼");
    expect(text).toContain("把一块饼平均切成 2 份或 4 份后，指出其中的一份");
    // 没带原文的引用是标签 chip
    expect(text).toContain("镜头 4");
  });

  it("等附件时用户把东西都删了：不发空消息", async () => {
    const { up, calls } = manualUploader();
    const onSubmit = vi.fn();
    render(<Host onSubmit={onSubmit} attach={up} />);
    paste([png()]);
    fireEvent.click(screen.getByRole("button", { name: "发送" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "移除 截图.png" }));
    });
    expect(calls[0]).toBeDefined();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("发送途中新敲的字留着，只清掉发出去的", async () => {
    let finish: () => void = () => {};
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((r) => {
          finish = r;
        }),
    );
    render(<Host onSubmit={onSubmit} />);
    type("第一句");
    fireEvent.keyDown(box(), { key: "Enter" });
    type("第一句 第二句");
    await act(async () => finish());
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(box().value).toBe("第二句");
  });

  it("没授权的连接器开关不可用，有授权地址就给入口", () => {
    render(
      <Host
        onSubmit={vi.fn()}
        connectors={{
          list: [
            { id: "gh", name: "GitHub", builtIn: false, authorized: false },
            {
              id: "fig",
              name: "Figma",
              builtIn: false,
              authorized: false,
              authorizeUrl: "https://auth.example/oauth/figma",
            },
            { id: "lin", name: "Linear", builtIn: false, authorized: true },
          ],
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "添加连接器" }));
    expect(
      (screen.getByRole("menuitemcheckbox", { name: /GitHub/ }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.getByRole("menuitem", { name: /Figma/ }).getAttribute("href")).toBe(
      "https://auth.example/oauth/figma",
    );
    expect(
      (screen.getByRole("menuitemcheckbox", { name: /Linear/ }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it("工坊或部署级的连接（builtIn）：说明写「工坊的连接」、关不掉；底部「管理连接器」带地址", () => {
    render(
      <Host
        onSubmit={vi.fn()}
        connectors={{
          list: [
            { id: "gitlab", name: "GitLab", builtIn: true, authorized: true },
            {
              id: "jira",
              name: "Jira",
              description: "工坊的连接 · 只读",
              builtIn: true,
              authorized: true,
            },
          ],
          manageHref: "/w/ws/p/settings/connectors",
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "添加连接器" }));
    const gitlab = screen.getByRole("menuitemcheckbox", { name: /GitLab/ }) as HTMLButtonElement;
    expect(gitlab.textContent).toContain("工坊的连接");
    expect(gitlab.textContent).not.toContain("Agent 自带");
    expect(gitlab.disabled).toBe(true);
    expect(gitlab.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("menuitemcheckbox", { name: /Jira/ }).textContent).toContain(
      "工坊的连接 · 只读",
    );
    expect(screen.getByRole("menuitem", { name: "管理连接器" }).getAttribute("href")).toBe(
      "/w/ws/p/settings/connectors",
    );
  });

  it("插件选择器挂载出错只影响它自己", () => {
    const bad: AttachSource = {
      id: "bad",
      label: "坏来源",
      source: "@acme/bad",
      mount() {
        throw new Error("boom");
      },
    };
    render(<Host onSubmit={vi.fn()} sources={[bad]} />);
    fireEvent.click(screen.getByRole("button", { name: "添加来源" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /坏来源/ }));
    expect(screen.getByRole("region", { name: "坏来源" }).textContent).toContain(
      "@acme/bad 的选择器没打开：boom",
    );
    expect(box()).toBeTruthy();
  });

  it("给了 disabledReason 只显示原因", () => {
    render(<Host onSubmit={vi.fn()} disabledReason="正在只读查看旧版本，回到最新版才能发消息" />);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByText("正在只读查看旧版本，回到最新版才能发消息")).toBeTruthy();
  });

  it("disabledReason 来回切换不改变 hook 个数（不报 React #310）", () => {
    const { rerender } = render(<Host onSubmit={vi.fn()} disabledReason="还在加载" />);
    rerender(<Host onSubmit={vi.fn()} />);
    expect(screen.getByRole("combobox")).toBeTruthy();
    rerender(<Host onSubmit={vi.fn()} disabledReason="还在加载" />);
    expect(screen.getByText("还在加载")).toBeTruthy();
  });

  describe("写 / 预览", () => {
    const toggle = () => screen.getByRole("button", { name: /^(预览|继续写)$/ });

    it("切到预览按 Markdown 显示，切回后原文不变", () => {
      render(<Host onSubmit={vi.fn()} />);
      fireEvent.change(box(), { target: { value: "- 一\n- 二\n\n`code`" } });
      fireEvent.click(toggle());
      const region = screen.getByRole("region", { name: "预览" });
      expect(region.querySelectorAll("li").length).toBe(2);
      expect(region.querySelector("code")?.textContent).toBe("code");
      expect(toggle().getAttribute("aria-pressed")).toBe("true");
      fireEvent.click(toggle());
      expect(screen.queryByRole("region", { name: "预览" })).toBeNull();
      expect(box().value).toBe("- 一\n- 二\n\n`code`");
    });

    it("有字时发送键说回车能发；预览中 Enter 不发，键上不说回车；窄屏也不说", () => {
      const { rerender } = render(<Host onSubmit={vi.fn()} />);
      const send = () => screen.getByRole("button", { name: "发送" }) as HTMLButtonElement;
      expect(send().disabled).toBe(true);
      expect(send().title).toBe("发送");
      expect(send().querySelector(".lucide-arrow-up")).toBeTruthy();
      fireEvent.change(box(), { target: { value: "改短" } });
      expect(send().title).toBe("发送（回车，Shift+回车换行）");
      expect(send().querySelector(".lucide-corner-down-left")).toBeTruthy();
      fireEvent.click(toggle());
      expect(send().title).toBe("发送");
      expect(send().querySelector(".lucide-arrow-up")).toBeTruthy();
      fireEvent.click(toggle());
      rerender(<Host onSubmit={vi.fn()} narrow />);
      expect(send().title).toBe("发送");
      expect(send().querySelector(".lucide-arrow-up")).toBeTruthy();
    });

    it("预览态照常可发，发出的是原文，发送后回写态", async () => {
      const onSubmit = vi.fn(async (_d: Draft) => undefined);
      render(<Host onSubmit={onSubmit} />);
      fireEvent.change(box(), { target: { value: "**粗**" } });
      fireEvent.click(toggle());
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "发送" }));
      });
      expect(onSubmit).toHaveBeenCalledOnce();
      expect(onSubmit.mock.calls[0]?.[0].text).toBe("**粗**");
      expect(screen.queryByRole("region", { name: "预览" })).toBeNull();
    });

    it("预览态按 Enter（含 ⌘/Ctrl+Enter）不发送；发送按钮仍可发；回写态 Enter 照发", async () => {
      const onSubmit = vi.fn(async (_d: Draft) => undefined);
      render(<Host onSubmit={onSubmit} />);
      fireEvent.change(box(), { target: { value: "草稿" } });
      fireEvent.click(toggle());
      await act(async () => {
        fireEvent.keyDown(box(), { key: "Enter" });
        fireEvent.keyDown(box(), { key: "Enter", metaKey: true });
        fireEvent.keyDown(box(), { key: "Enter", ctrlKey: true });
      });
      expect(onSubmit).not.toHaveBeenCalled();
      expect(screen.getByRole("region", { name: "预览" })).toBeTruthy();
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "发送" }));
      });
      expect(onSubmit).toHaveBeenCalledOnce();
      fireEvent.change(box(), { target: { value: "再来" } });
      await act(async () => {
        fireEvent.keyDown(box(), { key: "Enter" });
      });
      expect(onSubmit).toHaveBeenCalledTimes(2);
    });

    it("⌘⇧P 切换；组字期间不切，不带组字标记的对照必须切", () => {
      render(<Host onSubmit={vi.fn()} />);
      fireEvent.change(box(), { target: { value: "内容" } });
      const keys = { key: "P", metaKey: true, shiftKey: true };
      fireEvent.keyDown(box(), { ...keys, keyCode: 229, isComposing: true });
      expect(screen.queryByRole("region", { name: "预览" })).toBeNull();
      fireEvent.keyDown(box(), keys);
      expect(screen.getByRole("region", { name: "预览" })).toBeTruthy();
    });

    it("文本框在叠放容器里，预览时容器仍在发送框内（真宽度由 e2e prompt-preview 看）", () => {
      render(<Host onSubmit={vi.fn()} />);
      fireEvent.change(box(), { target: { value: "内容" } });
      // 预览后文本框按样式隐藏，仍是同一节点；先保留引用，不用默认排除隐藏元素的角色查询。
      const input = box();
      const stack = input.parentElement as HTMLElement;
      expect(stack.className).toContain("band-plugin-react-mdpreview-stack");
      expect(stack.closest(".band-plugin-react-prompt-box")).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "预览" }));
      expect(stack.dataset.previewing).toBe("true");
      expect(input.parentElement).toBe(stack);
    });

    it("预览时底部提示说明 Enter 不发送，回到写之后恢复原提示", () => {
      render(<Host onSubmit={vi.fn()} />);
      fireEvent.change(box(), { target: { value: "内容" } });
      expect(screen.getByText(/Enter 发送/)).toBeTruthy();
      fireEvent.click(toggle());
      expect(screen.getByText(/预览中，Enter 不发送/)).toBeTruthy();
      expect(screen.queryByText(/Shift\+Enter 换行/)).toBeNull();
      fireEvent.click(toggle());
      expect(screen.getByText(/Enter 发送/)).toBeTruthy();
    });

    it("宿主自带的 hint 在预览态保留（后果提示不能消失），空白 hint 只显示预览提示", () => {
      const { unmount } = render(<Host onSubmit={vi.fn()} hint="Enter 发布，会开始一个回合" />);
      fireEvent.change(box(), { target: { value: "内容" } });
      fireEvent.click(toggle());
      const line = screen.getByText(/会开始一个回合/);
      expect(line.textContent).toBe("Enter 发布，会开始一个回合 · 预览中，Enter 不发送");
      unmount();
      render(<Host onSubmit={vi.fn()} hint=" " />);
      fireEvent.change(box(), { target: { value: "内容" } });
      fireEvent.click(toggle());
      expect(screen.getByText("预览中，Enter 不发送")).toBeTruthy();
    });

    it("空输入时不显示「预览」（宽度收起不留空洞、读屏与 Tab 跳过）；有字后出现并写清预览什么，预览中改回「回到编辑」", () => {
      render(<Host onSubmit={vi.fn()} />);
      expect(screen.queryByRole("button", { name: /^(预览|继续写)$/ })).toBeNull();
      const idle = screen.getByRole("button", { name: /^(预览|继续写)$/, hidden: true });
      expect((idle as HTMLButtonElement).disabled).toBe(true);
      expect(idle.parentElement?.className).toBe("band-plugin-react-prompt-mdtoggle");
      expect(idle.parentElement?.hasAttribute("data-idle")).toBe(true);
      // 快捷键同口径：空输入不进预览
      const notPrevented = fireEvent.keyDown(box(), { key: "P", metaKey: true, shiftKey: true });
      expect(notPrevented).toBe(false);
      expect(screen.queryByRole("region", { name: "预览" })).toBeNull();
      fireEvent.change(box(), { target: { value: "内容" } });
      expect((toggle() as HTMLButtonElement).disabled).toBe(false);
      expect(toggle().parentElement?.hasAttribute("data-idle")).toBe(false);
      expect(toggle().parentElement?.getAttribute("title")).toBe("预览排版");
      fireEvent.click(toggle());
      expect(screen.getByRole("region", { name: "预览" })).toBeTruthy();
      expect(toggle().parentElement?.getAttribute("title")).toBe("回到编辑");
    });

    it("「预览」带着焦点藏起来（框被清空）：焦点回到输入框，不掉到 body", () => {
      render(<Host onSubmit={vi.fn()} />);
      fireEvent.change(box(), { target: { value: "内容" } });
      toggle().focus();
      fireEvent.focus(toggle());
      fireEvent.change(box(), { target: { value: "" } });
      expect(document.activeElement).toBe(box());
    });

    it("评论、对话的预览按回车换行显示（breaks）", () => {
      render(<Host onSubmit={vi.fn()} />);
      fireEvent.change(box(), { target: { value: "一行\n二行" } });
      fireEvent.click(toggle());
      expect(screen.getByRole("region", { name: "预览" }).querySelector("br")).toBeTruthy();
    });
  });

  it("plusMenuItems 前的分隔线：有连接器时不与连接器段的线相邻，只有宿主项时不画线", () => {
    const item = [{ id: "a", label: "宿主项", onSelect: vi.fn() }];
    const { unmount } = render(
      <Host
        onSubmit={vi.fn()}
        plusMenuItems={item}
        connectors={{ list: [{ id: "lin", name: "Linear", builtIn: false, authorized: true }] }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "添加连接器与宿主项" }));
    const menu = screen.getByRole("menu");
    const seps = menu.querySelectorAll("hr.band-plugin-react-prompt-sep");
    expect(seps).toHaveLength(2);
    // 第一条线属于连接器段（后面是「连接器」分组名），第二条后面是宿主项
    expect(seps[0]?.nextElementSibling?.className).toContain("band-plugin-react-prompt-group");
    expect(seps[1]?.nextElementSibling?.textContent).toContain("宿主项");
    unmount();
    render(<Host onSubmit={vi.fn()} plusMenuItems={item} />);
    fireEvent.click(screen.getByRole("button", { name: "添加宿主项" }));
    expect(screen.getByRole("menu").querySelectorAll("hr")).toHaveLength(0);
  });

  it("plusMenuItems 收进「+」菜单，点了触发并关菜单；disabled 的不触发", () => {
    const hit = vi.fn();
    const none = vi.fn();
    render(
      <Host
        onSubmit={vi.fn()}
        plusMenuItems={[
          { id: "a", label: "在对话里引用", onSelect: hit },
          { id: "b", label: "不能点", disabled: true, onSelect: none },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "添加在对话里引用与不能点" }));
    const off = screen.getByRole("menuitem", { name: /不能点/ });
    expect(off.getAttribute("aria-disabled")).toBe("true");
    expect(
      screen.getByRole("menuitem", { name: /在对话里引用/ }).getAttribute("aria-disabled"),
    ).toBeNull();
    fireEvent.click(off);
    expect(none).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).not.toBeNull();
    fireEvent.click(screen.getByRole("menuitem", { name: /在对话里引用/ }));
    expect(hit).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  // 评论框是 overflow 裁剪的卡：菜单用 fixed 按按钮位置摆，不能是 absolute 跟着卡被裁掉（走查 r2 S5）
  describe("「+」菜单的位置", () => {
    const anchorAt = (top: number, height = 30, left = 20) =>
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
        this: HTMLElement,
      ) {
        const on = this.classList.contains("band-plugin-react-prompt-anchor");
        const r = on ? { top, left, height, width: 30 } : { top: 0, left: 0, height: 0, width: 0 };
        return {
          ...r,
          bottom: r.top + r.height,
          right: r.left + r.width,
          x: r.left,
          y: r.top,
          toJSON: () => ({}),
        } as DOMRect;
      });

    it("上面放得下：向上弹，贴按钮上沿", () => {
      anchorAt(600);
      render(
        <Host onSubmit={vi.fn()} plusMenuItems={[{ id: "a", label: "x", onSelect: vi.fn() }]} />,
      );
      fireEvent.click(screen.getByRole("button", { name: "添加x" }));
      const menu = screen.getByRole("menu");
      expect(menu.style.bottom).toBe(`${window.innerHeight - 600 + 6}px`);
      expect(menu.style.top).toBe("auto");
      expect(menu.style.left).toBe("20px");
      // 进场从按钮那一角长出来：向上弹是底边
      expect(menu.style.transformOrigin).toBe("left bottom");
      vi.restoreAllMocks();
    });

    it("上面放不下、下面更宽：向下弹，并按剩余空间限高", () => {
      anchorAt(30);
      vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(400);
      render(
        <Host onSubmit={vi.fn()} plusMenuItems={[{ id: "a", label: "x", onSelect: vi.fn() }]} />,
      );
      fireEvent.click(screen.getByRole("button", { name: "添加x" }));
      const menu = screen.getByRole("menu");
      expect(menu.style.top).toBe("66px");
      expect(menu.style.bottom).toBe("auto");
      expect(menu.style.transformOrigin).toBe("left top");
      expect(Number.parseInt(menu.style.maxHeight)).toBe(window.innerHeight - 60 - 14);
      vi.restoreAllMocks();
    });

    it("打开后锚点只平移不 resize：下一帧仍贴着按钮，关闭后停止跟踪", () => {
      let nextFrame: FrameRequestCallback | undefined;
      const request = vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
        nextFrame = callback;
        return 71;
      });
      const cancel = vi.spyOn(window, "cancelAnimationFrame");
      const anchor = anchorAt(600);
      try {
        render(
          <Host onSubmit={vi.fn()} plusMenuItems={[{ id: "a", label: "x", onSelect: vi.fn() }]} />,
        );
        fireEvent.click(screen.getByRole("button", { name: "添加x" }));
        const menu = screen.getByRole("menu");
        expect(menu.style.left).toBe("20px");
        // 模拟相邻面板撤下：锚点尺寸不变，只平移；没有 resize / scroll 事件。
        anchor.mockRestore();
        anchorAt(550, 30, 202);
        act(() => nextFrame?.(0));
        expect(menu.style.left).toBe("202px");
        expect(menu.style.bottom).toBe(`${window.innerHeight - 550 + 6}px`);
        const calls = request.mock.calls.length;
        act(() => nextFrame?.(16));
        expect(request.mock.calls.length).toBe(calls + 1);
        fireEvent.keyDown(menu, { key: "Escape" });
        expect(screen.queryByRole("menu")).toBeNull();
        expect(cancel).toHaveBeenCalledWith(71);
      } finally {
        cleanup();
        vi.restoreAllMocks();
      }
    });

    it("打开后菜单内容变宽：下一帧重新收进视口", () => {
      let nextFrame: FrameRequestCallback | undefined;
      vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
        nextFrame = callback;
        return 72;
      });
      anchorAt(600, 30, window.innerWidth - 200);
      const width = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
      try {
        render(
          <Host onSubmit={vi.fn()} plusMenuItems={[{ id: "a", label: "x", onSelect: vi.fn() }]} />,
        );
        fireEvent.click(screen.getByRole("button", { name: "添加x" }));
        const menu = screen.getByRole("menu");
        expect(menu.style.left).toBe(`${window.innerWidth - 200}px`);
        width.mockReturnValue(300);
        act(() => nextFrame?.(0));
        expect(menu.style.left).toBe(`${window.innerWidth - 300 - 8}px`);
      } finally {
        cleanup();
        vi.restoreAllMocks();
      }
    });

    it("样式是 fixed 且单列锁宽不横向溢出：不被评论框裁掉也不因长项横向滚动切字", async () => {
      const { readFileSync } = await import("node:fs");
      const css = readFileSync(`${process.cwd()}/src/prompt/prompt.css`, "utf8");
      const at = css.indexOf("\n.band-plugin-react-prompt-menu {");
      expect(at).toBeGreaterThanOrEqual(0);
      const menuBlock = css.slice(at, css.indexOf("}", at));
      expect(menuBlock).toMatch(/position:\s*fixed/);
      expect(menuBlock).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\)/);
      expect(menuBlock).toMatch(/overflow-x:\s*hidden/);
      const keyMenuAt = css.indexOf("\n.band-plugin-react-prompt-menu:has([data-key]) {");
      expect(keyMenuAt).toBeGreaterThanOrEqual(0);
      expect(css.slice(keyMenuAt, css.indexOf("}", keyMenuAt))).toMatch(/max-width:\s*min\(340px,/);
    });

    it("菜单打开时点同一输入框的正文区自动收起，点菜单内部项不收起", () => {
      const onModelChange = vi.fn();
      render(
        <Host
          onSubmit={vi.fn()}
          model={{
            value: { key: "k1", model: "m1" },
            onChange: onModelChange,
            groups: [
              {
                title: "个人设置",
                keys: [
                  {
                    id: "k1",
                    name: "Key 1",
                    from: "个人设置",
                    models: [{ id: "m1", name: "Model A" }],
                  },
                  {
                    id: "k2",
                    name: "Key 2",
                    from: "个人设置",
                    models: [{ id: "m2", name: "Model B" }],
                  },
                ],
              },
            ],
          }}
        />,
      );
      const trigger = screen.getByRole("button", { name: /Model A/ });
      fireEvent.click(trigger);
      expect(screen.getByRole("menu", { name: "模型与 key" })).toBeTruthy();

      // Clicking a key item inside the menu keeps the menu open
      const key2 = screen.getByRole("menuitemradio", { name: /Key 2/ });
      fireEvent.mouseDown(key2);
      fireEvent.click(key2);
      expect(onModelChange).toHaveBeenCalledWith({ key: "k2", model: "m2" });
      expect(screen.getByRole("menu", { name: "模型与 key" })).toBeTruthy();

      // Clicking the textarea inside the same composer dismisses the open menu
      fireEvent.mouseDown(box());
      expect(screen.queryByRole("menu", { name: "模型与 key" })).toBeNull();

      // Re-opening and clicking the trigger button toggles it closed cleanly
      fireEvent.click(trigger);
      expect(screen.getByRole("menu", { name: "模型与 key" })).toBeTruthy();
      fireEvent.mouseDown(trigger);
      fireEvent.click(trigger);
      expect(screen.queryByRole("menu", { name: "模型与 key" })).toBeNull();
    });
  });
});

describe("提意见弹框用到的几块", () => {
  it("正文里的 @名字 在镜像层写成蓝字，没提到人时不画镜像、文本框照常显字", () => {
    render(<Host onSubmit={async () => true} />);
    const mirror = () => document.querySelector(".band-plugin-react-prompt-mirror");
    fireEvent.change(box(), { target: { value: "标题再大一号" } });
    expect(mirror()).toBeNull();
    expect(box().hasAttribute("data-mirrored")).toBe(false);
    fireEvent.change(box(), { target: { value: "@李然 看下，@Rondo 改一版，@路人 不算" } });
    const at = [...document.querySelectorAll(".band-plugin-react-prompt-at")].map(
      (e) => e.textContent,
    );
    expect(at).toEqual(["@李然", "@Rondo"]);
    expect(mirror()?.getAttribute("aria-hidden")).toBe("true");
    expect(mirror()?.textContent).toContain("@路人 不算");
    expect(box().hasAttribute("data-mirrored")).toBe(true);
    // 与 mentionsIn 同一条边界：名字后紧跟字母数字下划线不算点名，也不上色
    fireEvent.change(box(), { target: { value: "@Rondo_bot 和 @Rondo2 都不是" } });
    expect(mirror()).toBeNull();
  });

  it("打开已带 @ 的草稿：首次挂载就把文本框的排版抄到镜像上（不等下一次渲染）", () => {
    render(<Host draft={{ ...emptyDraft(), text: "@Rondo 改一版" }} onSubmit={async () => true} />);
    const mirror = document.querySelector<HTMLElement>(".band-plugin-react-prompt-mirror");
    expect(mirror?.style.borderStyle).toBe("solid");
  });

  it("交不交给 Agent 的勾选框：在「+」之后，勾选与锁住照宿主给的，点了回调；给了它框下不再写按键说明", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Host
        variant="comment"
        onSubmit={async () => true}
        handoff={{ label: "交给 Rondo", checked: true, title: "勾上就交", onChange }}
      />,
    );
    const check = screen.getByRole("checkbox", { name: "交给 Rondo" }) as HTMLInputElement;
    expect(check.checked).toBe(true);
    expect(check.closest("label")?.getAttribute("title")).toBe("勾上就交");
    fireEvent.click(check);
    expect(onChange).toHaveBeenCalledWith(false);
    expect(document.querySelector(".band-plugin-react-prompt-hint")).toBeNull();
    rerender(
      <Host
        variant="comment"
        onSubmit={async () => true}
        handoff={{ label: "交给 Rondo", checked: false, disabled: true, onChange }}
      />,
    );
    expect(
      (screen.getByRole("checkbox", { name: "交给 Rondo" }) as HTMLInputElement).disabled,
    ).toBe(true);
  });

  it("noPreview 不给写 / 预览切换；trayLead 没有上传附件时也画托盘，排在最前", () => {
    render(
      <Host
        variant="comment"
        noPreview
        onSubmit={async () => true}
        trayLead={
          <li className="band-plugin-react-prompt-card">
            <img alt="截图：标题" src="data:," />
          </li>
        }
      />,
    );
    fireEvent.change(box(), { target: { value: "有字了" } });
    expect(screen.queryByRole("button", { name: "预览" })).toBeNull();
    const tray = screen.getByRole("list", { name: "附件" });
    expect(tray.firstElementChild?.querySelector("img")?.getAttribute("alt")).toBe("截图：标题");
  });
});
