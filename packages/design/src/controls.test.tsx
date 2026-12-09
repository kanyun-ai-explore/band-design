// @vitest-environment jsdom
/**
 * 输入类控件：Combobox、Tag Input、Filter Menu。覆盖键盘与状态机行为，以及两个纯函数（拆分标签、faceted 计数）。
 */
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Combobox,
  type ComboboxItem,
  type FilterGroup,
  FilterMenu,
  type FilterRow,
  type FilterSelection,
  TagInput,
  facetedCount,
  filterRows,
  splitTags,
} from "./controls";
import { driver } from "./overlays/test-driver";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const MEMBERS: ComboboxItem[] = [
  { value: "wang", label: "王敏", meta: "教研", group: "成员" },
  { value: "li", label: "李然", meta: "研发", group: "成员" },
  { value: "chen", label: "陈静", meta: "设计", group: "成员" },
  { value: "cut", label: "分镜表", meta: "video", group: "产物" },
];

/** 受控组件自己不会动，用例包一层：每次 onChange 都把新值写回 props，断言看的是回调收到的值。 */
function Combo({
  initial = [],
  onSpy,
  ...rest
}: {
  initial?: string[];
  onSpy?: (next: readonly string[]) => void;
} & Partial<Parameters<typeof Combobox>[0]>) {
  const [value, setValue] = useState<readonly string[]>(initial);
  return (
    <Combobox
      label="成员"
      items={MEMBERS}
      {...rest}
      value={value}
      onChange={(next) => {
        setValue(next);
        onSpy?.(next);
      }}
    />
  );
}

const input = () => screen.getByRole("combobox") as HTMLInputElement;

describe("Combobox", () => {
  it("聚焦即展开，列出分组；输入过滤只剩命中的项", () => {
    render(<Combo />);
    fireEvent.focus(input());
    const list = screen.getByRole("listbox");
    expect(within(list).getByText("成员")).toBeTruthy();
    expect(within(list).getByText("产物")).toBeTruthy();
    expect(within(list).getAllByRole("option")).toHaveLength(4);

    fireEvent.change(input(), { target: { value: "陈" } });
    const opts = within(screen.getByRole("listbox")).getAllByRole("option");
    expect(opts).toHaveLength(1);
    expect(opts[0]?.textContent).toContain("陈静");
  });

  it("聚焦时第一项已高亮，回车选它；↑↓ 移动、多选不关列表、退格在空输入时删掉最后一个", async () => {
    // 按键用可信输入、一个个按（键与键之间等一次渲染）：ui-sdk 的高亮在下一拍落定，同步连发时 ↓ 是从「还没高亮」走起
    const d = driver();
    const onSpy = vi.fn();
    render(<Combo multiple onSpy={onSpy} />);
    act(() => input().focus());
    await d.keys("Enter");
    expect(onSpy).toHaveBeenLastCalledWith(["wang"]);
    // 多选：列表还开着，选过的不再出现在候选里
    expect(screen.queryByRole("listbox")).toBeTruthy();
    expect(within(screen.getByRole("listbox")).getAllByRole("option")).toHaveLength(3);

    // 下移一行再选，收的是第二项（第一项已被选走，剩下李然排第一，往下是陈静）
    await d.keys("ArrowDown");
    await d.keys("Enter");
    expect(onSpy).toHaveBeenLastCalledWith(["wang", "chen"]);

    await d.keys("Backspace");
    expect(onSpy).toHaveBeenLastCalledWith(["wang"]);
    d.dispose();
  });

  it("聚焦后立即 ↓ 再回车、中间不等：选中的必须是读屏指着的那一项，不能落空也不能是旧的那一项", () => {
    const onSpy = vi.fn();
    render(<Combo multiple onSpy={onSpy} />);
    act(() => input().focus());
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    const id = input().getAttribute("aria-activedescendant") ?? "";
    const target = document.getElementById(id)?.textContent ?? "";
    expect(target).not.toBe("");
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onSpy).toHaveBeenCalledTimes(1);
    const picked = onSpy.mock.calls[0]?.[0] as string[];
    expect(picked).toHaveLength(1);
    const label = MEMBERS.find((m) => m.value === picked[0])?.label;
    expect(label).toBeTruthy();
    expect(target).toContain(label ?? "\u0000");
  });

  it("空格在多选、查询为空时切换选中；查询里有字就让空格照常输入", () => {
    const onSpy = vi.fn();
    render(<Combo multiple onSpy={onSpy} />);
    fireEvent.focus(input());
    fireEvent.keyDown(input(), { key: " " });
    expect(onSpy).toHaveBeenLastCalledWith(["wang"]);

    const spy = vi.fn();
    render(<Combobox label="成员" items={MEMBERS} value={[]} multiple onChange={spy} />);
    const box = screen.getAllByRole("combobox")[1] as HTMLInputElement;
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: "Wang Min" } });
    const event = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
    box.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(spy).not.toHaveBeenCalled();
  });

  it("单选只留一颗 chip：选中新的就换掉旧的（不是追加）", () => {
    const onSpy = vi.fn();
    render(<Combo initial={["wang"]} onSpy={onSpy} />);
    fireEvent.focus(input());
    // 候选里没有已选的王敏，第一项是李然
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onSpy).toHaveBeenLastCalledWith(["li"]);
    expect(screen.getByRole("button", { name: "移除 李然" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "移除 王敏" })).toBeNull();
  });

  it("同组不相邻也归到一段：段按组第一次出现的顺序排，不出现两个同名段", () => {
    const items: ComboboxItem[] = [
      { value: "a", label: "甲", group: "成员" },
      { value: "b", label: "乙", group: "产物" },
      { value: "c", label: "丙", group: "成员" },
    ];
    render(<Combobox label="混排" items={items} value={[]} onChange={() => {}} />);
    fireEvent.focus(screen.getByRole("combobox", { name: "混排" }));
    const list = screen.getByRole("listbox");
    // 段标题各一个；成员这一段里甲乙丙三行中「甲」「丙」都在
    expect(within(list).getAllByText("成员")).toHaveLength(1);
    expect(within(list).getAllByText("产物")).toHaveLength(1);
    const labels = within(list)
      .getAllByRole("option")
      .map((o) => o.textContent);
    expect(labels).toEqual(["甲", "丙", "乙"]);
  });

  it("onCreate 建出来的值（items 里还没有）照样画成 chip，用值本身当名字", async () => {
    function Created() {
      const [value, setValue] = useState<readonly string[]>([]);
      return (
        <Combobox
          label="成员"
          items={MEMBERS}
          value={value}
          multiple
          onChange={setValue}
          onCreate={(name) => setValue([...value, name])}
        />
      );
    }
    render(<Created />);
    fireEvent.focus(input());
    fireEvent.change(input(), { target: { value: "周航" } });
    const opt = within(screen.getByRole("listbox")).getAllByRole("option")[0] as HTMLElement;
    // 真实点击（按下、抬起、点击整套）：按下时输入框不能先失焦把列表收掉、这次选择也不能丢
    const d = driver();
    act(() => input().focus());
    await d.click(opt);
    d.dispose();
    // 值进了 value、chip 也画出来了（不是静默丢掉）
    expect(screen.getByRole("button", { name: "移除 周航" })).toBeTruthy();
    expect(document.activeElement).toBe(input());
  });

  it("Esc 关闭下拉，不清已选", () => {
    const onSpy = vi.fn();
    render(<Combo initial={["li"]} onSpy={onSpy} />);
    fireEvent.focus(input());
    expect(screen.queryByRole("listbox")).toBeTruthy();
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(onSpy).not.toHaveBeenCalled();
  });

  it("选完（单选会关列表）或 Esc 关掉后，再点输入框能重新展开", () => {
    render(<Combo />);
    // 真聚焦：`fireEvent.focus` 只派一个 focus 事件、不移动焦点，而这条验的是「焦点本来就在输入框上」
    act(() => input().focus());
    expect(screen.queryByRole("listbox")).toBeTruthy();
    // 单选：回车选完就关
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(screen.queryByRole("listbox")).toBeNull();
    // 焦点一直在这个输入框上（选项 mousedown 保住了焦点），再点一下要能重新打开
    fireEvent.click(input());
    expect(screen.queryByRole("listbox")).toBeTruthy();

    // Esc 关掉之后同理
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    fireEvent.click(input());
    expect(screen.queryByRole("listbox")).toBeTruthy();
  });

  it("组字中的回车归输入法：不选中", () => {
    const onSpy = vi.fn();
    render(<Combo onSpy={onSpy} />);
    fireEvent.focus(input());
    fireEvent.keyDown(input(), { key: "Enter", keyCode: 229, isComposing: true });
    expect(onSpy).not.toHaveBeenCalled();
  });

  it("组字中按回车：不选中，列表也不关（输入法的回车是确认拼音）", () => {
    const onSpy = vi.fn();
    render(<Combo onSpy={onSpy} />);
    fireEvent.focus(input());
    fireEvent.change(input(), { target: { value: "王" } });
    expect(screen.queryByRole("listbox")).toBeTruthy();
    fireEvent.keyDown(input(), { key: "Enter", keyCode: 229, isComposing: true });
    expect(onSpy).not.toHaveBeenCalled();
    expect(screen.queryByRole("listbox")).toBeTruthy();
    // 组字结束后的回车照常选中
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onSpy).toHaveBeenCalledTimes(1);
  });

  it("空结果一行说明；查询非空且没有同名项时最后一行是「新建」，两行同时出现（样张 §2）", async () => {
    const onCreate = vi.fn();
    render(<Combo onCreate={onCreate} />);
    fireEvent.focus(input());
    fireEvent.change(input(), { target: { value: "周航" } });
    const list = screen.getByRole("listbox");
    // 没有匹配的候选：先说一句，再说能新建
    expect(within(list).getByText("没有匹配的成员")).toBeTruthy();
    const opts = within(list).getAllByRole("option");
    expect(opts).toHaveLength(1);
    expect(opts[0]?.textContent).toContain("新建「周航」");
    // 真实点击：按下时输入框保住焦点，这次点击才能落在「新建」上
    const d = driver();
    act(() => input().focus());
    await d.click(opts[0] as HTMLElement);
    d.dispose();
    expect(onCreate).toHaveBeenCalledWith("周航");

    render(<Combobox label="成员" items={MEMBERS} value={[]} onChange={() => {}} />);
    const plain = screen.getAllByRole("combobox")[1] as HTMLInputElement;
    fireEvent.focus(plain);
    fireEvent.change(plain, { target: { value: "没有这个人" } });
    expect(screen.getByText("没有匹配的成员")).toBeTruthy();
  });

  it("候选全选走时不写「没有匹配的」——没搜过，那是误导；真搜了没命中才写", () => {
    // 多选，四个候选全部已选
    render(<Combo multiple initial={["wang", "li", "chen", "cut"]} />);
    fireEvent.focus(input());
    const list = screen.getByRole("listbox");
    expect(within(list).queryByRole("option")).toBeNull();
    expect(screen.queryByText("没有匹配的成员")).toBeNull();
  });

  it("回车在列表开着时归控件：没有可选项也吃掉，不隐式提交外面的表单", () => {
    const submitted = vi.fn();
    render(
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitted();
        }}
      >
        {/* 全部已选走，列表开着但没有任何可选项 */}
        <Combobox
          label="成员"
          items={MEMBERS}
          value={MEMBERS.map((m) => m.value)}
          onChange={() => {}}
          multiple
        />
      </form>,
    );
    const box = screen.getByRole("combobox", { name: "成员" });
    fireEvent.focus(box);
    const openEvent = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    box.dispatchEvent(openEvent);
    expect(openEvent.defaultPrevented).toBe(true);
    expect(submitted).not.toHaveBeenCalled();
  });

  it("命中查询的字在候选里标出来（<mark>），没命中的段不标", () => {
    render(<Combo />);
    act(() => input().focus());
    fireEvent.change(input(), { target: { value: "陈" } });
    const opt = within(screen.getByRole("listbox")).getAllByRole("option")[0] as HTMLElement;
    const marks = opt.querySelectorAll("mark");
    expect(marks).toHaveLength(1);
    expect(marks[0]?.textContent).toBe("陈");
    expect(opt.textContent).toContain("陈静");
  });

  it("过滤后高亮跟到看得见的第一项：aria-activedescendant 指向它，被滤掉的行不会成为高亮项", async () => {
    render(<Combo />);
    act(() => input().focus());
    await act(async () => await new Promise((r) => setTimeout(r, 0)));
    for (const [text, name] of [
      ["陈", "陈静"],
      ["李", "李然"],
      ["分", "分镜表"],
    ] as const) {
      fireEvent.change(input(), { target: { value: text } });
      await act(async () => await new Promise((r) => setTimeout(r, 0)));
      const active = document.getElementById(input().getAttribute("aria-activedescendant") ?? "");
      expect(active, `查询「${text}」`).toBeTruthy();
      expect(active?.hasAttribute("hidden")).toBe(false);
      expect(active?.textContent).toContain(name);
      expect(active?.hasAttribute("data-highlighted")).toBe(true);
      // 被滤掉的行不在列表里，不只是藏起来
      expect(within(screen.getByRole("listbox")).getAllByRole("option")).toHaveLength(1);
      // 整组被滤空时组标题也跟着消失（组标题不是 option，只数 option 查不出来）
      const gone = name === "分镜表" ? "成员" : "产物";
      expect(within(screen.getByRole("listbox")).queryByText(gone), `查询「${text}」`).toBeNull();
    }
  });

  it("回车不信陈旧的高亮：高亮项被新查询滤掉、新的高亮还没落定时，选第一个仍在的候选", async () => {
    const onSpy = vi.fn();
    render(<Combo onSpy={onSpy} />);
    act(() => input().focus());
    // 等高亮落定在第一项「王敏」，再改查询、不等就回车
    await act(async () => await new Promise((r) => setTimeout(r, 0)));
    fireEvent.change(input(), { target: { value: "李" } });
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onSpy).toHaveBeenCalledTimes(1);
    expect(onSpy).toHaveBeenCalledWith(["li"]);
  });

  it("多选连按两次回车：第一次选走的那项已不在候选里，第二次不能沿用它（落空），要选下一项", async () => {
    const onSpy = vi.fn();
    render(<Combo multiple onSpy={onSpy} />);
    act(() => input().focus());
    await act(async () => await new Promise((r) => setTimeout(r, 0)));
    fireEvent.keyDown(input(), { key: "Enter" });
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onSpy).toHaveBeenCalledTimes(2);
    expect(onSpy).toHaveBeenLastCalledWith(["wang", "li"]);
  });

  it("高亮在「新建」行上回车：触发 onCreate，不选候选", async () => {
    const onCreate = vi.fn();
    const onSpy = vi.fn();
    render(<Combo onCreate={onCreate} onSpy={onSpy} />);
    const d = driver();
    const settle = () => act(async () => await new Promise((r) => setTimeout(r, 0)));
    act(() => input().focus());
    fireEvent.change(input(), { target: { value: "陈" } });
    await settle();
    // 候选「陈静」后面就是「新建」行：↓ 一下落在它上面
    await act(async () => await d.keys("ArrowDown"));
    await settle();
    const active = document.getElementById(input().getAttribute("aria-activedescendant") ?? "");
    expect(active?.textContent).toContain("新建「陈」");
    fireEvent.keyDown(input(), { key: "Enter" });
    d.dispose();
    expect(onCreate).toHaveBeenCalledWith("陈");
    expect(onSpy).not.toHaveBeenCalled();
  });

  it("多选点选一项后焦点仍在输入框，接着 ↓ 回车还能选下一项", async () => {
    const onSpy = vi.fn();
    render(<Combo multiple onSpy={onSpy} />);
    const d = driver();
    act(() => input().focus());
    const opt = within(screen.getByRole("listbox")).getAllByRole("option")[0] as HTMLElement;
    await d.click(opt);
    expect(onSpy).toHaveBeenLastCalledWith(["wang"]);
    expect(document.activeElement).toBe(input());
    await act(async () => await new Promise((r) => setTimeout(r, 0)));
    await act(async () => await d.keys("ArrowDown", "Enter"));
    d.dispose();
    expect(onSpy).toHaveBeenCalledTimes(2);
    expect((onSpy.mock.calls[1]?.[0] as string[]).length).toBe(2);
  });

  it("已选的 chip 能移除，移除后回到候选里", () => {
    const onSpy = vi.fn();
    render(<Combo initial={["li"]} onSpy={onSpy} />);
    fireEvent.click(screen.getByRole("button", { name: "移除 李然" }));
    expect(onSpy).toHaveBeenLastCalledWith([]);
  });
});

it("自由输入可以区分键入全文与显式确认同名建议", async () => {
  const onSpy = vi.fn();
  const onSuggestionSelect = vi.fn();
  const d = driver();
  render(
    <Combo
      allowCustom
      items={[{ value: "team/exam", label: "team/exam" }]}
      onSpy={onSpy}
      onSuggestionSelect={onSuggestionSelect}
    />,
  );
  act(() => input().focus());
  fireEvent.change(input(), { target: { value: "team/exam" } });
  expect(onSpy).toHaveBeenLastCalledWith(["team/exam"]);
  expect(onSuggestionSelect).not.toHaveBeenCalled();
  expect(screen.getByRole("option", { name: "team/exam" })).toBeTruthy();
  await act(async () => await d.keys("ArrowDown", "Enter"));
  d.dispose();
  expect(onSuggestionSelect).toHaveBeenCalledExactlyOnceWith("team/exam");
  expect(onSpy).toHaveBeenCalledTimes(1);
});

describe("splitTags", () => {
  it("半角、全角逗号、换行、制表符都拆，去空白、去空串，不去重", () => {
    expect(splitTags("五年级, 分数\n分数的意义\t")).toEqual(["五年级", "分数", "分数的意义"]);
    expect(splitTags("甲，乙")).toEqual(["甲", "乙"]);
    expect(splitTags("甲, 甲")).toEqual(["甲", "甲"]);
    expect(splitTags(" , \n ")).toEqual([]);
  });
});

function Tags(props: Partial<Parameters<typeof TagInput>[0]>) {
  const [value, setValue] = useState<readonly string[]>(props.value ?? []);
  return (
    <TagInput
      label="标签"
      hint="粘贴「五年级, 分数」会拆成两个。"
      {...props}
      value={value}
      onChange={setValue}
    />
  );
}

describe("TagInput", () => {
  it("回车确认一个；逗号也确认", () => {
    render(<Tags />);
    const box = screen.getByLabelText("标签") as HTMLInputElement;
    fireEvent.change(box, { target: { value: "甲" } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(screen.getByText("甲")).toBeTruthy();
    fireEvent.change(box, { target: { value: "乙" } });
    fireEvent.keyDown(box, { key: "," });
    expect(screen.getByText("乙")).toBeTruthy();
  });

  it("粘贴按光标位置接：有选区时是替换，光标在中间时落在光标处", () => {
    render(<Tags />);
    const box = screen.getByLabelText("标签") as HTMLInputElement;

    // 草稿「五年分数」，选中「分数」（下标 2..4）后粘贴「级, 乙」：替换掉选区
    fireEvent.change(box, { target: { value: "五年分数" } });
    box.setSelectionRange(2, 4);
    fireEvent.paste(box, { clipboardData: { getData: () => "级, 乙" } });
    expect(screen.getByText("五年级")).toBeTruthy();
    expect(screen.getByText("乙")).toBeTruthy();
    // 错的「五年分数级」没有被加进来
    expect(screen.queryByText("五年分数级")).toBeNull();

    // 光标在中间（没有选区）：粘贴的内容落在光标处
    fireEvent.change(box, { target: { value: "头尾" } });
    box.setSelectionRange(1, 1);
    fireEvent.paste(box, { clipboardData: { getData: () => "甲," } });
    // 「头」+「甲，」+「尾」 → 头甲、尾
    expect(screen.getByText("头甲")).toBeTruthy();
    expect(screen.getByText("尾")).toBeTruthy();
  });

  it("粘贴按逗号/换行拆开，一次加几个", () => {
    render(<Tags />);
    const box = screen.getByLabelText("标签") as HTMLInputElement;
    fireEvent.paste(box, {
      clipboardData: { getData: () => "五年级, 分数\n分数的意义" },
    });
    for (const t of ["五年级", "分数", "分数的意义"]) expect(screen.getByText(t)).toBeTruthy();
  });

  it("草稿不丢：先打了「五年」再粘贴「级, 分数」，拆出「五年级」和「分数」", () => {
    render(<Tags />);
    const box = screen.getByLabelText("标签") as HTMLInputElement;
    fireEvent.change(box, { target: { value: "五年" } });
    fireEvent.paste(box, { clipboardData: { getData: () => "级, 分数" } });
    expect(screen.getByText("五年级")).toBeTruthy();
    expect(screen.getByText("分数")).toBeTruthy();
    expect(box.value).toBe("");
  });

  it("草稿空着时回车也吃掉，不隐式提交外面的表单", () => {
    const submitted = vi.fn();
    render(
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitted();
        }}
      >
        <TagInput label="标签" value={[]} onChange={() => {}} />
      </form>,
    );
    const box = screen.getByLabelText("标签");
    const event = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    box.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(submitted).not.toHaveBeenCalled();
  });

  it("重复值不加入：已有的那个闪一下红底，并提示是哪一个是重复的，1.8 秒后退回常态说明", () => {
    vi.useFakeTimers();
    render(<Tags value={["甲"]} />);
    const box = screen.getByLabelText("标签") as HTMLInputElement;
    fireEvent.paste(box, { clipboardData: { getData: () => "甲, 乙" } });
    // 新的那个照常加进来，重复的那个只闪一下
    expect(screen.getByText("乙")).toBeTruthy();
    expect(screen.getAllByText("甲")).toHaveLength(1);
    const chip = screen.getByText("甲").closest("span");
    expect(chip?.hasAttribute("data-dup")).toBe(true);
    expect(screen.getByText("「甲」重复了，已跳过")).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1800);
    });
    expect(screen.queryByText("「甲」重复了，已跳过")).toBeNull();
    expect(screen.getByText("粘贴「五年级, 分数」会拆成两个。")).toBeTruthy();
    expect(screen.getByText("甲").closest("span")?.hasAttribute("data-dup")).toBe(false);
  });

  it("提示与红底同进同退：下一批没有重复、或点掉那颗重复的，两边一起收", () => {
    vi.useFakeTimers();
    render(<Tags value={["甲"]} />);
    const box = screen.getByLabelText("标签") as HTMLInputElement;
    const chipOf = (t: string) => screen.getByText(t).closest("span");

    // 先闪红：甲重复，乙照常加进来
    fireEvent.paste(box, { clipboardData: { getData: () => "甲, 乙" } });
    expect(chipOf("甲")?.hasAttribute("data-dup")).toBe(true);
    expect(screen.getByText("「甲」重复了，已跳过")).toBeTruthy();

    // 下一批全是新值：红底与提示一起收，不是只收提示
    fireEvent.paste(box, { clipboardData: { getData: () => "丙, 丁" } });
    expect(screen.queryByText("「甲」重复了，已跳过")).toBeNull();
    expect(chipOf("甲")?.hasAttribute("data-dup")).toBe(false);

    // 再闪一次，这次用 × 点掉那颗重复的
    fireEvent.change(box, { target: { value: "丙" } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(chipOf("丙")?.hasAttribute("data-dup")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "移除 丙" }));
    expect(screen.queryByText("「丙」重复了，已跳过")).toBeNull();
    expect(screen.queryByText("丙")).toBeNull();
  });

  it("退格在输入框空时删最后一个；有字时退格只删字", () => {
    render(<Tags value={["甲", "乙"]} />);
    const box = screen.getByLabelText("标签") as HTMLInputElement;
    fireEvent.change(box, { target: { value: "丙" } });
    fireEvent.keyDown(box, { key: "Backspace" });
    expect(screen.getByText("乙")).toBeTruthy();
    fireEvent.change(box, { target: { value: "" } });
    fireEvent.keyDown(box, { key: "Backspace" });
    expect(screen.queryByText("乙")).toBeNull();
    expect(screen.getByText("甲")).toBeTruthy();
  });
});

const GROUPS: FilterGroup[] = [
  {
    key: "stage",
    label: "阶段",
    options: [
      { value: "draft", label: "初稿" },
      { value: "final", label: "成片" },
    ],
  },
  {
    key: "status",
    label: "状态",
    options: [
      { value: "done", label: "已完成" },
      { value: "failed", label: "失败" },
    ],
  },
];
const ROWS: FilterRow[] = [
  { stage: "draft", status: "done" },
  { stage: "draft", status: "failed" },
  { stage: "final", status: "done" },
];

describe("faceted 计数与筛选", () => {
  it("计数按其他分组的已选算，也带自己这一段", () => {
    expect(facetedCount(ROWS, GROUPS, {}, "stage", "draft")).toBe(2);
    // 状态勾了「已完成」：阶段里的「初稿」只剩 1 行
    expect(facetedCount(ROWS, GROUPS, { status: ["done"] }, "stage", "draft")).toBe(1);
    expect(facetedCount(ROWS, GROUPS, { status: ["done"] }, "status", "done")).toBe(2);
  });

  it("组内是或、组间是且", () => {
    expect(filterRows(ROWS, GROUPS, {})).toHaveLength(3);
    expect(filterRows(ROWS, GROUPS, { stage: ["draft"] })).toHaveLength(2);
    expect(filterRows(ROWS, GROUPS, { stage: ["draft", "final"], status: ["done"] })).toHaveLength(
      2,
    );
  });
});

function Filters(props: Partial<Parameters<typeof FilterMenu>[0]>) {
  const [value, setValue] = useState<FilterSelection>(props.value ?? {});
  return <FilterMenu groups={GROUPS} rows={ROWS} {...props} value={value} onChange={setValue} />;
}

describe("FilterMenu", () => {
  it("值的选项已经不在了（持久化的值遇上选项集合变了）：chip 用值本身兜底，仍能点掉与清空", () => {
    // stage 里选了一个 groups 里没有的 "archived"（比如选项被删了，值还存着）
    render(<Filters value={{ stage: ["archived"] }} />);
    const chip = screen.getByRole("button", { name: "移除 archived 筛选" });
    expect(chip).toBeTruthy();
    // 「清空」也要在：否则用户看着空表却没法在界面上解除
    expect(screen.getByRole("button", { name: "清空" })).toBeTruthy();
    fireEvent.click(chip);
    expect(screen.queryByRole("button", { name: "移除 archived 筛选" })).toBeNull();
  });

  it("勾了就筛：已选做成 chip，计数跟着别的分组变，chip 可单个移除", () => {
    render(<Filters />);
    const done = screen.getByRole("checkbox", { name: /已完成/ }) as HTMLInputElement;
    fireEvent.click(done);
    expect(done.checked).toBe(true);
    // 已选 chip 出现
    const chips = screen.getByRole("button", { name: "移除 已完成 筛选" });
    expect(chips).toBeTruthy();
    // 阶段里的计数跟着缩到 1
    const draftBox = screen.getByRole("checkbox", { name: /初稿/ }).closest("label");
    expect(draftBox?.textContent).toContain("1");
    fireEvent.click(chips);
    expect((screen.getByRole("checkbox", { name: /已完成/ }) as HTMLInputElement).checked).toBe(
      false,
    );
  });

  it("「清空」清掉全部分组；没有已选时不画清空", () => {
    render(<Filters value={{ stage: ["draft"], status: ["done"] }} />);
    fireEvent.click(screen.getByRole("button", { name: "清空" }));
    expect(screen.queryByRole("button", { name: /移除 .* 筛选/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "清空" })).toBeNull();
  });

  it("组标题是按钮：折叠只收起选项，不改筛选（aria-expanded 跟着变）", () => {
    render(<Filters value={{ stage: ["draft"] }} />);
    const head = screen.getByRole("button", { name: /阶段/ });
    expect(head.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(head);
    expect(head.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("checkbox", { name: /初稿/ })).toBeNull();
    // 已选还在
    expect(screen.getByRole("button", { name: "移除 初稿 筛选" })).toBeTruthy();
  });
});
