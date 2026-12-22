// @vitest-environment jsdom
// Composer 单独用（不经 PromptInput）：不传 `usePreview` 时没有写 / 预览。PromptInput 的用例都经 `useMarkdownPreview`，
// 钉不到「预览是空」这一支（`md` 为 null）。
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Composer,
  type ComposerKey,
  type ComposerModel,
  type ComposerProps,
  type ComposerQuota,
  composerKeys,
  selectedKey,
} from "./Composer";
import { type Draft, emptyDraft } from "./draft";

afterEach(cleanup);

function Host(p: Partial<ComposerProps> & { onSubmit: ComposerProps["onSubmit"] }) {
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  return <Composer variant="prompt" label="对话" draft={draft} onDraft={setDraft} {...p} />;
}

const box = () => screen.getByRole("textbox", { name: "对话" }) as HTMLTextAreaElement;
const type = (text: string) =>
  fireEvent.change(box(), { target: { value: text, selectionStart: text.length } });

describe("Composer 不传 usePreview", () => {
  it("没有预览区、没有「预览 / 继续写」切换键；底栏提示照常", () => {
    render(<Host onSubmit={vi.fn()} />);
    type("# 标题");
    expect(screen.queryByRole("button", { name: /^(预览|继续写)$/ })).toBeNull();
    expect(screen.queryByRole("region", { name: "预览" })).toBeNull();
    // 按整排按钮判：多画一个没名字的切换键（`md?.toggleProps` 展开 undefined）也要红
    expect(
      screen.getAllByRole("button").map((b) => b.getAttribute("aria-label") ?? b.textContent),
    ).toEqual(["发送"]);
    expect(screen.getByText("Enter 发送，Shift+Enter 换行")).toBeTruthy();
  });

  it("文本框外层仍有叠放容器类（宽度规则挂在它上：缺了文本框会塌成内容宽）", () => {
    render(<Host onSubmit={vi.fn()} />);
    expect(box().parentElement?.classList.contains("band-plugin-react-prompt-stack")).toBe(true);
  });

  it("Enter 仍发送、Shift+Enter 不发；发出后清空", async () => {
    const onSubmit = vi.fn();
    render(<Host onSubmit={onSubmit} />);
    type("改一下");
    fireEvent.keyDown(box(), { key: "Enter", shiftKey: true });
    expect(onSubmit).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.keyDown(box(), { key: "Enter" });
    });
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ text: "改一下" }));
    expect(box().value).toBe("");
  });

  it("长粘贴照旧折成条目；foldPaste=false 不拦", () => {
    const long = "需".repeat(3000);
    const { unmount } = render(<Host onSubmit={vi.fn()} />);
    expect(fireEvent.paste(box(), { clipboardData: { files: [], getData: () => long } })).toBe(
      false,
    );
    expect(screen.getByText("粘贴的文本 · 1 行")).toBeTruthy();
    unmount();
    render(<Host onSubmit={vi.fn()} foldPaste={false} />);
    expect(fireEvent.paste(box(), { clipboardData: { files: [], getData: () => long } })).toBe(
      true,
    );
  });
});

describe("Composer 八个区（输入框框架 note 2026-11-23）", () => {
  const teamKey: ComposerKey = {
    id: "team",
    name: "海报工坊的 key",
    from: "工坊提供",
    models: [
      { id: "sonnet", name: "Sonnet 5.5" },
      { id: "haiku", name: "Haiku 5.5" },
    ],
  };
  const projKey: ComposerKey = {
    id: "proj",
    name: "读书会 GLM",
    from: "项目设置",
    models: [
      { id: "glm", name: "GLM-4.6" },
      { id: "glmair", name: "GLM-4.5 Air" },
    ],
  };
  const mgKey: ComposerKey & { usage: ComposerQuota } = {
    id: "mg",
    name: "我的 团队网关",
    from: "Band 开通",
    models: [
      { id: "sonnet", name: "Sonnet 5.5" },
      { id: "ds", name: "DeepSeek v4.1 flash", short: "v4.1 flash" },
    ],
    usage: { ratio: 0.37, note: "12 月 1 日重置" },
  };
  const keyed = (p: Partial<ComposerModel>): ComposerModel => ({
    groups: [{ title: "这个项目的 key", keys: [teamKey, projKey] }],
    value: { key: "team", model: "sonnet" },
    onChange: vi.fn(),
    ...p,
  });

  it("对象在框外上方，宿主的提醒带修复按钮", () => {
    const fix = vi.fn();
    const { container } = render(
      <Host
        onSubmit={vi.fn()}
        object={<b>首条需求</b>}
        notice={{
          text: "教具 还没配模型",
          tone: "warn",
          action: { label: "去配置", onClick: fix },
        }}
      />,
    );
    const obj = container.querySelector(".band-plugin-react-prompt-object");
    expect(obj?.textContent).toBe("首条需求");
    const status = screen.getByRole("status");
    expect(status.getAttribute("data-tone")).toBe("warn");
    fireEvent.click(screen.getByRole("button", { name: "去配置" }));
    expect(fix).toHaveBeenCalled();
  });

  it("给了后果就画在框外下方，底栏不再写按键说明；空后果不画这一行", () => {
    const { container, unmount } = render(
      <Host onSubmit={vi.fn()} consequence="Enter 用 教具 新建「分数教具」" />,
    );
    const below = container.querySelector(".band-plugin-react-prompt-below");
    expect(below?.textContent).toBe("Enter 用 教具 新建「分数教具」");
    expect(container.querySelector(".band-plugin-react-prompt-box")?.contains(below)).toBe(false);
    expect(container.querySelector(".band-plugin-react-prompt-hint")).toBeNull();
    unmount();
    const r = render(<Host onSubmit={vi.fn()} consequence="" />);
    expect(r.container.querySelector(".band-plugin-react-prompt-below")).toBeNull();
    expect(screen.queryByText(/Shift\+Enter 换行/)).toBeNull();
  });

  it("能力收进「+」菜单，工具栏不再单放「/ 能力」", () => {
    render(
      <Host
        onSubmit={vi.fn()}
        capabilities={{ list: [{ id: "q", name: "查询", kind: "skill" }] }}
      />,
    );
    // 工具栏不再单放「/ 能力」：唯一带「能力」的按钮就是「+」，菜单里才有具体项
    expect(screen.getAllByRole("button", { name: /能力/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "添加能力" }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: /查询/ }));
    expect(screen.getByRole("list", { name: "引用、能力与连接器" }).textContent).toContain("查询");
  });

  it("去向：按钮写名字，选一项回调并关菜单", () => {
    const pick = vi.fn();
    render(
      <Host
        onSubmit={vi.fn()}
        route={{
          label: "用哪个工坊",
          name: "自由创作",
          data: { "band-guide": "workshop-pick" },
          items: [
            { id: "free", label: "自由创作", checked: true, group: "最近用过", onSelect: vi.fn() },
            { id: "edu", label: "教具", badge: "推荐", group: "最近用过", onSelect: pick },
            { id: "new", label: "新建工坊", separated: true, onSelect: vi.fn() },
          ],
        }}
      />,
    );
    const trigger = screen.getByRole("button", { name: "用哪个工坊：自由创作" });
    expect(trigger.getAttribute("data-band-guide")).toBe("workshop-pick");
    fireEvent.click(trigger);
    expect(screen.getByText("最近用过")).toBeTruthy();
    fireEvent.click(screen.getByRole("menuitem", { name: /教具/ }));
    expect(pick).toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("模型与 key：一项一行，来源是名字后的标签；下半段只列选中那个 key 的模型；还没上线的组整组灰掉", () => {
    const onChange = vi.fn();
    render(
      <Host
        onSubmit={vi.fn()}
        model={keyed({
          onChange,
          groups: [
            { title: "这个项目的 key", keys: [teamKey, projKey] },
            { title: "只这次用我自己的", unavailable: "还没上线", keys: [mgKey] },
          ],
        })}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sonnet 5.5 · 海报工坊的 key" }));
    const keys = screen.getAllByRole("menuitemradio").filter((b) => b.hasAttribute("data-key"));
    expect(keys.map((k) => k.textContent)).toEqual([
      "海报工坊的 key工坊提供",
      "读书会 GLM项目设置",
      "我的 团队网关Band 开通",
    ]);
    expect(keys[0]?.querySelector(".tag")?.textContent).toBe("工坊提供");
    expect(screen.getByText("只这次用我自己的 · 还没上线")).toBeTruthy();
    expect(keys[2]?.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(keys[2] as HTMLElement);
    expect(onChange).not.toHaveBeenCalled();
    // 下半段只列这个 key 的模型；菜单里不画数字快捷键
    expect(screen.getByText("模型")).toBeTruthy();
    const models = screen.getAllByRole("menuitemradio").filter((b) => b.hasAttribute("data-model"));
    expect(models.map((m) => m.textContent)).toEqual(["Sonnet 5.5", "Haiku 5.5"]);
    expect(models[1]?.getAttribute("aria-keyshortcuts")).toBe("2");
    // 换 key：原模型那个没有，换成它的第一个；菜单不关，接着挑模型
    fireEvent.click(keys[1] as HTMLElement);
    expect(onChange).toHaveBeenCalledWith({ key: "proj", model: "glm" });
    expect(screen.getByRole("menu")).toBeTruthy();
    // 菜单里没有加 key 的入口
    expect(screen.queryByText(/添加/)).toBeNull();
  });

  it("更多模型跟随主菜单平移，搜索缩短列表不移动搜索框，关闭后停止跟踪", () => {
    let shift = 0;
    let id = 0;
    const frames = new Map<number, FrameRequestCallback>();
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      frames.set(++id, callback);
      return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((handle) => {
      frames.delete(handle);
    });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      const top = this.classList.contains("band-plugin-react-prompt-menu") ? 100 : 300;
      return new DOMRect(100 + shift, top + shift, 250, 30);
    });
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
    const height = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(100);
    const tick = () =>
      act(() => {
        const pending = [...frames];
        frames.clear();
        for (const [, callback] of pending) callback(0);
      });
    try {
      render(
        <Host
          onSubmit={vi.fn()}
          model={keyed({
            value: { key: "mg", model: "0" },
            groups: [
              {
                title: "模型配置",
                keys: [
                  {
                    ...mgKey,
                    unavailable: undefined,
                    models: Array.from({ length: 14 }, (_, i) => ({
                      id: String(i),
                      name: `模型${i}`,
                    })),
                  },
                ],
              },
            ],
          })}
        />,
      );
      fireEvent.click(screen.getByRole("button", { name: "模型0 · 我的 团队网关" }));
      fireEvent.click(screen.getByRole("menuitem", { name: /更多模型/ }));
      const sub = screen.getByRole("menu", { name: "更多模型" });
      expect(sub.style.left).toBe("354px");
      expect(sub.style.top).toBe("230px");
      shift = 100;
      tick();
      expect(sub.style.left).toBe("454px");
      expect(sub.style.top).toBe("330px");
      height.mockReturnValue(30);
      fireEvent.change(screen.getByRole("textbox", { name: "找模型" }), { target: { value: "12" } });
      tick();
      expect(sub.style.top).toBe("330px");
      cleanup();
      expect(frames.size).toBe(0);
    } finally {
      cleanup();
      vi.restoreAllMocks();
    }
  });

  it("挑模型后关菜单；数字键直接选前几个；超过四个收进「更多模型」，向右弹一层", () => {
    const onChange = vi.fn();
    const many = {
      ...mgKey,
      unavailable: undefined,
      models: ["a", "b", "c", "d", "e"].map((id) => ({ id, name: `模型${id}` })),
    };
    render(
      <Host
        onSubmit={vi.fn()}
        model={keyed({
          onChange,
          value: { key: "mg", model: "a" },
          groups: [{ title: "这个项目的 key", keys: [many] }],
        })}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "模型a · 我的 团队网关" }));
    expect(screen.queryByText("模型e")).toBeNull();
    const moreRow = screen.getByRole("menuitem", { name: /更多模型/ });
    expect(moreRow.textContent).toBe("更多模型1");
    fireEvent.click(moreRow);
    const sub = screen.getByRole("menu", { name: "更多模型" });
    expect(sub.textContent).toContain("模型e");
    // 焦点进了子菜单；← 收回，焦点还给「更多模型」
    expect(sub.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "ArrowLeft" });
    expect(screen.queryByRole("menu", { name: "更多模型" })).toBeNull();
    expect(document.activeElement).toBe(moreRow);
    // → 再打开
    fireEvent.keyDown(moreRow, { key: "ArrowRight" });
    fireEvent.click(screen.getByRole("menuitemradio", { name: /模型e/ }));
    expect(onChange).toHaveBeenLastCalledWith({ key: "mg", model: "e" });
    expect(screen.queryByRole("menu")).toBeNull();
    // 数字键直接选前几个
    fireEvent.click(screen.getByRole("button", { name: "模型a · 我的 团队网关" }));
    fireEvent.keyDown(screen.getByRole("menu", { name: "模型与 key" }), { key: "3" });
    expect(onChange).toHaveBeenLastCalledWith({ key: "mg", model: "c" });
  });

  it.each([false, true])("更多模型两次 Esc 逐层复焦（窄屏=%s）", (narrow) => {
    render(
      <Host
        narrow={narrow}
        onSubmit={vi.fn()}
        model={keyed({
          value: { key: "mg", model: "0" },
          groups: [{ title: "我的 key", keys: [{
            ...mgKey,
            unavailable: undefined,
            models: Array.from({ length: 14 }, (_, i) => ({ id: String(i), name: `模型${i}` })),
          }] }],
        })}
      />,
    );
    const trigger = screen.getByRole("button", { name: "模型0 · 我的 团队网关" });
    fireEvent.click(trigger);
    const original = screen.getByRole("menuitem", { name: /更多模型/ });
    fireEvent.click(original);
    expect(original.isConnected).toBe(!narrow);
    const search = screen.getByRole("textbox", { name: "找模型" });
    expect(document.activeElement).toBe(search);
    fireEvent.keyDown(search, { key: "Escape" });
    expect(screen.queryByRole("menu", { name: "更多模型" })).toBeNull();
    const returned = screen.getByRole("menuitem", { name: /更多模型/ });
    expect(returned.isConnected).toBe(true);
    expect(document.activeElement).toBe(returned);
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("用量圆环：读得到的 key 画进度，浮层里其余写「暂不支持查看用量」，底下去个人设置", () => {
    const go = vi.fn();
    render(
      <Host
        onSubmit={vi.fn()}
        model={keyed({
          value: { key: "mg", model: "sonnet" },
          groups: [
            { title: "这个项目的 key", keys: [teamKey, { ...mgKey, unavailable: undefined }] },
          ],
          usageNote: "只有 Band 为你开通的 团队网关 看得到用量。",
          usageLink: { label: "去个人设置看完整用量", onClick: go },
        })}
      />,
    );
    const ring = screen.getByRole("button", { name: "我的 团队网关 已用 37%" });
    fireEvent.click(ring);
    const dialog = screen.getByRole("dialog", { name: "用量" });
    expect(dialog.textContent).toContain("工坊提供 · 暂不支持查看用量");
    expect(dialog.textContent).toContain("12 月 1 日重置");
    expect(dialog.textContent).toContain("在用");
    expect(dialog.querySelectorAll(".progress")).toHaveLength(1);
    fireEvent.click(screen.getByRole("menuitem", { name: "去个人设置看完整用量" }));
    expect(go).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("读不到用量的 key 在用时，圆环写「暂不支持查看用量」；没有一个读得到用量时不画圆环", () => {
    const { container, unmount } = render(<Host onSubmit={vi.fn()} model={keyed({})} />);
    expect(container.querySelector('[data-kind="usage"]')).toBeNull();
    unmount();
    render(
      <Host
        onSubmit={vi.fn()}
        model={keyed({ groups: [{ title: "这个项目的 key", keys: [teamKey, mgKey] }] })}
      />,
    );
    expect(screen.getByRole("button", { name: "海报工坊的 key 暂不支持查看用量" })).toBeTruthy();
  });

  it("按钮上只写模型名（key 写在读屏名与悬停提示里）；列出来但选不了的模型灰着、不占数字键", () => {
    const onChange = vi.fn();
    render(
      <Host
        onSubmit={vi.fn()}
        model={keyed({
          onChange,
          groups: [
            {
              title: "这个项目的 key",
              keys: [
                {
                  ...projKey,
                  models: [
                    projKey.models[0] ?? { id: "glm", name: "GLM" },
                    { id: "other", name: "别的模型", unavailable: "这把 key 暂时用不了它" },
                  ],
                },
              ],
            },
          ],
          value: { key: "proj", model: projKey.models[0]?.id ?? "glm" },
        })}
      />,
    );
    const btn = screen.getByRole("button", {
      name: `${projKey.models[0]?.name} · ${projKey.name}`,
    });
    expect(btn.textContent).toBe(projKey.models[0]?.name);
    expect(btn.getAttribute("title")).toBe(`${projKey.models[0]?.name} · ${projKey.name}`);
    fireEvent.click(btn);
    const other = screen.getByRole("menuitemradio", { name: /别的模型/ });
    expect(other.getAttribute("aria-disabled")).toBe("true");
    expect(other.getAttribute("title")).toContain("这把 key 暂时用不了它");
    fireEvent.click(other);
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "2" });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("模型行：类型标签跟在名字后，默认模型写「默认」，倍率靠右；读不到的不画", () => {
    render(
      <Host
        onSubmit={vi.fn()}
        model={keyed({
          value: { key: "team", model: "haiku" },
          groups: [
            {
              title: "这个项目的 key",
              keys: [
                {
                  ...teamKey,
                  models: [
                    {
                      id: "sonnet",
                      name: "Sonnet 5.5",
                      tag: "多模态",
                      rate: "2×",
                      isDefault: true,
                    },
                    { id: "haiku", name: "Haiku 5.5", tag: "文本" },
                  ],
                },
              ],
            },
          ],
        })}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Haiku 5.5 · 海报工坊的 key" }));
    const [sonnet, haiku] = screen
      .getAllByRole("menuitemradio")
      .filter((b) => b.hasAttribute("data-model"));
    expect(sonnet?.textContent).toBe("Sonnet 5.5多模态默认2×");
    expect(haiku?.textContent).toBe("Haiku 5.5文本");
    expect(haiku?.querySelector(".band-plugin-react-prompt-rate")).toBeNull();
  });

  it("手机档：「更多模型」在菜单里翻到第二层，有返回；超过 8 个带搜索框", () => {
    const onChange = vi.fn();
    const ids = Array.from({ length: 14 }, (_, i) => `m${i}`);
    render(
      <Host
        onSubmit={vi.fn()}
        narrow
        model={keyed({
          onChange,
          value: { key: "mg", model: "m0" },
          groups: [
            {
              title: "这个项目的 key",
              keys: [{ ...mgKey, models: ids.map((id) => ({ id, name: `model-${id}` })) }],
            },
          ],
        })}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /· 我的 团队网关$/ }));
    fireEvent.click(screen.getByRole("menuitem", { name: /更多模型/ }));
    expect(screen.queryByRole("menuitemradio", { name: /我的 团队网关/ })).toBeNull();
    const find = screen.getByRole("textbox", { name: "找模型" });
    fireEvent.change(find, { target: { value: "m12" } });
    expect(screen.getAllByRole("menuitemradio").map((b) => b.textContent)).toEqual(["model-m12"]);
    fireEvent.keyDown(find, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith({ key: "mg", model: "m12" });
  });

  it("选中的 key 到 80% 模型名变琥珀，用完变红、发送键不能按", () => {
    const at = (ratio: number) =>
      keyed({
        value: { key: "mg", model: "sonnet" },
        groups: [
          {
            title: "这个项目的 key",
            keys: [{ ...mgKey, unavailable: undefined, usage: { ...mgKey.usage, ratio } }],
          },
        ],
      });
    const { unmount } = render(<Host onSubmit={vi.fn()} model={at(0.92)} />);
    type("写点什么");
    expect(screen.getByRole("button", { name: /· 我的 团队网关$/ }).getAttribute("data-tone")).toBe(
      "warn",
    );
    expect((screen.getByRole("button", { name: "发送" }) as HTMLButtonElement).disabled).toBe(
      false,
    );
    unmount();
    render(<Host onSubmit={vi.fn()} model={at(1)} />);
    type("写点什么");
    expect(screen.getByRole("button", { name: /· 我的 团队网关$/ }).getAttribute("data-tone")).toBe(
      "out",
    );
    // 宿主没给提醒也有原因可读：发送键自己说为什么按不了
    const send = screen.getByRole("button", {
      name: "我的 团队网关的额度用完了，换一个 key 再发",
    });
    expect((send as HTMLButtonElement).disabled).toBe(true);
  });

  it("打开模型菜单焦点落在选中的模型，不落在 key 行；面板里的搜索框自己留着焦点", () => {
    const { unmount } = render(
      <Host onSubmit={vi.fn()} model={keyed({ value: { key: "team", model: "haiku" } })} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Haiku 5.5 · 海报工坊的 key" }));
    const focused = document.activeElement as HTMLElement;
    expect(focused.getAttribute("aria-checked")).toBe("true");
    expect(focused.textContent).toContain("Haiku 5.5");
    // Esc 关掉后焦点回到模型按钮
    fireEvent.keyDown(focused, { key: "Escape" });
    expect(document.activeElement?.getAttribute("data-kind")).toBe("model");
    unmount();
    render(
      <Host
        onSubmit={vi.fn()}
        route={{
          label: "工坊",
          name: "教具",
          panel: () => (
            <>
              {/* biome-ignore lint/a11y/noAutofocus: 测试面板的搜索框 */}
              <input aria-label="搜工坊" autoFocus />
              <button type="button" role="menuitem">
                教具
              </button>
            </>
          ),
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "工坊：教具" }));
    const search = screen.getByRole("textbox", { name: "搜工坊" });
    expect(document.activeElement).toBe(search);
    fireEvent.keyDown(search, { key: "ArrowDown" });
    expect(document.activeElement).toBe(search);
  });

  it("结构化提醒正文为空不画；没有一个 key 时不画模型按钮，额度用完也不拦发送", () => {
    const { container } = render(
      <Host
        onSubmit={vi.fn()}
        notice={{ text: "", tone: "bad" }}
        model={keyed({ groups: [{ title: "这个项目的 key", keys: [] }] })}
      />,
    );
    expect(container.querySelector(".band-plugin-react-prompt-notice")).toBeNull();
    expect(container.querySelector('[data-kind="model"]')).toBeNull();
    type("写点什么");
    expect((screen.getByRole("button", { name: "发送" }) as HTMLButtonElement).disabled).toBe(
      false,
    );
  });

  it("旧形状（options / value 字符串）传进来不崩：当没有 key，不画模型按钮与用量圆环", () => {
    const legacy = {
      options: [{ id: "m1", name: "模型一" }],
      value: "m1",
    } as unknown as ComposerModel;
    expect(composerKeys(legacy)).toEqual([]);
    expect(selectedKey(legacy)).toBeUndefined();
    const { container } = render(<Host onSubmit={vi.fn()} model={legacy} />);
    expect(container.querySelector('[data-kind="model"]')).toBeNull();
    expect(container.querySelector('[data-kind="usage"]')).toBeNull();
  });

  it("key 还没读到（空组）时版式同没有模型：底栏照旧写按键说明，读到前后不跳", () => {
    render(<Host onSubmit={vi.fn()} model={keyed({ groups: [] })} />);
    expect(screen.getByText("Enter 发送，Shift+Enter 换行")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /模型/ })).toBeNull();
  });

  const outModel = (extra: Partial<ComposerModel>) =>
    keyed({
      value: { key: "mg", model: "sonnet" },
      groups: [
        {
          title: "这个项目的 key",
          keys: [{ ...mgKey, unavailable: undefined, usage: { ...mgKey.usage, ratio: 1 } }],
        },
      ],
      ...extra,
    });

  it("模型按钮只是暂时禁用（宿主在刷新）：额度用完照样拦发送", () => {
    render(<Host onSubmit={vi.fn()} model={outModel({ disabled: true })} />);
    type("写点什么");
    const send = screen.getByRole("button", {
      name: "我的 团队网关的额度用完了，换一个 key 再发",
    });
    expect((send as HTMLButtonElement).disabled).toBe(true);
  });

  it("模型按钮换成 modelControl 后：额度用完仍按 model 拦发送，模型按钮不画，modelControl 画出来", () => {
    render(
      <Host
        onSubmit={vi.fn()}
        model={outModel({})}
        modelControl={<button type="button">模型配置</button>}
      />,
    );
    type("写点什么");
    expect(screen.getByRole("button", { name: "模型配置" })).toBeTruthy();
    expect(document.querySelector('[data-kind="model"]')).toBeNull();
    const send = screen.getByRole("button", {
      name: "我的 团队网关的额度用完了，换一个 key 再发",
    });
    expect((send as HTMLButtonElement).disabled).toBe(true);
  });

  it("key 锁死（换不了）时额度用完不拦发送（换不了 key 就不能把人卡住）", () => {
    render(<Host onSubmit={vi.fn()} model={outModel({ locked: true })} />);
    type("写点什么");
    expect((screen.getByRole("button", { name: "发送" }) as HTMLButtonElement).disabled).toBe(
      false,
    );
  });

  it("当前模型不在选项里时写「选模型」，没有短名只画一个名字", () => {
    render(<Host onSubmit={vi.fn()} model={keyed({ value: { key: "team", model: "gone" } })} />);
    const btn = screen.getByRole("button", { name: "选模型 · 海报工坊的 key" });
    expect(btn.querySelectorAll(".band-plugin-react-prompt-ctl-name")).toHaveLength(1);
  });

  it("空提醒不画；旧宿主的一句话提醒留在底栏，用了框架的画在框上方", () => {
    const { container, unmount } = render(<Host onSubmit={vi.fn()} notice="" />);
    expect(container.querySelector(".band-plugin-react-prompt-notice")).toBeNull();
    unmount();
    const legacy = render(<Host onSubmit={vi.fn()} notice="引用没加上" />);
    expect(legacy.container.querySelector(".band-plugin-react-prompt-notice")).toBeNull();
    expect(
      legacy.container.querySelector(".band-plugin-react-prompt-hint[data-notice]")?.textContent,
    ).toBe("引用没加上");
    legacy.unmount();
    const framed = render(
      <Host onSubmit={vi.fn()} notice="引用没加上" route={{ label: "工坊", name: "教具" }} />,
    );
    expect(framed.container.querySelector(".band-plugin-react-prompt-notice")?.textContent).toBe(
      "引用没加上",
    );
    // 用了框架、没给 consequence：底栏不再写按键说明
    expect(framed.container.querySelector(".band-plugin-react-prompt-hint")).toBeNull();
    expect(framed.container.querySelector(".band-plugin-react-prompt-below")).toBeNull();
  });

  it("发出途中可及名跟着宿主给的可见字（「发布中…」读成「发布中」），没给可见字才读「发送中」", async () => {
    let done: (v: boolean) => void = () => {};
    const onSubmit = vi.fn(
      (_d: Draft) =>
        new Promise<boolean>((r) => {
          done = r;
        }),
    );
    function Busy() {
      const [sending, setSending] = useState(false);
      return (
        <Host
          onSubmit={async (d) => {
            setSending(true);
            const ok = await onSubmit(d);
            setSending(false);
            return ok;
          }}
          submitLabel="发布"
          submitText={sending ? "发布中…" : "发布"}
        />
      );
    }
    const r = render(<Busy />);
    type("改一下");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "发布" })));
    const busy = screen.getByRole("button", { name: "发布中" });
    expect(busy.textContent).toBe("发布中…");
    await act(async () => done(true));
    r.unmount();
    let done2: (v: boolean) => void = () => {};
    render(
      <Host
        onSubmit={() =>
          new Promise<boolean>((res) => {
            done2 = res;
          })
        }
      />,
    );
    type("改一下");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "发送" })));
    expect(screen.getByRole("button", { name: "发送中" })).toBeTruthy();
    await act(async () => done2(true));
  });

  it("尺寸缺省跟变体走，宿主可以改；手机档按钮写模型短名", () => {
    const { container, unmount } = render(<Host onSubmit={vi.fn()} />);
    expect(container.firstElementChild?.getAttribute("data-size")).toBe("standard");
    unmount();
    const r = render(
      <Host
        onSubmit={vi.fn()}
        size="compact"
        narrow
        model={keyed({
          value: { key: "mg", model: "ds" },
          groups: [{ title: "这个项目的 key", keys: [mgKey] }],
        })}
      />,
    );
    const root = r.container.firstElementChild;
    expect(root?.getAttribute("data-size")).toBe("compact");
    expect(root?.hasAttribute("data-narrow")).toBe(true);
    const btn = screen.getByRole("button", { name: /· 我的 团队网关$/ });
    const ds = mgKey.models.find((m) => m.id === "ds");
    expect(btn.textContent).toBe(ds?.short ?? ds?.name);
  });

  it("不画发送键时 Enter 换行不发送；宿主可以标红正文、改行数（新建工坊页的流程描述）", () => {
    const onSubmit = vi.fn();
    render(<Host onSubmit={onSubmit} submitKey={false} invalid rows={5} consequence="还差流程" />);
    type("先写教学设计");
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "发送" })).toBeNull();
    expect(box().getAttribute("aria-invalid")).toBe("true");
    expect(box().rows).toBe(5);
  });
});

describe("clearOnSend：按下就清空，没发成再放回", () => {
  it("onSubmit 还没兑现时框已经空了；兑现后保持空", async () => {
    let done: (v?: unknown) => void = () => {};
    const onSubmit = vi.fn(
      () =>
        new Promise((r) => {
          done = r;
        }),
    );
    render(<Host onSubmit={onSubmit} clearOnSend />);
    type("改一下");
    await act(async () => {
      fireEvent.keyDown(box(), { key: "Enter" });
    });
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ text: "改一下" }));
    expect(box().value).toBe("");
    await act(async () => done());
    expect(box().value).toBe("");
  });

  it("没发成（抛错）：发出的那份放回框里，发送途中新敲的字接在后面", async () => {
    let fail: (e: Error) => void = () => {};
    const onSubmit = vi.fn(
      () =>
        new Promise((_, reject) => {
          fail = reject;
        }),
    );
    render(<Host onSubmit={onSubmit} clearOnSend />);
    type("改一下");
    await act(async () => {
      fireEvent.keyDown(box(), { key: "Enter" });
    });
    expect(box().value).toBe("");
    type("还有按钮");
    await act(async () => fail(new Error("网络断了")));
    expect(box().value).toBe("改一下\n还有按钮");
    expect(screen.getByText(/网络断了/)).toBeTruthy();
  });

  it("onSubmit 兑现成 false（宿主没发）：原样放回", async () => {
    render(<Host onSubmit={async () => false} clearOnSend />);
    type("改一下");
    await act(async () => {
      fireEvent.keyDown(box(), { key: "Enter" });
    });
    expect(box().value).toBe("改一下");
  });

  it("不开 clearOnSend：兑现之前框里的字还在（发完就跳走或收起的框）", async () => {
    let done: (v?: unknown) => void = () => {};
    render(
      <Host
        onSubmit={() =>
          new Promise((r) => {
            done = r;
          })
        }
      />,
    );
    type("改一下");
    await act(async () => {
      fireEvent.keyDown(box(), { key: "Enter" });
    });
    expect(box().value).toBe("改一下");
    await act(async () => done());
    expect(box().value).toBe("");
  });
});

describe("allowEmpty：外挂字段已有选择时允许空草稿提交", () => {
  const outModel: ComposerModel = {
    groups: [
      {
        title: "这个项目的 key",
        keys: [
          {
            id: "mg",
            name: "我的团队网关",
            from: "Band 开通",
            models: [{ id: "sonnet", name: "Sonnet 5.5" }],
            usage: { ratio: 1 },
          },
        ],
      },
    ],
    value: { key: "mg", model: "sonnet" },
    onChange: vi.fn(),
  };

  it("未传 allowEmpty 时空草稿不可点击发送，Enter 也不提交", () => {
    const onSubmit = vi.fn();
    render(<Host onSubmit={onSubmit} />);
    const send = screen.getByRole("button", { name: "发送" }) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    expect(send.querySelector("svg.lucide-arrow-up")).toBeTruthy();
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("allowEmpty={true} 时空草稿可点击发送，且桌面 Enter 可提交并显示回车图标", async () => {
    const onSubmit = vi.fn();
    const { unmount } = render(<Host onSubmit={onSubmit} allowEmpty />);
    const send = screen.getByRole("button", { name: "发送" }) as HTMLButtonElement;
    expect(send.disabled).toBe(false);
    expect(send.querySelector("svg.lucide-corner-down-left")).toBeTruthy();
    await act(async () => {
      fireEvent.click(send);
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenLastCalledWith(emptyDraft());
    await act(async () => {
      fireEvent.keyDown(box(), { key: "Enter" });
    });
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(onSubmit).toHaveBeenLastCalledWith(emptyDraft());
    unmount();

    // 窄屏仍可发送，但不显示回车图标
    const narrowView = render(<Host onSubmit={onSubmit} allowEmpty narrow />);
    const narrowSend = screen.getByRole("button", { name: "发送" }) as HTMLButtonElement;
    expect(narrowSend.disabled).toBe(false);
    expect(narrowSend.querySelector("svg.lucide-arrow-up")).toBeTruthy();
    narrowView.unmount();

    // arrowSubmit 仍可发送，但保持向上箭头
    render(<Host onSubmit={onSubmit} allowEmpty arrowSubmit />);
    const arrowSend = screen.getByRole("button", { name: "发送" }) as HTMLButtonElement;
    expect(arrowSend.disabled).toBe(false);
    expect(arrowSend.querySelector("svg.lucide-arrow-up")).toBeTruthy();
    expect(arrowSend.querySelector("svg.lucide-corner-down-left")).toBeNull();
  });

  it("allowEmpty={true} 与 stop 同传且草稿为空时：停止键占位，按 Enter 不静默提交", () => {
    const onSubmit = vi.fn();
    const onStop = vi.fn();
    render(<Host onSubmit={onSubmit} allowEmpty stop={{ onStop, label: "停止这一回合" }} />);
    expect(screen.getByRole("button", { name: "停止这一回合" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "发送" })).toBeNull();
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onStop).not.toHaveBeenCalled();
  });

  it("allowEmpty={true} 时仍受 disabledReason、busy、blocked（提交中）与 quotaOut 门禁拦截", async () => {
    const onSubmit = vi.fn();
    const { unmount } = render(
      <Host onSubmit={onSubmit} allowEmpty disabledReason="你没有权限发送" />,
    );
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "发送" })).toBeNull();
    expect(screen.getByText("你没有权限发送")).toBeTruthy();
    unmount();

    const busyView = render(<Host onSubmit={onSubmit} allowEmpty busy />);
    expect((screen.getByRole("button", { name: "发送" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
    busyView.unmount();

    let finish!: () => void;
    const inflight = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const postingView = render(<Host onSubmit={inflight} allowEmpty />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "发送" }));
    });
    expect(inflight).toHaveBeenCalledTimes(1);
    expect((screen.getByRole("button", { name: "发送中" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    await act(async () => {
      fireEvent.keyDown(box(), { key: "Enter" });
    });
    expect(inflight).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    postingView.unmount();

    render(<Host onSubmit={onSubmit} allowEmpty model={outModel} />);
    const quotaSend = screen.getByRole("button", {
      name: "我的团队网关的额度用完了，换一个 key 再发",
    }) as HTMLButtonElement;
    expect(quotaSend.disabled).toBe(true);
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("allowEmpty={true} 与 required={true} 同传时仍拦截空正文并回调 onMissing，且不显示回车图标", () => {
    const onSubmit = vi.fn();
    const onMissing = vi.fn();
    render(<Host onSubmit={onSubmit} allowEmpty required onMissing={onMissing} />);
    const send = screen.getByRole("button", { name: "发送" }) as HTMLButtonElement;
    expect(send.disabled).toBe(false);
    expect(send.querySelector("svg.lucide-arrow-up")).toBeTruthy();
    expect(send.querySelector("svg.lucide-corner-down-left")).toBeNull();
    fireEvent.click(send);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onMissing).toHaveBeenCalledTimes(1);
    expect(box().getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(box());
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onMissing).toHaveBeenCalledTimes(2);
  });

  it("等待附件上传期间草稿被清空：默认取消提交，allowEmpty={true} 仍自动续发；中途关闭 allowEmpty 会取消等待", async () => {
    const makeUploader = () => ({
      limits: {
        maxPerMessage: 20,
        maxFileBytes: 1_000_000_000,
        maxImageBytes: 20_000_000,
        maxTotalBytes: 2_000_000_000,
      },
      upload: () => new Promise<{ attachmentId: string }>(() => {}),
    });
    const file = new File([new Uint8Array(4)], "图.png", { type: "image/png" });

    const onDefault = vi.fn();
    const firstView = render(<Host onSubmit={onDefault} attach={makeUploader()} />);
    fireEvent.paste(box(), { clipboardData: { files: [file], getData: () => "" } });
    fireEvent.click(screen.getByRole("button", { name: "发送" }));
    expect(screen.getByRole("button", { name: /等 1 个附件传完就发送/ })).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "移除 图.png" }));
    });
    expect(onDefault).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /等 \d+ 个附件传完/ })).toBeNull();
    firstView.unmount();

    const onAllowed = vi.fn();
    const secondView = render(<Host onSubmit={onAllowed} attach={makeUploader()} allowEmpty />);
    fireEvent.paste(box(), { clipboardData: { files: [file], getData: () => "" } });
    fireEvent.click(screen.getByRole("button", { name: "发送" }));
    expect(screen.getByRole("button", { name: /等 1 个附件传完就发送/ })).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "移除 图.png" }));
    });
    expect(onAllowed).toHaveBeenCalledTimes(1);
    expect(onAllowed).toHaveBeenCalledWith(emptyDraft());
    secondView.unmount();

    // busy 期间草稿被清空且 allowEmpty 从 true 切回 false：取消等待，busy 解除后不误发
    const onRevoked = vi.fn();
    const uploader = makeUploader();
    const thirdView = render(<Host onSubmit={onRevoked} attach={uploader} allowEmpty />);
    fireEvent.paste(box(), { clipboardData: { files: [file], getData: () => "" } });
    fireEvent.click(screen.getByRole("button", { name: "发送" }));
    expect(screen.getByRole("button", { name: /等 1 个附件传完就发送/ })).toBeTruthy();
    thirdView.rerender(<Host onSubmit={onRevoked} attach={uploader} allowEmpty busy />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "移除 图.png" }));
    });
    expect(onRevoked).not.toHaveBeenCalled();
    thirdView.rerender(<Host onSubmit={onRevoked} attach={uploader} allowEmpty={false} busy />);
    thirdView.rerender(<Host onSubmit={onRevoked} attach={uploader} allowEmpty={false} />);
    expect(onRevoked).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /等 \d+ 个附件传完/ })).toBeNull();
  });
});
