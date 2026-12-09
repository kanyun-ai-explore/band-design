// @vitest-environment jsdom
/**
 * Message（展示件）的行为规格（Band Design 站 Message 页「行为」节的表，每个 `it` 是表里一行，表上写着本文件）。
 * 只给 props，不造 ctx：回应、复制、更多、长按操作单、附件。菜单与对话框的键盘与点击用 `../overlays/test-driver`
 * （ui-sdk 只认可信事件）。
 */
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Link, TextQuote } from "lucide-react";
import { useState } from "react";
import { type MockInstance, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MenuEntry } from "../overlays";
import { type Driver, driver } from "../overlays/test-driver";
import { Message, type MessageProps } from "./MessageView";
import { useMessageList } from "./message-list";
import type { MessageReaction } from "./reactions";

let d: Driver;
let clip: string[];
beforeEach(() => {
  d = driver();
  clip = [];
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: async (t: string) => void clip.push(t) },
  });
});
afterEach(() => {
  cleanup();
  d.dispose();
  // 先还原 spy 再还原时钟：spy 包着的是假时钟的 setTimeout
  vi.restoreAllMocks();
  vi.useRealTimers();
});
const wait = (ms: number) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });

const me = { kind: "human", id: "zhou" } as const;
const lin = { kind: "human", id: "lin" } as const;
const rondo = { kind: "agent", id: "rondo" } as const;
const NAMES: Record<string, string> = { zhou: "周航", lin: "林晓", rondo: "Rondo" };
const actorName = (a: { id: string }) => NAMES[a.id] ?? a.id.toUpperCase();

function view(over: Partial<MessageProps> & { reactions?: MessageReaction[]; body?: string } = {}) {
  const { reactions, body, ...rest } = over;
  return (
    <Message
      message={{
        id: "m1",
        body: body ?? "改好了：**点选两次**",
        ...(reactions ? { reactions } : {}),
      }}
      me={me}
      actorName={actorName}
      label="Rondo的回执"
      {...rest}
    >
      <p>改好了</p>
    </Message>
  );
}
const bar = () => screen.getByRole("toolbar", { name: "消息操作" });
const barButtons = () =>
  within(bar())
    .getAllByRole("button")
    .map((b) => b.getAttribute("aria-label"));

describe("Message 行为", () => {
  it("什么回调都不给：操作条只有「复制」，胶囊只读", () => {
    render(view({ reactions: [{ emoji: "👍", actors: [lin] }] }));
    expect(barButtons()).toEqual(["复制"]);
    expect(screen.getByRole("img", { name: "👍，林晓" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "加回应" })).toBeNull();
  });

  it("给了 onReact：操作条有「回应」，菜单六个表情，选一个调 onReact(表情, true)", async () => {
    const onReact = vi.fn(async () => {});
    render(view({ onReact }));
    expect(barButtons()).toEqual(["回应", "复制"]);
    await d.click(screen.getByRole("button", { name: "回应" }));
    const items = within(screen.getByRole("menu", { name: "回应" })).getAllByRole("menuitem");
    expect(items.map((i) => i.textContent)).toEqual([
      "👀 看到了",
      "👍 同意",
      "❤️ 喜欢",
      "🎉 庆祝",
      "🚀 上线",
      "🙏 谢谢",
    ]);
    await d.click(items[3] as HTMLElement);
    await wait(30);
    expect(onReact).toHaveBeenCalledExactlyOnceWith("🎉", true);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("回应先半透明显示，数据追上来后落定；点自己回过的胶囊是取消", async () => {
    const onReact = vi.fn(async () => {});
    const Host = () => {
      const [live, setLive] = useState<MessageReaction[]>([{ emoji: "👀", actors: [rondo] }]);
      (globalThis as { setLive?: typeof setLive }).setLive = setLive;
      return view({ onReact, reactions: live });
    };
    render(<Host />);
    await d.click(screen.getByRole("button", { name: "加回应" }));
    await d.click(screen.getByRole("menuitem", { name: "👍 同意" }));
    await wait(30);
    const chip = screen.getByRole("button", { name: "👍，你，按下取消" });
    expect(chip.className).toContain("pending");
    act(() =>
      (globalThis as unknown as { setLive: (r: MessageReaction[]) => void }).setLive([
        { emoji: "👀", actors: [rondo] },
        { emoji: "👍", actors: [me] },
      ]),
    );
    expect(screen.getByRole("button", { name: "👍，你，按下取消" }).className).not.toContain(
      "pending",
    );
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "👍，你，按下取消" })),
    );
    expect(onReact).toHaveBeenLastCalledWith("👍", false);
  });

  describe("卸载后的定时器与迟到的承诺", () => {
    const pickThumbsUp = async () => {
      // 假时钟下 driver 的等待会挂住：开菜单用真时钟，选表情时才换假时钟
      vi.useRealTimers();
      await d.click(screen.getByRole("button", { name: "回应" }));
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      spyTimers();
      await act(async () => fireEvent.click(screen.getByRole("menuitem", { name: "👍 同意" })));
    };

    let st: MockInstance<typeof setTimeout>;
    const cleared = new Set<unknown>();
    const settleCalls = () =>
      st.mock.calls
        .map((c, i) => (c[1] === 5000 ? st.mock.results[i]?.value : undefined))
        .filter((v) => v !== undefined);
    const spyTimers = () => {
      cleared.clear();
      st = vi.spyOn(globalThis, "setTimeout");
      const orig = globalThis.clearTimeout;
      vi.spyOn(globalThis, "clearTimeout").mockImplementation((id) => {
        cleared.add(id);
        return orig(id);
      });
    };

    it("已发送后卸载，再推进假时钟：不抛错、不报 act 警告", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      const onReact = vi.fn(async () => {});
      const { unmount } = render(view({ onReact }));
      await pickThumbsUp();
      await act(async () => {
        await Promise.resolve();
      });
      // 落定计时器（5000ms）已起；卸载要把它清掉
      const settle = settleCalls();
      expect(settle.length).toBe(1);
      unmount();
      expect(cleared.has(settle[0] as unknown as ReturnType<typeof setTimeout>)).toBe(true);
      expect(() => vi.advanceTimersByTime(60_000)).not.toThrow();
      expect(err).not.toHaveBeenCalled();
      err.mockRestore();
    });

    it("承诺在卸载之后才 resolve / reject：不起定时器、不 setState", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      for (const settle of ["ok", "fail"] as const) {
        let go!: () => void;
        const onReact = vi.fn(
          () =>
            new Promise<void>((res, rej) => {
              go = settle === "ok" ? res : () => rej(new Error("x"));
            }),
        );
        const { unmount } = render(view({ onReact }));
        await pickThumbsUp();
        unmount();
        await act(async () => {
          go();
          await Promise.resolve();
        });
        expect(settleCalls().length).toBe(0);
        expect(() => vi.advanceTimersByTime(60_000)).not.toThrow();
      }
      expect(err).not.toHaveBeenCalled();
      err.mockRestore();
    });

    it("SETTLE_MS 后以服务端为准：本地意图被丢掉", async () => {
      render(view({ onReact: async () => {} }));
      await pickThumbsUp();
      await act(async () => {
        await Promise.resolve();
      });
      expect(screen.queryByRole("button", { name: "👍，你，按下取消" })).not.toBeNull();
      act(() => vi.advanceTimersByTime(4999));
      expect(screen.queryByRole("button", { name: "👍，你，按下取消" })).not.toBeNull();
      act(() => vi.advanceTimersByTime(1));
      expect(screen.queryByRole("button", { name: "👍，你，按下取消" })).toBeNull();
    });
  });

  it("回应没发出去：退回原样，写出原因，「重试」再发一次", async () => {
    let fail = true;
    const onReact = vi.fn(async () => {
      if (fail) throw new Error("网络断了");
    });
    render(view({ onReact, reactions: [{ emoji: "🎉", actors: [me] }] }));
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "🎉，你，按下取消" })),
    );
    expect(screen.getByRole("alert").textContent).toContain("回应没发出去：网络断了");
    expect(screen.getByRole("button", { name: "🎉，你，按下取消" }).className).not.toContain(
      "pending",
    );
    fail = false;
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "重试" })));
    expect(onReact).toHaveBeenLastCalledWith("🎉", false);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("同步抛错的 onReact 与失败的承诺一样处理", async () => {
    const onReact = vi.fn(() => {
      throw new Error("没权限");
    });
    render(view({ onReact }));
    await d.click(screen.getByRole("button", { name: "回应" }));
    await d.click(screen.getByRole("menuitem", { name: "👀 看到了" }));
    await wait(30);
    expect(screen.getByRole("alert").textContent).toContain("回应没发出去：没权限");
  });

  it("胶囊的读屏名：谁回的；两人用「和」，超过五人写「等 N 人」", () => {
    const many: MessageReaction = {
      emoji: "🚀",
      actors: ["a", "b", "c", "d", "e", "f"].map((id) => ({ kind: "human" as const, id })),
    };
    render(
      view({
        onReact: async () => {},
        reactions: [{ emoji: "👀", actors: [rondo, lin] }, many],
      }),
    );
    expect(screen.getByRole("button", { name: "👀，Rondo和林晓，按下可添加" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "🚀，A、B、C等 6 人，按下可添加" })).toBeTruthy();
  });

  it("系统消息：没有回应、没有更多，但仍能复制（桌面操作条与触屏操作单都有）", async () => {
    render(
      <Message
        message={{ id: "s", body: "回合开始", system: true }}
        me={me}
        label="系统消息"
        onReact={async () => {}}
        moreActions={[{ id: "x", label: "x", onSelect: () => {} }]}
      >
        <span>内容</span>
      </Message>,
    );
    expect(barButtons()).toEqual(["复制"]);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "复制" })));
    expect(clip).toEqual(["回合开始"]);
    fireEvent.pointerDown(screen.getByText("内容"), {
      pointerType: "touch",
      clientX: 1,
      clientY: 1,
    });
    await wait(520);
    const sheet = screen.getByRole("dialog", { name: "消息操作" });
    expect(
      within(sheet)
        .getAllByRole("button")
        .map((b) => b.textContent)
        .filter(Boolean),
    ).toEqual(["复制", "关闭"]);
  });

  it("自己的消息：操作条只有「更多」，「复制」是菜单第一项，没有回应入口（对话流 v3）", async () => {
    render(
      view({
        own: true,
        onReact: async () => {},
        moreActions: [{ id: "q", label: "引用", onSelect: () => {} }],
      }),
    );
    expect(barButtons()).toEqual(["更多"]);
    await d.click(screen.getByRole("button", { name: "更多" }));
    const items = within(screen.getByRole("menu", { name: "更多" }))
      .getAllByRole("menuitem")
      .map((i) => i.textContent);
    expect(items).toEqual(["复制", "引用"]);
    await d.click(screen.getByRole("menuitem", { name: "复制" }));
    await wait(0);
    expect(clip).toEqual(["改好了：点选两次"]);
  });

  it("自己的消息没有别的动作时也有「更多」（只放复制）", () => {
    render(view({ own: true }));
    expect(barButtons()).toEqual(["更多"]);
  });

  it("菜单开着时「更多」的触发按钮 aria-expanded 为真（操作条常显靠它，样式 :has([aria-expanded=true])）", async () => {
    render(view({ moreActions: [{ id: "q", label: "引用", onSelect: () => {} }] }));
    const more = screen.getByRole("button", { name: "更多" });
    expect(more.getAttribute("aria-expanded")).not.toBe("true");
    await d.click(more);
    expect(more.getAttribute("aria-expanded")).toBe("true");
    expect(more.closest("[data-band-message]")?.querySelector('[aria-expanded="true"]')).toBe(more);
  });

  it("给了 copied：对勾由调用方点亮，不管消息自己有没有复制过", () => {
    render(view({ copied: true }));
    expect(screen.getByRole("button", { name: "已复制" })).toBeTruthy();
    cleanup();
    render(view({ copied: false }));
    expect(screen.getByRole("button", { name: "复制" })).toBeTruthy();
  });

  it("复制：写纯文本进剪贴板，按钮变对勾，onCopy 带回结果，读屏播报「已复制」", async () => {
    const onCopy = vi.fn();
    render(view({ onCopy }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "复制" })));
    expect(clip).toEqual(["改好了：点选两次"]);
    expect(onCopy).toHaveBeenCalledWith("改好了：点选两次", true);
    expect(screen.getByRole("button", { name: "已复制" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("已复制");
  });

  it("复制的对勾停两秒后复位；调用方给了 copied 时不被消息自己的计时改回", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    render(view());
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "复制" })));
    expect(screen.getByRole("button", { name: "已复制" })).toBeTruthy();
    act(() => vi.advanceTimersByTime(1999));
    expect(screen.getByRole("button", { name: "已复制" })).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole("button", { name: "复制" })).toBeTruthy();
    cleanup();
    render(view({ copied: true }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "已复制" })));
    act(() => vi.advanceTimersByTime(2500));
    expect(screen.getByRole("button", { name: "已复制" })).toBeTruthy();
  });

  it("复制被浏览器拒了：onCopy(…, false)，播报让人手动复制", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    const onCopy = vi.fn();
    render(view({ onCopy }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "复制" })));
    expect(onCopy).toHaveBeenCalledWith("改好了：点选两次", false);
    expect(screen.getByRole("status").textContent).toContain("复制不了");
  });

  it("给了 notice：播报归调用方，消息自己的「复制」不再播报", async () => {
    render(view({ notice: "已复制链接" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "复制" })));
    expect(screen.getByRole("status").textContent).toBe("已复制链接");
  });

  it("更多：只在给了 moreActions 时有；菜单项就是 MenuEntry，选中执行并关菜单", async () => {
    const run = vi.fn();
    const items: MenuEntry[] = [
      { id: "quote", label: "引用", onSelect: run },
      { kind: "separator" },
      { id: "del", label: "删除", danger: true, onSelect: () => {} },
    ];
    render(view({ moreActions: items }));
    expect(barButtons()).toEqual(["复制", "更多"]);
    await d.click(screen.getByRole("button", { name: "更多" }));
    expect(
      within(screen.getByRole("menu", { name: "更多" }))
        .getAllByRole("menuitem")
        .map((m) => m.textContent),
    ).toEqual(["引用", "删除"]);
    await d.click(screen.getByRole("menuitem", { name: "引用" }));
    await wait(30);
    expect(run).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu")).toBeNull();
    cleanup();
    render(view({ moreActions: [] }));
    expect(barButtons()).toEqual(["复制"]);
  });

  it("键盘：操作条里 ← → 在按钮间移动，首尾循环；菜单 Esc 关闭后焦点回到「更多」", async () => {
    render(
      view({
        onReact: async () => {},
        moreActions: [{ id: "q", label: "引用", onSelect: () => {} }],
      }),
    );
    const [react, copy, more] = within(bar()).getAllByRole("button");
    act(() => react?.focus());
    fireEvent.keyDown(bar(), { key: "ArrowRight" });
    expect(document.activeElement).toBe(copy);
    fireEvent.keyDown(bar(), { key: "ArrowLeft" });
    fireEvent.keyDown(bar(), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(more);
    await d.keys("Enter");
    expect(screen.getByRole("menu", { name: "更多" })).toBeTruthy();
    await d.keys("Escape");
    await wait(30);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(more);
  });

  it("触屏长按 500ms 弹出操作单：表情、复制、更多的动作都在里面；随之而来的点击被吞", async () => {
    const run = vi.fn();
    const onReact = vi.fn(async () => {});
    const opened = vi.fn();
    render(
      <Message
        message={{ id: "m1", body: "x" }}
        me={me}
        label="消息"
        onReact={onReact}
        moreActions={[
          { id: "quote", label: "引用", icon: TextQuote, onSelect: run },
          { id: "link", label: "复制链接", icon: Link, onSelect: () => {} },
        ]}
      >
        <button type="button" onClick={opened}>
          气泡
        </button>
      </Message>,
    );
    const bubble = screen.getByRole("button", { name: "气泡" });
    fireEvent.pointerDown(bubble, { pointerType: "touch", clientX: 10, clientY: 10 });
    await wait(300);
    expect(screen.queryByRole("dialog")).toBeNull();
    await wait(260);
    const sheet = screen.getByRole("dialog", { name: "消息操作" });
    fireEvent.click(bubble);
    expect(opened).not.toHaveBeenCalled();
    expect(
      within(sheet)
        .getAllByRole("button")
        .map((b) => b.textContent)
        .filter(Boolean),
    ).toEqual(["👀", "👍", "❤️", "🎉", "🚀", "🙏", "复制", "引用", "复制链接", "关闭"]);
    expect(
      sheet.querySelectorAll('.band-plugin-react-msg-mi svg[aria-hidden="true"]'),
    ).toHaveLength(3);
    await d.click(within(sheet).getByRole("button", { name: "引用" }));
    await wait(60);
    expect(run).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
    // 手指挪开不算长按；按在操作条与胶囊上不弹
    fireEvent.pointerDown(bubble, { pointerType: "touch", clientX: 10, clientY: 10 });
    fireEvent.pointerMove(bubble, { pointerType: "touch", clientX: 40, clientY: 10 });
    await wait(600);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.pointerDown(screen.getByRole("button", { name: "复制" }), {
      pointerType: "touch",
      clientX: 1,
      clientY: 1,
    });
    await wait(600);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("操作单里选表情：调 onReact 并关单；勾选项连状态写出来，点一下切换", async () => {
    const onReact = vi.fn(async () => {});
    const flip = vi.fn();
    render(
      <Message
        message={{ id: "m1", body: "x", reactions: [{ emoji: "👍", actors: [me] }] }}
        me={me}
        label="消息"
        onReact={onReact}
        moreActions={[
          { kind: "check", id: "wrap", label: "自动换行", checked: true, onCheckedChange: flip },
        ]}
      >
        <span>内容</span>
      </Message>,
    );
    fireEvent.pointerDown(screen.getByText("内容"), {
      pointerType: "touch",
      clientX: 1,
      clientY: 1,
    });
    await wait(520);
    const sheet = screen.getByRole("dialog", { name: "消息操作" });
    expect(
      within(sheet).getByRole("button", { name: "👍 同意" }).getAttribute("aria-pressed"),
    ).toBe("true");
    await d.click(within(sheet).getByRole("button", { name: "自动换行（已开）" }));
    await wait(60);
    expect(flip).toHaveBeenCalledWith(false);
    fireEvent.pointerDown(screen.getByText("内容"), {
      pointerType: "touch",
      clientX: 1,
      clientY: 1,
    });
    await wait(520);
    await d.click(screen.getByRole("button", { name: "🎉 庆祝" }));
    await wait(60);
    expect(onReact).toHaveBeenCalledWith("🎉", true);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("附件：给了 attachments 才画；图片缩略图经 resolveUrl 现取", async () => {
    const resolveUrl = vi.fn(async (id: string) => `https://files.example/${id}.png`);
    render(
      view({
        attachments: {
          items: [
            { id: "a1", name: "封面.png", size: 2048, image: true, opensInTab: true },
            { id: "a2", name: "说明.pdf", size: 1_500_000, image: false, opensInTab: true },
          ],
          resolveUrl,
        },
      }),
    );
    await wait(30);
    expect(resolveUrl).toHaveBeenCalledWith("a1", { thumb: true });
    expect(screen.getByRole("button", { name: "查看图片 封面.png" })).toBeTruthy();
    expect(screen.getByText("1.5 MB")).toBeTruthy();
    cleanup();
    render(view());
    expect(screen.queryByRole("list")).toBeNull();
  });
});

describe("useMessageList 行为", () => {
  function List() {
    const nav = useMessageList<HTMLDivElement>();
    return (
      <div ref={nav.ref} data-band-messages="" onKeyDown={nav.onKeyDown} onFocus={nav.onFocus}>
        {["一", "二", "三"].map((t) => (
          <Message key={t} message={{ id: t, body: t }} me={me} label={`消息${t}`}>
            {t}
          </Message>
        ))}
      </div>
    );
  }

  it("只有一条可 Tab 进入（缺省最新一条）；↑ ↓ Home End 在消息间走，停过的那条记住", () => {
    render(<List />);
    const msgs = screen.getAllByRole("article");
    expect(msgs.map((m) => m.tabIndex)).toEqual([-1, -1, 0]);
    act(() => msgs[2]?.focus());
    fireEvent.keyDown(msgs[2] as HTMLElement, { key: "ArrowUp" });
    expect(document.activeElement).toBe(msgs[1]);
    expect(msgs.map((m) => m.tabIndex)).toEqual([-1, 0, -1]);
    fireEvent.keyDown(msgs[1] as HTMLElement, { key: "Home" });
    expect(document.activeElement).toBe(msgs[0]);
    fireEvent.keyDown(msgs[0] as HTMLElement, { key: "ArrowUp" });
    expect(document.activeElement).toBe(msgs[0]);
    fireEvent.keyDown(msgs[0] as HTMLElement, { key: "ArrowDown" });
    expect(document.activeElement).toBe(msgs[1]);
    fireEvent.keyDown(msgs[1] as HTMLElement, { key: "ArrowDown" });
    expect(document.activeElement).toBe(msgs[2]);
    fireEvent.keyDown(msgs[0] as HTMLElement, { key: "End" });
    expect(document.activeElement).toBe(msgs[2]);
  });
});
