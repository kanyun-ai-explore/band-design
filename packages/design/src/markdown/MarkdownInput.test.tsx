import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
// @vitest-environment jsdom
/**
 * 输入：切换、快捷键、输入法、回写态的光标、同参预览、表单状态。
 * 设计站「Markdown」页「输入」行为表的每一行对应这里的一个 `it`。
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Markdown } from "./Markdown";
import { MarkdownInput } from "./MarkdownInput";
import { useMarkdownPreview } from "./use-markdown-preview";

afterEach(cleanup);

function Controlled({
  initial = "",
  onChange,
  ...rest
}: { initial?: string; onChange?: (v: string) => void } & Partial<
  Parameters<typeof MarkdownInput>[0]
>) {
  const [value, setValue] = useState(initial);
  return (
    <MarkdownInput
      label="正文"
      {...rest}
      value={value}
      onChange={(v) => {
        onChange?.(v);
        setValue(v);
      }}
    />
  );
}
const area = () => screen.getByRole("textbox", { name: "正文" }) as HTMLTextAreaElement;
const toggle = () => screen.getByRole("button", { name: /^(预览|继续写)$/ });
const region = () => screen.queryByRole("region", { name: "预览" });
const CMD_SHIFT_P = { key: "P", metaKey: true, shiftKey: true } as const;

describe("MarkdownInput：切换", () => {
  it("切换按钮在底栏：写态字是「预览」，预览态字是「继续写」，aria-pressed 跟着变", () => {
    render(<Controlled initial="甲" />);
    expect(toggle().textContent).toBe("预览");
    expect(toggle().getAttribute("aria-pressed")).toBe("false");
    expect(toggle().className).toContain("btn sm ghost");
    fireEvent.click(toggle());
    expect(toggle().textContent).toBe("继续写");
    expect(toggle().getAttribute("aria-pressed")).toBe("true");
  });

  it("切换往返原文不变，也不触发 onChange", () => {
    const onChange = vi.fn();
    const text = "# 标题\n\n- 甲\n- 乙\n\n`码`  两个空格";
    render(<Controlled initial={text} onChange={onChange} />);
    fireEvent.click(toggle());
    expect(region()).not.toBeNull();
    fireEvent.click(toggle());
    expect(region()).toBeNull();
    expect(area().value).toBe(text);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("预览区是 role=region、名字「预览」；点按钮切到预览时焦点留在按钮上，不抢到预览区", () => {
    render(<Controlled initial="甲" />);
    toggle().focus();
    fireEvent.click(toggle());
    expect(region()).not.toBeNull();
    expect(document.activeElement).toBe(toggle());
  });

  it("空：预览区写「还没有内容」（只有空白也算空）", () => {
    render(<Controlled initial={"  \n "} />);
    fireEvent.click(toggle());
    expect(region()?.textContent).toBe("还没有内容");
  });

  it("版面：文本框一直挂着（同一个元素、同样的行数），预览区叠在它的同一格里，切换不跳", () => {
    render(<Controlled initial="甲" minRows={6} />);
    const before = area();
    expect(before.rows).toBe(6);
    fireEvent.click(toggle());
    expect(area()).toBe(before);
    expect(before.parentElement).toBe(region()?.parentElement);
    const css = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "markdown.css"),
      "utf8",
    );
    // 预览态文本框只是看不见、仍占位；预览区绝对铺满同一格、自己滚
    expect(css).toMatch(
      /band-plugin-react-mdpreview-stack\[data-previewing="true"\]\s*>\s*:where\(textarea, input\)\s*\{\s*visibility:\s*hidden/,
    );
    expect(css).toMatch(
      /> :where\(\.band-plugin-react-mdpreview\)\s*\{\s*position:\s*absolute;\s*inset:\s*0/,
    );
    expect(css).toMatch(/\.band-plugin-react-mdpreview\s*\{[^}]*overflow:\s*auto/);
  });

  it("挂载不抢焦点（含 StrictMode 重复执行 effect）", () => {
    render(
      <StrictMode>
        <Controlled initial="甲" />
      </StrictMode>,
    );
    expect(document.activeElement).toBe(document.body);
  });

  it("inputRef 拿到内部文本框（对象与回调两种），预览切换仍照常工作", () => {
    const obj = { current: null as HTMLTextAreaElement | null };
    const { unmount } = render(<Controlled initial="甲" inputRef={obj} />);
    const area = screen.getByRole("textbox");
    expect(obj.current).toBe(area);
    fireEvent.click(screen.getByRole("button", { name: "预览" }));
    expect(screen.getByRole("button", { name: "继续写" })).toBeTruthy();
    unmount();
    expect(obj.current).toBeNull();
    const seen: Array<HTMLTextAreaElement | null> = [];
    render(
      <Controlled
        initial="乙"
        inputRef={(el) => {
          seen.push(el);
        }}
      />,
    );
    expect(seen[0]).toBe(screen.getByRole("textbox"));
  });

  it("inputRef 回调返回 cleanup：卸载时 cleanup 被调一次、回调不收到 null；返回 undefined 的写法照旧收到 null", () => {
    const cleanup = vi.fn();
    const seen: Array<HTMLTextAreaElement | null> = [];
    const withCleanup = (el: HTMLTextAreaElement | null) => {
      seen.push(el);
      return cleanup;
    };
    const a = render(<Controlled initial="甲" inputRef={withCleanup} />);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toBe(screen.getByRole("textbox"));
    a.unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(seen.every((x) => x !== null)).toBe(true);
    const plain: Array<HTMLTextAreaElement | null> = [];
    const b = render(
      <Controlled
        initial="乙"
        inputRef={(el) => {
          plain.push(el);
        }}
      />,
    );
    b.unmount();
    expect(plain.at(-1)).toBeNull();
  });

  it("autoFocus 挂载时聚焦文本框（含 StrictMode）；不传不聚焦", () => {
    render(
      <StrictMode>
        <Controlled initial="甲" autoFocus />
      </StrictMode>,
    );
    expect(document.activeElement).toBe(screen.getByRole("textbox"));
  });

  it("写态粘贴保留原文：文本框上没有拦截粘贴的处理，预览态文本框看不见（样式断言见「版面」）", () => {
    render(<Controlled initial="甲" />);
    // fireEvent 返回 false 表示被 preventDefault 拦了；不拦就是浏览器照常把原文粘进去
    expect(fireEvent.paste(area(), { clipboardData: { getData: () => "<b>x</b>" } })).toBe(true);
  });

  it("minRows 缺省 4", () => {
    render(<Controlled />);
    expect(area().rows).toBe(4);
  });
});

describe("MarkdownInput：快捷键与输入法", () => {
  it("⌘⇧P 与 Ctrl+Shift+P 来回切（焦点在文本框、在预览区都管用）", () => {
    render(<Controlled initial="甲" />);
    area().focus();
    fireEvent.keyDown(area(), CMD_SHIFT_P);
    expect(region()).not.toBeNull();
    // 文本框隐藏后焦点转到预览区，快捷键仍到得了外层
    expect(document.activeElement).toBe(region());
    fireEvent.keyDown(region() as HTMLElement, { key: "p", ctrlKey: true, shiftKey: true });
    expect(region()).toBeNull();
    expect(document.activeElement).toBe(area());
  });

  it("只按 ⌘P、⇧P 或 ⌘⇧ 别的键不切", () => {
    render(<Controlled initial="甲" />);
    fireEvent.keyDown(area(), { key: "p", metaKey: true });
    fireEvent.keyDown(area(), { key: "P", shiftKey: true });
    fireEvent.keyDown(area(), { key: "K", metaKey: true, shiftKey: true });
    expect(region()).toBeNull();
  });

  it("输入法组字中（isComposing）按 ⌘⇧P：不切，处理函数直接返回（不拦默认动作）；不带标记的对照必须切", () => {
    render(<Controlled initial="甲" />);
    const composing = fireEvent.keyDown(area(), { ...CMD_SHIFT_P, isComposing: true });
    expect(region()).toBeNull();
    expect(composing).toBe(true); // 没有 preventDefault
    // 对照：同一个事件去掉组字标记，必须切——否则上面的「不切」可能只是快捷键本身没接通
    const plain = fireEvent.keyDown(area(), CMD_SHIFT_P);
    expect(region()).not.toBeNull();
    expect(plain).toBe(false); // 已 preventDefault
  });

  it("输入法组字中（keyCode 229，组字第一键 / Safari 补发）按 ⌘⇧P：同样不切；对照必须切", () => {
    render(<Controlled initial="甲" />);
    const composing = fireEvent.keyDown(area(), { ...CMD_SHIFT_P, keyCode: 229 });
    expect(region()).toBeNull();
    expect(composing).toBe(true);
    fireEvent.keyDown(area(), { ...CMD_SHIFT_P, keyCode: 80 });
    expect(region()).not.toBeNull();
  });
});

describe("MarkdownInput：回到写态", () => {
  it("预览态按可打字的键回写态，光标（含选区）回到切走前的位置，焦点回到文本框", () => {
    render(<Controlled initial="甲乙丙丁戊" />);
    area().focus();
    area().setSelectionRange(1, 3);
    fireEvent.keyDown(area(), CMD_SHIFT_P);
    expect(region()).not.toBeNull();
    fireEvent.keyDown(region() as HTMLElement, { key: "a" });
    expect(region()).toBeNull();
    expect(document.activeElement).toBe(area());
    expect([area().selectionStart, area().selectionEnd]).toEqual([1, 3]);
  });

  it("预览态按不可打字的键、带 ⌘ / Ctrl 的键不回写态（⌘C 复制、方向键翻看）", () => {
    render(<Controlled initial="甲" />);
    fireEvent.click(toggle());
    for (const init of [
      { key: "ArrowDown" },
      { key: "Tab" },
      { key: "Shift", shiftKey: true },
      { key: "c", metaKey: true },
      { key: "c", ctrlKey: true },
    ])
      fireEvent.keyDown(region() as HTMLElement, init);
    expect(region()).not.toBeNull();
  });

  it("预览态组字中的键归输入法，不回写态", () => {
    render(<Controlled initial="甲" />);
    fireEvent.click(toggle());
    fireEvent.keyDown(region() as HTMLElement, { key: "a", isComposing: true });
    fireEvent.keyDown(region() as HTMLElement, { key: "Process", keyCode: 229 });
    expect(region()).not.toBeNull();
  });

  it("点预览区回写态；点链接、选了字时不回写态", () => {
    render(<Controlled initial="见 [链接](https://example.com)" />);
    fireEvent.click(toggle());
    fireEvent.click(screen.getByRole("link"));
    expect(region()).not.toBeNull();
    const getSelection = vi
      .spyOn(window, "getSelection")
      .mockReturnValue({ toString: () => "选中" } as unknown as Selection);
    fireEvent.click(region() as HTMLElement);
    expect(region()).not.toBeNull();
    getSelection.mockRestore();
    fireEvent.click(region() as HTMLElement);
    expect(region()).toBeNull();
  });

  it("点「继续写」回写态，光标回到切走前的位置", () => {
    render(<Controlled initial="甲乙丙" />);
    area().focus();
    area().setSelectionRange(2, 2);
    fireEvent.click(toggle());
    area().setSelectionRange(0, 0); // 隐藏中的文本框选区被别处动过，也要还原成切走前的
    fireEvent.click(toggle());
    expect(document.activeElement).toBe(area());
    expect(area().selectionStart).toBe(2);
  });
});

describe("预览与显示同参", () => {
  const TEXT =
    "# 标题\n\n甲\n乙\n\n- 项一\n- 项二\n\n[链](https://example.com) ![图](https://example.com/a.png)\n\n```\n码\n```";
  it.each([true, false])("breaks=%s：预览区与 Markdown 直接渲染的 HTML 逐字节相同", (breaks) => {
    const direct = render(<Markdown text={TEXT} breaks={breaks} density="document" />);
    const expected = direct.container.innerHTML;
    cleanup();
    render(<Controlled initial={TEXT} breaks={breaks} />);
    fireEvent.click(toggle());
    expect(region()?.innerHTML).toBe(expected);
  });

  it("useMarkdownPreview 的预览区同样与 Markdown 逐字节相同（density 缺省 comment，breaks 取 true）", () => {
    function Host() {
      const p = useMarkdownPreview({ value: TEXT, breaks: true });
      return (
        <div onKeyDown={p.onKeyDown}>
          <button {...p.toggleProps} />
          {p.preview}
        </div>
      );
    }
    const direct = render(<Markdown text={TEXT} breaks />);
    const expected = direct.container.innerHTML;
    cleanup();
    render(<Host />);
    fireEvent.click(toggle());
    expect(region()?.innerHTML).toBe(expected);
  });
});

describe("MarkdownInput：状态与外观", () => {
  it("maxLength 透传给文本框", () => {
    render(<Controlled maxLength={20} />);
    expect(area().maxLength).toBe(20);
  });

  it("disabled：文本框与切换按钮都禁用", () => {
    render(<Controlled initial="甲" disabled />);
    expect(area().disabled).toBe(true);
    expect((toggle() as HTMLButtonElement).disabled).toBe(true);
  });

  it("readOnly：文本框只读、不触发 onChange，仍能切到预览", () => {
    const onChange = vi.fn();
    render(<Controlled initial="甲" readOnly onChange={onChange} />);
    expect(area().readOnly).toBe(true);
    fireEvent.click(toggle());
    expect(region()?.textContent).toContain("甲");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("invalid：文本框 aria-invalid，容器带 data-invalid", () => {
    const { container } = render(<Controlled invalid />);
    expect(area().getAttribute("aria-invalid")).toBe("true");
    expect(
      container.querySelector(".band-plugin-react-mdinput")?.getAttribute("data-invalid"),
    ).toBe("true");
  });

  it("外观：boxed 缺省，容器挂 .field-host，里面的文本框是 .field.bare；fill 只换容器的 data-appearance", () => {
    const { container, rerender } = render(<Controlled />);
    const box = () => container.querySelector(".band-plugin-react-mdinput") as HTMLElement;
    expect(box().classList.contains("field-host")).toBe(true);
    expect(box().getAttribute("data-appearance")).toBe("boxed");
    expect(box().getAttribute("data-appearance-explicit")).toBeNull();
    expect(area().className).toBe("field bare");
    rerender(<Controlled appearance="fill" />);
    expect(box().getAttribute("data-appearance")).toBe("fill");
    expect(box().getAttribute("data-appearance-explicit")).toBe("true");
    expect(area().className).toBe("field bare");
    rerender(<Controlled appearance="boxed" />);
    expect(box().getAttribute("data-appearance")).toBe("boxed");
    expect(box().getAttribute("data-appearance-explicit")).toBe("true");
  });

  it("minRows 通过 --mdinput-min-rows 写入最小高度，避免 field-sizing: content 空态塌缩", () => {
    render(<Controlled minRows={10} />);
    expect(area().rows).toBe(10);
    expect(area().style.getPropertyValue("--mdinput-min-rows")).toBe("10");
    const css = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "markdown.css"),
      "utf8",
    );
    expect(css).toMatch(/min-height:\s*calc\(var\(--mdinput-min-rows,\s*4\)\s*\*\s*1\.55em\s*\+\s*16px\)/);
    expect(css).toMatch(/max-height:\s*60vh/);
    expect(css).toMatch(
      /:where\(\[role="dialog"\],[^)]*\.band-sf[^)]*\)\s*\.band-plugin-react-mdinput:not\(\[data-appearance-explicit="true"\]\)/,
    );
  });

  it("required、describedBy 与 onKeyDown 透传给内部文本框，且不干扰 ⌘⇧P 切预览", () => {
    const onKeyDown = vi.fn();
    render(<Controlled initial="甲" required describedBy="help-id" onKeyDown={onKeyDown} />);
    expect(area().required).toBe(true);
    expect(area().getAttribute("aria-describedby")).toBe("help-id");
    fireEvent.keyDown(area(), { key: "s", metaKey: true });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(area(), CMD_SHIFT_P);
    expect(region()).not.toBeNull();
  });

  it("label 成为文本框的无障碍名；id 透传；onChange 给的是新文本", () => {
    const onChange = vi.fn();
    render(<Controlled id="body" onChange={onChange} />);
    expect(area().id).toBe("body");
    fireEvent.change(area(), { target: { value: "新" } });
    expect(onChange).toHaveBeenCalledWith("新");
  });
});

describe("useMarkdownPreview：给自带输入框的宿主用", () => {
  it("setPreviewing(false)：发送后宿主回写态", () => {
    let api!: ReturnType<typeof useMarkdownPreview>;
    function Host() {
      const ref = useRef<HTMLTextAreaElement>(null);
      api = useMarkdownPreview({ value: "甲", inputRef: ref });
      return (
        <div onKeyDown={api.onKeyDown}>
          <textarea ref={ref} defaultValue="甲" aria-label="宿主文本框" />
          <button {...api.toggleProps} />
          {api.preview}
        </div>
      );
    }
    render(<Host />);
    fireEvent.click(toggle());
    expect(api.previewing).toBe(true);
    act(() => api.setPreviewing(false));
    expect(api.previewing).toBe(false);
    expect(region()).toBeNull();
  });

  it("不传 inputRef 也能切，只是不管焦点与光标", () => {
    function Host() {
      const p = useMarkdownPreview({ value: "甲" });
      return (
        <div onKeyDown={p.onKeyDown}>
          <button {...p.toggleProps} />
          {p.preview}
        </div>
      );
    }
    render(<Host />);
    fireEvent.keyDown(toggle(), CMD_SHIFT_P);
    expect(region()).not.toBeNull();
  });
});
