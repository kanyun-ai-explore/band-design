import { fireEvent, getByRole, queryByRole } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { Composer, type ComposerProps, type Draft, emptyDraft } from "band-design";
import { act, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, unmountAll } from "./react";

afterEach(unmountAll);

function Host(p: Partial<ComposerProps> & { onSubmit: ComposerProps["onSubmit"]; initial?: Draft }) {
  const { initial, ...rest } = p;
  const [draft, setDraft] = useState<Draft>(initial ?? emptyDraft());
  return <Composer variant="prompt" label="需求" draft={draft} onDraft={setDraft} {...rest} />;
}

const text = (box: HTMLElement) => getByRole(box, "textbox", { name: "需求" }) as HTMLTextAreaElement;
const send = (box: HTMLElement) => getByRole(box, "button", { name: /^(发送|等 \d+ 个附件)/ }) as HTMLButtonElement;
const typeIn = async (box: HTMLElement, s: string) => {
  const user = userEvent.setup();
  await user.click(text(box));
  await user.keyboard(s);
};
const flush = () => act(async () => {});

describe("composer 行为", () => {
  it("空：正文为空、没有附件，发送键禁用；有字就能发", async () => {
    const box = render(<Host onSubmit={vi.fn()} />);
    expect(send(box).disabled).toBe(true);
    await typeIn(box, "做一个活动页");
    expect(send(box).disabled).toBe(false);
  });

  it("发送成功：清空草稿", async () => {
    const onSubmit = vi.fn();
    const box = render(<Host onSubmit={onSubmit} />);
    await typeIn(box, "做一个活动页");
    await userEvent.setup().click(send(box));
    await flush();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(text(box).value).toBe("");
  });

  it("onSubmit 抛错：错误写在框上方，草稿原样保留", async () => {
    const box = render(
      <Host
        onSubmit={() => {
          throw new Error("配额用完了");
        }}
      />,
    );
    await typeIn(box, "做一个活动页");
    await userEvent.setup().click(send(box));
    await flush();
    expect(box.textContent).toContain("配额用完了");
    expect(text(box).value).toBe("做一个活动页");
  });

  it("onSubmit 返回 false：不写错误，草稿原样保留", async () => {
    const box = render(<Host onSubmit={() => false} />);
    await typeIn(box, "做一个活动页");
    await userEvent.setup().click(send(box));
    await flush();
    expect(box.querySelector('[role="alert"], .band-plugin-react-error')).toBeNull();
    expect(text(box).value).toBe("做一个活动页");
  });

  it("busy：发送键禁用，仍能继续打字", async () => {
    const box = render(<Host onSubmit={vi.fn()} busy initial={{ ...emptyDraft(), text: "先写着" }} />);
    expect(send(box).disabled).toBe(true);
    await typeIn(box, "继续");
    expect(text(box).value).toBe("先写着继续");
  });

  it("required 且正文空：按了不发，正文标红、焦点回到正文，再调 onMissing", async () => {
    const onSubmit = vi.fn();
    const onMissing = vi.fn();
    const box = render(<Host onSubmit={onSubmit} required onMissing={onMissing} />);
    expect(send(box).disabled).toBe(false);
    await userEvent.setup().click(send(box));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(text(box).getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(text(box));
    expect(onMissing).toHaveBeenCalledTimes(1);
  });

  it("allowEmpty 且草稿空：可点发送与 Enter 提交，仍受 busy 与 required 门禁约束", async () => {
    const onSubmit = vi.fn();
    const box = render(<Host onSubmit={onSubmit} allowEmpty />);
    expect(send(box).disabled).toBe(false);
    await userEvent.setup().click(send(box));
    await flush();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await userEvent.setup().click(text(box));
    await userEvent.setup().keyboard("{Enter}");
    await flush();
    expect(onSubmit).toHaveBeenCalledTimes(2);

    const onBusySubmit = vi.fn();
    const busyBox = render(<Host onSubmit={onBusySubmit} allowEmpty busy />);
    expect(send(busyBox).disabled).toBe(true);
    await userEvent.setup().click(text(busyBox));
    await userEvent.setup().keyboard("{Enter}");
    expect(onBusySubmit).not.toHaveBeenCalled();

    const onReqSubmit = vi.fn();
    const onMissing = vi.fn();
    const reqBox = render(<Host onSubmit={onReqSubmit} allowEmpty required onMissing={onMissing} />);
    await userEvent.setup().click(send(reqBox));
    expect(onReqSubmit).not.toHaveBeenCalled();
    expect(onMissing).toHaveBeenCalledTimes(1);
    expect(text(reqBox).getAttribute("aria-invalid")).toBe("true");
  });

  it("附件还在传：发送键换成进度圈，再点一下取消「传完就发」", async () => {
    const uploading: Draft = {
      ...emptyDraft(),
      text: "看看这份",
      items: [{ kind: "file", key: "f1", name: "a.pdf", size: 10, mime: "application/pdf", state: "uploading", progress: 0.4 }],
    };
    const onSubmit = vi.fn();
    const box = render(<Host onSubmit={onSubmit} initial={uploading} />);
    const user = userEvent.setup();
    await user.click(send(box));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(send(box).getAttribute("aria-label")).toMatch(/^等 1 个附件传完就发送，再点一次取消$/);
    expect(send(box).hasAttribute("data-waiting")).toBe(true);
    await user.click(send(box));
    expect(send(box).hasAttribute("data-waiting")).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("粘贴超长纯文本：折成一条「粘贴的文本」附件；foldPaste=false 不拦", () => {
    const long = "需".repeat(3000);
    const paste = (box: HTMLElement) => {
      let notPrevented = true;
      act(() => {
        notPrevented = fireEvent.paste(text(box), { clipboardData: { files: [], getData: () => long } });
      });
      return notPrevented;
    };
    const folded = render(<Host onSubmit={vi.fn()} />);
    expect(paste(folded)).toBe(false);
    expect(folded.textContent).toContain("粘贴的文本");
    const kept = render(<Host onSubmit={vi.fn()} foldPaste={false} />);
    expect(paste(kept)).toBe(true);
    expect(kept.textContent).not.toContain("粘贴的文本");
  });

  it("Enter 发送、Shift+Enter 换行", async () => {
    const onSubmit = vi.fn();
    const box = render(<Host onSubmit={onSubmit} />);
    await typeIn(box, "第一行{Shift>}{Enter}{/Shift}第二行");
    expect(text(box).value).toBe("第一行\n第二行");
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.setup().keyboard("{Enter}");
    await flush();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("候选列表打开：焦点留在输入区，↑ ↓ 移动、Enter 选中且不发送、Esc 关掉列表", () => {
    const onSubmit = vi.fn();
    const members = [
      { actor: { kind: "human" as const, id: "liran" }, displayName: "李然", roles: ["owner"] },
      { actor: { kind: "agent" as const, id: "rondo" }, displayName: "Rondo", roles: [] },
    ];
    const box = render(<Host onSubmit={onSubmit} mentions={{ members }} />);
    // 候选打开时输入区的角色变成 combobox，名字不变：按标签取。
    const ta = () => box.querySelector("textarea") as HTMLTextAreaElement;
    const type = (v: string) =>
      act(() => {
        fireEvent.change(ta(), { target: { value: v, selectionStart: v.length } });
      });
    const key = (k: string) =>
      act(() => {
        fireEvent.keyDown(ta(), { key: k });
      });
    act(() => ta().focus());
    type("请 @");
    expect(getByRole(box, "listbox").textContent).toContain("李然");
    expect(document.activeElement).toBe(ta());
    const picked = () => box.querySelector('[role="option"][aria-selected="true"]')?.textContent ?? "";
    key("ArrowDown");
    const first = picked();
    key("ArrowDown");
    const second = picked();
    expect(first).not.toBe("");
    expect(second).not.toBe(first);
    key("Enter");
    const name = second.includes("Rondo") ? "Rondo" : "李然";
    expect(ta().value).toBe(`请 @${name} `);
    expect(onSubmit).not.toHaveBeenCalled();
    type("再 @");
    expect(queryByRole(box, "listbox")).toBeTruthy();
    key("Escape");
    expect(queryByRole(box, "listbox")).toBeNull();
    expect(document.activeElement).toBe(ta());
  });

  it("不能发（disabledReason）：不画输入区，只写原因，没有可聚焦的输入", () => {
    const box = render(<Host onSubmit={vi.fn()} disabledReason="你没有权限发送" />);
    expect(queryByRole(box, "textbox")).toBeNull();
    expect(box.textContent).toContain("你没有权限发送");
  });

  it("读屏：输入区的名字是 label，发送键的名字是 submitLabel（缺省「发送」）", () => {
    const box = render(<Host onSubmit={vi.fn()} />);
    expect(text(box)).toBeTruthy();
    expect(getByRole(box, "button", { name: "发送" })).toBeTruthy();
    const custom = render(<Host onSubmit={vi.fn()} submitLabel="打回" submitText="打回" />);
    expect(getByRole(custom, "button", { name: "打回" })).toBeTruthy();
  });
});
