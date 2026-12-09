// @vitest-environment jsdom
/**
 * 输入类控件的行为规格里「焦点去向、关闭方式、禁用、读屏」几类（Band Design 站各组件页的「行为」节），
 * 键盘与计数那几类已在 controls.test.tsx。这里每个用例对应「行为」节里的一行。
 */
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
  Combobox,
  type ComboboxItem,
  type ComboboxProps,
  FilterMenu,
  type FilterSelection,
  TagInput,
} from "./controls";
import { driver } from "./overlays/test-driver";

afterEach(cleanup);

const ITEMS: ComboboxItem[] = [
  { value: "wang", label: "王敏" },
  { value: "li", label: "李然" },
  { value: "chen", label: "陈静" },
];

function Combo({
  initial = [],
  ...rest
}: { initial?: string[] } & Partial<Parameters<typeof Combobox>[0]>) {
  const [value, setValue] = useState<readonly string[]>(initial);
  return <Combobox label="成员" items={ITEMS} {...rest} value={value} onChange={setValue} />;
}
const combo = () => screen.getByRole("combobox") as HTMLInputElement;

describe("Combobox 行为", () => {
  /**
   * 高亮项：`aria-activedescendant` 指向的那个元素。不看它的 id 长什么样（那是实现细节），
   * 只认「存在、是 option、读屏念的就是它」。
   */
  const activeOption = () =>
    document.getElementById(combo().getAttribute("aria-activedescendant") ?? "");
  /** 高亮项的身份（只拿来比「变没变」，不看它的格式）。 */
  const activeIndex = () => combo().getAttribute("aria-activedescendant");
  const activeText = () => activeOption()?.textContent ?? "";
  /** ui-sdk 的高亮在下一拍落定：键盘之后等一拍再读。 */
  const settle = () => act(async () => await new Promise((r) => setTimeout(r, 0)));

  it("键盘：↑ ↓ 在候选里循环移动，列表没开时先打开", async () => {
    render(<Combo />);
    act(() => combo().focus());
    fireEvent.keyDown(combo(), { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    // 关着时按 ↓：先打开，高亮落在第一项
    fireEvent.keyDown(combo(), { key: "ArrowDown" });
    expect(screen.queryByRole("listbox")).toBeTruthy();
    await settle();
    expect(activeOption()?.getAttribute("role")).toBe("option");
    expect(activeText()).toBe("王敏");
    // 往下走，读屏指向的项跟着变；最后一项再按 ↓ 回到第一项
    for (const name of ["李然", "陈静", "王敏"]) {
      fireEvent.keyDown(combo(), { key: "ArrowDown" });
      await settle();
      expect(activeText()).toBe(name);
    }
    // 第一项按 ↑ 回到最后一项
    fireEvent.keyDown(combo(), { key: "ArrowUp" });
    await settle();
    expect(activeText()).toBe("陈静");
  });

  it("输入法组字中：Esc 与方向键归输入法，不改高亮、不关列表", () => {
    render(<Combo />);
    act(() => combo().focus());
    fireEvent.keyDown(combo(), { key: "ArrowDown" });
    expect(screen.queryByRole("listbox")).toBeTruthy();
    const before = activeIndex();
    // 每按一次就读一次：↓ 再 ↑ 一来一回会抵消，只在最后读一次测不出方向键漏了守卫
    fireEvent.keyDown(combo(), { key: "ArrowDown", keyCode: 229, isComposing: true });
    expect(activeIndex()).toBe(before);
    fireEvent.keyDown(combo(), { key: "ArrowUp", keyCode: 229, isComposing: true });
    expect(activeIndex()).toBe(before);
    fireEvent.keyDown(combo(), { key: "Escape", keyCode: 229, isComposing: true });
    expect(screen.queryByRole("listbox")).toBeTruthy();
  });

  it("焦点去向：选中后留在输入框（单选关列表、多选不关），连续选不用再点", () => {
    render(<Combo multiple />);
    act(() => combo().focus());
    fireEvent.keyDown(combo(), { key: "Enter" });
    expect(document.activeElement).toBe(combo());
    expect(screen.queryByRole("listbox")).toBeTruthy();
  });

  it("焦点去向：点已选标签的「移除」后焦点回输入框", () => {
    render(<Combo initial={["li"]} multiple />);
    fireEvent.click(screen.getByRole("button", { name: "移除 李然" }));
    expect(document.activeElement).toBe(combo());
  });

  it("关闭方式：失焦收起列表；打了一半的字留着，已选不变", () => {
    render(<Combo initial={["li"]} multiple />);
    act(() => combo().focus());
    fireEvent.change(combo(), { target: { value: "陈" } });
    expect(screen.queryByRole("listbox")).toBeTruthy();
    fireEvent.blur(combo());
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(combo().value).toBe("陈");
    expect(screen.getByRole("button", { name: "移除 李然" })).toBeTruthy();
  });

  it("关闭方式：Esc 只在列表开着时拦下这一下，关着时交给外面（外面的弹层才关得掉）", () => {
    render(<Combo />);
    const outer: string[] = [];
    document.addEventListener("keydown", (e) => outer.push(e.key));
    act(() => combo().focus());
    fireEvent.keyDown(combo(), { key: "Escape" });
    expect(outer).toEqual([]);
    fireEvent.keyDown(combo(), { key: "Escape" });
    expect(outer).toEqual(["Escape"]);
  });

  it("读屏：combobox 角色、aria-expanded 随开合、aria-controls 指向 listbox、aria-activedescendant 指向高亮项", async () => {
    render(<Combo />);
    expect(combo().getAttribute("aria-expanded")).toBe("false");
    expect(combo().getAttribute("aria-autocomplete")).toBe("list");
    expect(combo().hasAttribute("aria-controls")).toBe(false);
    act(() => combo().focus());
    await settle();
    expect(combo().getAttribute("aria-expanded")).toBe("true");
    const list = screen.getByRole("listbox");
    expect(combo().getAttribute("aria-controls")).toBe(list.id);
    // 指向的元素存在、是 option、就是高亮的第一项
    const active = activeOption();
    expect(active?.getAttribute("role")).toBe("option");
    expect(activeText()).toBe("王敏");
    expect(list.contains(active)).toBe(true);
    // 组标题不是选项
    expect(within(list).getAllByRole("option")).toHaveLength(3);
  });

  it("读屏：已选标签列表有名字，移除按钮写明移除谁", () => {
    render(<Combo initial={["li"]} multiple />);
    expect(screen.getByRole("list", { name: "已选成员" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "移除 李然" })).toBeTruthy();
  });

  it("禁用：输入框与已选标签的移除按钮都不可用，列表不会打开", () => {
    render(<Combo initial={["li"]} disabled />);
    expect(combo().disabled).toBe(true);
    expect((screen.getByRole("button", { name: "移除 李然" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    // 真聚焦：禁用的输入框拿不到焦点，列表打不开（fireEvent.focus 会硬派事件，不代表浏览器行为）
    act(() => combo().focus());
    expect(document.activeElement).not.toBe(combo());
    expect(screen.queryByRole("option")).toBeNull();
  });

  it("异步：loading 时列表里画「加载中…」，已有候选照常，空结果那句不说", () => {
    render(<Combo items={[]} loading />);
    act(() => combo().focus());
    fireEvent.change(combo(), { target: { value: "没有的" } });
    const list = screen.getByRole("listbox");
    expect(within(list).getByText("加载中…")).toBeTruthy();
    expect(within(list).queryByText(/没有匹配的/)).toBeNull();
    expect(list.getAttribute("aria-busy")).toBe("true");
    // 有候选时候选照常列着，加载行排在后面
    cleanup();
    render(<Combo loading />);
    act(() => combo().focus());
    expect(within(screen.getByRole("listbox")).getAllByRole("option").length).toBe(ITEMS.length);
    expect(within(screen.getByRole("listbox")).getByText("加载中…")).toBeTruthy();
  });

  it("异步：error 时列表里画那句话（红字），空结果那句不说；清掉后恢复", () => {
    const { rerender } = render(
      <Combobox label="成员" items={[]} value={[]} onChange={() => {}} error="读取失败，请重试" />,
    );
    act(() => combo().focus());
    fireEvent.change(combo(), { target: { value: "没有的" } });
    const row = within(screen.getByRole("listbox")).getByText("读取失败，请重试");
    expect(row.hasAttribute("data-err")).toBe(true);
    expect(screen.queryByText(/没有匹配的/)).toBeNull();
    rerender(<Combobox label="成员" items={[]} value={[]} onChange={() => {}} />);
    expect(screen.queryByText("读取失败，请重试")).toBeNull();
    expect(screen.getByText("没有匹配的成员")).toBeTruthy();
  });

  it("异步：失败压过加载（两个都给时只画失败）", () => {
    render(<Combo loading error="读取失败" />);
    act(() => combo().focus());
    const list = screen.getByRole("listbox");
    expect(within(list).getByText("读取失败")).toBeTruthy();
    expect(within(list).queryByText("加载中…")).toBeNull();
    expect(list.getAttribute("aria-busy")).toBeNull();
  });

  it("读屏：加载 / 失败的字另有一块一直挂着的 live 区域（焦点在输入框，读不到列表里那一行）", () => {
    const { container, rerender } = render(
      <Combobox label="成员" items={ITEMS} value={[]} onChange={() => {}} />,
    );
    const live = container.querySelector('[aria-live="polite"]') as HTMLElement;
    expect(live).toBeTruthy();
    expect(live.textContent).toBe("");
    act(() => combo().focus());
    rerender(<Combobox label="成员" items={ITEMS} value={[]} onChange={() => {}} loading />);
    expect(container.querySelector('[aria-live="polite"]')).toBe(live);
    expect(live.textContent).toBe("加载中…");
    rerender(<Combobox label="成员" items={ITEMS} value={[]} onChange={() => {}} error="失败了" />);
    expect(live.textContent).toBe("失败了");
  });

  it("单选：选中新的换掉旧的，回车选完关列表", () => {
    render(<Combo initial={["wang"]} />);
    act(() => combo().focus());
    fireEvent.keyDown(combo(), { key: "ArrowDown" });
    fireEvent.keyDown(combo(), { key: "Enter" });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getAllByRole("button", { name: /^移除/ })).toHaveLength(1);
  });
});

function Tags(props: Partial<Parameters<typeof TagInput>[0]>) {
  const [value, setValue] = useState<readonly string[]>(props.value ?? []);
  return <TagInput label="标签" hint="说明一句" {...props} value={value} onChange={setValue} />;
}

describe("TagInput 行为", () => {
  it("焦点去向：加入标签后焦点还在输入框，可以接着敲", () => {
    render(<Tags />);
    const box = screen.getByLabelText("标签") as HTMLInputElement;
    act(() => box.focus());
    fireEvent.change(box, { target: { value: "甲" } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(document.activeElement).toBe(box);
    expect(box.value).toBe("");
  });

  it("输入法：组字中的回车归输入法，不加标签", () => {
    render(<Tags />);
    const box = screen.getByLabelText("标签") as HTMLInputElement;
    fireEvent.change(box, { target: { value: "jia" } });
    fireEvent.keyDown(box, { key: "Enter", keyCode: 229, isComposing: true });
    expect(screen.queryByText("jia", { selector: "span" })).toBeNull();
    expect(box.value).toBe("jia");
  });

  it("读屏：说明与重复提示是同一个元素，经 aria-describedby 连在输入框上", () => {
    render(<Tags value={["甲"]} />);
    const box = screen.getByLabelText("标签") as HTMLInputElement;
    const hint = document.getElementById(box.getAttribute("aria-describedby") ?? "");
    expect(hint?.textContent).toBe("说明一句");
    fireEvent.change(box, { target: { value: "甲" } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(hint?.textContent).toBe("「甲」重复了，已跳过");
  });

  it("焦点去向：点标签的「移除」后落到后一颗的「移除」，最后一颗落前一颗，一颗不剩回输入框", () => {
    render(<Tags value={["甲", "乙", "丙"]} />);
    const box = screen.getByLabelText("标签");
    fireEvent.click(screen.getByRole("button", { name: "移除 乙" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "移除 丙" }));
    fireEvent.click(screen.getByRole("button", { name: "移除 丙" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "移除 甲" }));
    fireEvent.click(screen.getByRole("button", { name: "移除 甲" }));
    expect(screen.queryByRole("button", { name: /移除/ })).toBeNull();
    expect(document.activeElement).toBe(box);
  });

  it("空状态：没有标签时输入框显示占位，有标签后占位消失", () => {
    const { unmount } = render(<Tags />);
    expect((screen.getByLabelText("标签") as HTMLInputElement).placeholder).toBe(
      "粘贴或输入，回车确认",
    );
    unmount();
    render(<Tags value={["甲"]} />);
    expect((screen.getByLabelText("标签") as HTMLInputElement).placeholder).toBe("");
  });

  it("读屏：说明行是 aria-live=polite 区域，一直挂着，重复时在它里面换字", () => {
    render(<Tags value={["甲"]} />);
    const box = screen.getByLabelText("标签") as HTMLInputElement;
    const hint = document.getElementById(box.getAttribute("aria-describedby") ?? "") as HTMLElement;
    expect(hint.getAttribute("aria-live")).toBe("polite");
    fireEvent.change(box, { target: { value: "甲" } });
    fireEvent.keyDown(box, { key: "Enter" });
    // 同一个元素里换字（不是另外新插一个节点），读屏才会播报
    expect(document.getElementById(hint.id)).toBe(hint);
    expect(hint.textContent).toBe("「甲」重复了，已跳过");
  });

  it("禁用：输入框与标签的移除按钮都不可用", () => {
    render(<Tags value={["甲"]} disabled />);
    expect((screen.getByLabelText("标签") as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "移除 甲" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});

function Filter() {
  const [value, setValue] = useState<FilterSelection>({});
  return (
    <FilterMenu
      groups={[
        { key: "type", label: "类型", options: [{ value: "web", label: "网页" }] },
        { key: "empty", label: "空组", options: [] },
      ]}
      rows={[{ type: "web" }]}
      value={value}
      onChange={setValue}
    />
  );
}

describe("FilterMenu 行为", () => {
  it("读屏：组标题的 aria-controls 指向选项区，折叠时选项区 hidden，展开恢复", () => {
    render(<Filter />);
    const head = screen.getByRole("button", { name: /类型/ });
    const panel = document.getElementById(head.getAttribute("aria-controls") ?? "");
    expect(panel?.hidden).toBe(false);
    fireEvent.click(head);
    expect(panel?.hidden).toBe(true);
    fireEvent.click(head);
    expect(panel?.hidden).toBe(false);
  });

  it("读屏：选项是原生勾选框，名字里带计数的那一格不进名字之外的角色", () => {
    render(<Filter />);
    const box = screen.getByRole("checkbox", { name: /网页/ }) as HTMLInputElement;
    expect(box.type).toBe("checkbox");
    fireEvent.click(box);
    expect(box.checked).toBe(true);
    // 组标题上的数字是这一组已选了几个
    expect(screen.getByRole("button", { name: /类型/ }).textContent).toContain("1");
  });

  it("焦点去向：勾选留在勾选框，折叠、展开留在组标题", () => {
    render(<Filter />);
    const box = screen.getByRole("checkbox", { name: /网页/ });
    act(() => box.focus());
    fireEvent.click(box);
    expect(document.activeElement).toBe(box);
    const head = screen.getByRole("button", { name: /类型/ });
    act(() => head.focus());
    fireEvent.click(head);
    expect(document.activeElement).toBe(head);
    fireEvent.click(head);
    expect(document.activeElement).toBe(head);
  });

  it("焦点去向：点已选标签的「移除」后回到第一个组标题", () => {
    render(<Filter />);
    fireEvent.click(screen.getByRole("checkbox", { name: /网页/ }));
    const chip = screen.getByRole("button", { name: "移除 网页 筛选" });
    act(() => chip.focus());
    fireEvent.click(chip);
    expect(screen.queryByRole("button", { name: "移除 网页 筛选" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /类型/ }));
  });

  it("焦点去向：点「清空」后回到第一个组标题", () => {
    render(<Filter />);
    fireEvent.click(screen.getByRole("checkbox", { name: /网页/ }));
    const clear = screen.getByRole("button", { name: "清空" });
    act(() => clear.focus());
    fireEvent.click(clear);
    expect(screen.queryByRole("button", { name: "清空" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /类型/ }));
  });

  it("焦点去向：没有任何分组而值里还留着已选项时，移除与清空后焦点留在面板上，不掉回页面", () => {
    function Bare() {
      const [value, setValue] = useState<FilterSelection>({ type: ["web", "doc"] });
      return <FilterMenu groups={[]} rows={[]} value={value} onChange={setValue} />;
    }
    render(<Bare />);
    const panel = document.querySelector(".band-plugin-react-filter");
    const chip = screen.getByRole("button", { name: "移除 web 筛选" });
    act(() => chip.focus());
    fireEvent.click(chip);
    expect(document.activeElement).toBe(panel);
    const clear = screen.getByRole("button", { name: "清空" });
    act(() => clear.focus());
    fireEvent.click(clear);
    expect(screen.queryByRole("button", { name: "清空" })).toBeNull();
    expect(document.activeElement).toBe(panel);
  });

  it("空状态：一组没有选项时写一句说明，不是空白", () => {
    render(<Filter />);
    expect(screen.getByText("没有可筛的")).toBeTruthy();
  });
});

/**
 * 自由输入（`allowCustom`）：文字即值，候选只是建议。每条对应设计页 Combobox「自由输入」行为行里的一句。
 */
describe("Combobox 自由输入", () => {
  const MODELS: ComboboxItem[] = [
    { value: "gpt-4o", label: "gpt-4o" },
    { value: "gpt-4o-mini", label: "gpt-4o-mini" },
    { value: "claude-sonnet", label: "claude-sonnet" },
  ];
  /** 把当前值露出来，断言「调用方拿到的就是文字」。 */
  function Free({
    initial = [],
    items = MODELS,
    ...rest
  }: { initial?: string[]; items?: ComboboxItem[] } & Partial<ComboboxProps>) {
    const [value, setValue] = useState<readonly string[]>(initial);
    return (
      <>
        <Combobox
          label="模型"
          allowCustom
          {...rest}
          items={items}
          value={value}
          onChange={setValue}
        />
        <output data-testid="val">{JSON.stringify(value)}</output>
      </>
    );
  }
  const val = () => screen.getByTestId("val").textContent;
  const settle = () => act(async () => await new Promise((r) => setTimeout(r, 0)));
  const type = (text: string) => fireEvent.change(combo(), { target: { value: text } });

  it("文字即值：每打一个字就交回，不用回车；不画 chip", () => {
    render(<Free />);
    act(() => combo().focus());
    type("my-own");
    expect(val()).toBe('["my-own"]');
    expect(combo().value).toBe("my-own");
    expect(screen.queryByRole("list", { name: "已选模型" })).toBeNull();
    type("");
    expect(val()).toBe("[]");
  });

  it("回车：没挪到任何候选时保留原文，原文是候选前缀也不被首个候选顶替", async () => {
    render(<Free />);
    act(() => combo().focus());
    type("gpt-4");
    await settle();
    fireEvent.keyDown(combo(), { key: "Enter" });
    await settle();
    expect(val()).toBe('["gpt-4"]');
    expect(combo().value).toBe("gpt-4");
  });

  it("方向键挪到候选后回车：用那个候选，列表收起", async () => {
    render(<Free />);
    act(() => combo().focus());
    type("gpt");
    await settle();
    fireEvent.keyDown(combo(), { key: "ArrowDown" });
    fireEvent.keyDown(combo(), { key: "ArrowDown" });
    await settle();
    fireEvent.keyDown(combo(), { key: "Enter" });
    await settle();
    expect(val()).toBe('["gpt-4o-mini"]');
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("输入法组字中：回车归输入法，不把已挪到的高亮项写进框里", async () => {
    render(<Free />);
    act(() => combo().focus());
    type("gpt");
    await settle();
    fireEvent.keyDown(combo(), { key: "ArrowDown" });
    await settle();
    expect(combo().getAttribute("aria-activedescendant")).toBeTruthy();
    fireEvent.keyDown(combo(), { key: "Enter", keyCode: 229, isComposing: true });
    await settle();
    expect(val()).toBe('["gpt"]');
    expect(combo().value).toBe("gpt");
  });

  it("候选刷新时焦点在框里：正在打的过滤与展开状态不被重置", async () => {
    const { rerender } = render(<Free autoOpen />);
    act(() => combo().focus());
    type("gpt");
    await settle();
    expect(screen.getAllByRole("option")).toHaveLength(2);
    rerender(<Free autoOpen items={[...MODELS, { value: "zzz", label: "zzz" }]} />);
    await settle();
    expect(screen.getAllByRole("option")).toHaveLength(2);
  });

  it("弹层带自己的类（挂在包裹之外，等宽字体靠它命中）", async () => {
    render(<Free />);
    act(() => combo().focus());
    await settle();
    expect(screen.getByRole("listbox").closest(".band-plugin-react-combo-pop-free")).not.toBeNull();
  });

  describe("手填了一个不在列表里的名字之后，失焦再聚焦能看全部候选（对照换底前）", () => {
    const miss = async () => {
      render(<Free />);
      act(() => combo().focus());
      await settle();
      type("my-own-model");
      await settle();
      expect(screen.queryByRole("listbox")).toBeNull();
    };
    it("失焦再聚焦", async () => {
      await miss();
      act(() => combo().blur());
      act(() => combo().focus());
      await settle();
      expect(combo().getAttribute("aria-expanded")).toBe("true");
      expect(screen.getAllByRole("option")).toHaveLength(3);
    });
    it("已选了一个值再聚焦：列全部候选", async () => {
      render(<Free initial={["claude-sonnet"]} />);
      act(() => combo().focus());
      await settle();
      expect(screen.getAllByRole("option")).toHaveLength(3);
    });
  });

  describe("正在过滤、还有候选时：点输入框、按↓ 不把候选换回全量", () => {
    const filtering = async () => {
      render(<Free />);
      act(() => combo().focus());
      await settle();
      type("sonnet");
      await settle();
      expect(screen.getAllByRole("option")).toHaveLength(1);
    };
    it("按↓后回车选中的就是过滤出来的那一项", async () => {
      await filtering();
      fireEvent.keyDown(combo(), { key: "ArrowDown" });
      await settle();
      expect(screen.getAllByRole("option")).toHaveLength(1);
      fireEvent.keyDown(combo(), { key: "ArrowDown" });
      fireEvent.keyDown(combo(), { key: "Enter" });
      await settle();
      expect(val()).toBe('["claude-sonnet"]');
    });
    it("点输入框：候选仍是过滤结果", async () => {
      await filtering();
      fireEvent.click(combo());
      await settle();
      expect(screen.getAllByRole("option")).toHaveLength(1);
    });
  });

  it("回车：列表开着时不触发外面表单的提交（高亮项与无高亮都一样），列表关着照常交出去", async () => {
    const enter = () => {
      const e = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
      act(() => {
        combo().dispatchEvent(e);
      });
      return e.defaultPrevented;
    };
    render(
      <form onSubmit={(e) => e.preventDefault()}>
        <Free />
      </form>,
    );
    act(() => combo().focus());
    await settle();
    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(enter()).toBe(true);
    await settle();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(enter()).toBe(false);
  });

  it("回车：列表开着且挪到某个候选时，选中它，同样不触发外面表单的提交", async () => {
    let submitted = 0;
    render(
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitted += 1;
        }}
      >
        <Free />
      </form>,
    );
    act(() => combo().focus());
    await settle();
    fireEvent.keyDown(combo(), { key: "ArrowDown" });
    await settle();
    const e = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    act(() => {
      combo().dispatchEvent(e);
    });
    await settle();
    expect(e.defaultPrevented).toBe(true);
    expect(val()).toBe('["gpt-4o"]');
    expect(submitted).toBe(0);
  });

  it("没传 placeholder 时输入框没有占位（不拿 label 兜底）；传了就用传的", () => {
    const { unmount } = render(<Free />);
    expect(combo().hasAttribute("placeholder")).toBe(false);
    unmount();
    render(<Free placeholder="例如 gpt-4o" />);
    expect(combo().getAttribute("placeholder")).toBe("例如 gpt-4o");
  });

  it("列表收起后按↓：第一下只展开，第二下高亮第一项（ui-sdk 的标准行为）", async () => {
    render(<Free />);
    act(() => combo().focus());
    await settle();
    fireEvent.click(screen.getByRole("option", { name: /gpt-4o-mini/ }));
    await settle();
    expect(screen.queryByRole("listbox")).toBeNull();
    fireEvent.keyDown(combo(), { key: "ArrowDown" });
    await settle();
    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(combo().getAttribute("aria-activedescendant")).toBeFalsy();
    fireEvent.keyDown(combo(), { key: "ArrowDown" });
    await settle();
    const active = document.getElementById(combo().getAttribute("aria-activedescendant") ?? "");
    expect(active?.textContent).toContain("gpt-4o");
  });

  it("列表的名字是固定的 label，不随框里的字变", async () => {
    render(<Free />);
    act(() => combo().focus());
    type("gpt");
    await settle();
    const list = screen.getByRole("listbox", { name: "模型" });
    expect(list.getAttribute("aria-label")).toBe("模型");
    // 空串有意盖掉内核给的 aria-labelledby：labelledby 优先于 aria-label，不盖会念框里的字
    expect(list.getAttribute("aria-labelledby")).toBe("");
  });

  it("点候选：把它的值写进框里", async () => {
    render(<Free />);
    act(() => combo().focus());
    await settle();
    fireEvent.click(screen.getByRole("option", { name: /claude-sonnet/ }));
    await settle();
    expect(val()).toBe('["claude-sonnet"]');
    expect(combo().value).toBe("claude-sonnet");
  });

  it("过滤：打过字按包含过滤；一个都不匹配就收起，不写「没有匹配的」，原文照存", async () => {
    render(<Free />);
    act(() => combo().focus());
    type("sonnet");
    await settle();
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["claude-sonnet"]);
    type("zzz");
    await settle();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.queryByText(/没有匹配/)).toBeNull();
    expect(val()).toBe('["zzz"]');
  });

  it("框里已是某个候选的原文：展开仍列全部，方便换一个", async () => {
    render(<Free initial={["gpt-4o"]} />);
    act(() => combo().focus());
    await settle();
    expect(screen.getAllByRole("option")).toHaveLength(3);
  });

  it("没有候选：就是普通输入框，不展开", async () => {
    render(<Free items={[]} />);
    act(() => combo().focus());
    type("anything");
    await settle();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(val()).toBe('["anything"]');
  });

  it("autoOpen：候选一到就展开，焦点去了别处就收起", async () => {
    function Late() {
      const [items, setItems] = useState<ComboboxItem[]>([]);
      return (
        <>
          <button type="button" onClick={() => setItems(MODELS)}>
            load
          </button>
          <input aria-label="别处" />
          <Free autoOpen items={items} />
        </>
      );
    }
    render(<Late />);
    expect(screen.queryByRole("listbox")).toBeNull();
    fireEvent.click(screen.getByText("load"));
    await settle();
    expect(screen.queryByRole("listbox")).toBeTruthy();
    expect(combo().getAttribute("aria-expanded")).toBe("true");
    act(() => (screen.getByLabelText("别处") as HTMLInputElement).focus());
    await settle();
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("inputProps 只认四个键：className、style、data-*、value、onChange 即使被传进来也不落到输入框", () => {
    let extraChange = 0;
    const sneaky = {
      id: "m2",
      className: "evil",
      style: { color: "red" },
      "data-x": "1",
      value: "hijack",
      onChange: () => {
        extraChange += 1;
      },
    } as unknown as NonNullable<ComboboxProps["inputProps"]>;
    render(<Free inputProps={sneaky} />);
    expect(combo().id).toBe("m2");
    expect(combo().className).toContain("field");
    expect(combo().className).not.toContain("evil");
    expect(combo().getAttribute("style")).toBeNull();
    expect(combo().hasAttribute("data-x")).toBe(false);
    act(() => combo().focus());
    type("abc");
    expect(combo().value).toBe("abc");
    expect(extraChange).toBe(0);
  });

  it("inputProps：id、maxLength、aria-invalid、aria-describedby 落在输入框上", () => {
    render(
      <Free
        inputProps={{
          id: "m1",
          maxLength: 8,
          "aria-invalid": true,
          "aria-describedby": "why",
        }}
      />,
    );
    expect(combo().id).toBe("m1");
    expect(combo().maxLength).toBe(8);
    expect(combo().getAttribute("aria-invalid")).toBe("true");
    expect(combo().getAttribute("aria-describedby")).toBe("why");
  });

  it("多选时 allowCustom 不生效：仍是选候选、画 chip", () => {
    render(<Free multiple initial={["gpt-4o"]} />);
    expect(screen.getByRole("list", { name: "已选模型" })).toBeTruthy();
  });
});
