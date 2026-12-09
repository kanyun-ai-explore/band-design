// @vitest-environment jsdom
/**
 * Menu 的行为规格（Band Design 站 Menu 页「键盘与无障碍」节的表，每个 `it` 是表里一行）。
 *
 * jsdom 里没有顶层与布局：测焦点去向、键盘、关闭方式、读屏，不测摆在哪（翻面与右对齐归真浏览器的核对）。
 * 键盘与点击用 `./test-driver`（ui-sdk 只认可信事件）。
 */
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Link, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Menu, type MenuEntry } from "./Menu";
import { Tooltip } from "./Tooltip";
import { type Driver, driver } from "./test-driver";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

const trigger = () => screen.getByRole("button", { name: "更多" });
const menu = () => screen.queryByRole("menu");
const focusedName = () => document.activeElement?.textContent ?? "";

/** 键盘打开：焦点停在第一项（鼠标点开时焦点先在菜单本身，再按 ↓ 才到第一项）。 */
async function openByKey(key = "Enter") {
  act(() => trigger().focus());
  await d.keys(key);
}
const wait = (ms: number) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });

function base(over: Partial<{ [k: string]: unknown }> = {}) {
  const calls = { rename: vi.fn(), copy: vi.fn(), del: vi.fn(), off: vi.fn() };
  const items: MenuEntry[] = [
    { id: "rename", label: "重命名", onSelect: calls.rename },
    { id: "copy", label: "复制链接", onSelect: calls.copy },
    { kind: "separator" },
    { id: "off", label: "停用", onSelect: calls.off, disabled: true },
    { id: "del", label: "删除", onSelect: calls.del, danger: true },
  ];
  return { calls, items, ...over };
}

async function show(
  items: readonly MenuEntry[],
  props: Partial<React.ComponentProps<typeof Menu>> = {},
) {
  const r = render(
    <>
      <button type="button" id="outside">
        外面
      </button>
      <Menu
        label="更多操作"
        trigger={<button type="button">更多</button>}
        items={items}
        {...props}
      />
    </>,
  );
  await d.settle();
  return r;
}

describe("Menu 行为", () => {
  it("点触发器打开，焦点进菜单（再按 ↓ 到第一项）；触发器标出它弹出的是菜单与展开状态", async () => {
    await show(base().items);
    expect(menu()).toBeNull();
    expect(trigger().getAttribute("aria-expanded")).not.toBe("true");
    await d.click(trigger());
    expect(menu()).toBeTruthy();
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    expect(trigger().getAttribute("aria-haspopup")).toBe("menu");
    expect(menu()?.contains(document.activeElement)).toBe(true);
    await d.keys("ArrowDown");
    expect(focusedName()).toBe("重命名");
  });

  it("菜单的无障碍名是 label（触发器没有文字时也有名字）", async () => {
    await show(base().items);
    await d.click(trigger());
    expect(screen.getByRole("menu", { name: "更多操作" })).toBeTruthy();
  });

  it("键盘：触发器上 Enter / 空格 / ↓ 打开并停在第一项，↑ 打开并停在最后一项", async () => {
    await show(base().items);
    for (const key of ["Enter", "Space", "ArrowDown"]) {
      act(() => trigger().focus());
      await d.keys(key);
      expect(menu(), key).toBeTruthy();
      expect(focusedName(), key).toBe("重命名");
      await d.keys("Escape");
      expect(menu(), key).toBeNull();
    }
    act(() => trigger().focus());
    await d.keys("ArrowUp");
    expect(focusedName()).toBe("删除");
  });

  it("键盘：↑ ↓ 在项间移动、跳过分隔线、首尾循环，Home / End 到头尾", async () => {
    await show(base().items);
    await openByKey();
    await d.keys("ArrowDown");
    expect(focusedName()).toBe("复制链接");
    // 分隔线不是停靠点；禁用项可聚焦（让人知道它在，只是不能用）
    await d.keys("ArrowDown");
    expect(focusedName()).toBe("停用");
    await d.keys("ArrowDown");
    expect(focusedName()).toBe("删除");
    await d.keys("ArrowDown");
    expect(focusedName()).toBe("重命名");
    await d.keys("ArrowUp");
    expect(focusedName()).toBe("删除");
    await d.keys("Home");
    expect(focusedName()).toBe("重命名");
    await d.keys("End");
    expect(focusedName()).toBe("删除");
  });

  it("键盘：输入字头跳到下一个以它开头的项", async () => {
    await show([
      { id: "a", label: "Archive", onSelect: () => {} },
      { id: "b", label: "Block", onSelect: () => {} },
      { id: "d", label: "Delete", onSelect: () => {} },
    ]);
    await openByKey();
    await d.keys("d");
    expect(focusedName()).toBe("Delete");
    // 隔一会儿再输：连着输算同一个前缀（「db」），不是新的字头
    await wait(900);
    await d.keys("b");
    expect(focusedName()).toBe("Block");
  });

  it("选中：Enter 执行那一项、关菜单、焦点回触发器", async () => {
    const { calls, items } = base();
    await show(items);
    await openByKey();
    await d.keys("ArrowDown", "Enter");
    expect(calls.copy).toHaveBeenCalledTimes(1);
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it("选中：点一项执行并关菜单", async () => {
    const { calls, items } = base();
    await show(items);
    await d.click(trigger());
    await d.click(screen.getByRole("menuitem", { name: "删除" }));
    expect(calls.del).toHaveBeenCalledTimes(1);
    expect(menu()).toBeNull();
  });

  it("选中：onSelect 是 async 函数也照常关菜单，不会让那一项挂在「进行中」", async () => {
    const onSelect = vi.fn(async () => {
      await new Promise(() => {});
    });
    await show([{ id: "slow", label: "慢的", onSelect }]);
    await openByKey();
    await d.keys("Enter");
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(menu()).toBeNull();
  });

  it("禁用项：能聚焦、不执行、菜单不关", async () => {
    const { calls, items } = base();
    await show(items);
    await openByKey();
    const off = screen.getByRole("menuitem", { name: "停用" });
    expect(off.getAttribute("aria-disabled")).toBe("true");
    await d.keys("ArrowDown", "ArrowDown", "Enter");
    expect(focusedName()).toBe("停用");
    await d.click(off);
    expect(calls.off).not.toHaveBeenCalled();
    expect(menu()).toBeTruthy();
  });

  it("勾选项：切换时给出下一个值、菜单不关（连着改几项）、读屏读到勾选状态", async () => {
    const onChange = vi.fn();
    function Wrap() {
      const [on, setOn] = useState(false);
      return (
        <Menu
          label="视图"
          trigger={<button type="button">更多</button>}
          items={[
            {
              kind: "check",
              id: "notes",
              label: "显示批注",
              checked: on,
              onCheckedChange: (next) => {
                onChange(next);
                setOn(next);
              },
            },
          ]}
        />
      );
    }
    render(<Wrap />);
    await d.settle();
    await d.click(trigger());
    const item = screen.getByRole("menuitemcheckbox", { name: "显示批注" });
    expect(item.getAttribute("aria-checked")).toBe("false");
    await d.click(item);
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(menu()).toBeTruthy();
    expect(
      screen.getByRole("menuitemcheckbox", { name: "显示批注" }).getAttribute("aria-checked"),
    ).toBe("true");
    await d.click(screen.getByRole("menuitemcheckbox", { name: "显示批注" }));
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it("勾选项 closeOnSelect：几种里选一种时，选完菜单关上", async () => {
    const onChange = vi.fn();
    render(
      <Menu
        label="显示方式"
        trigger={<button type="button">更多</button>}
        items={[
          {
            kind: "check",
            id: "a",
            label: "按工坊分组",
            checked: true,
            onCheckedChange: () => {},
            closeOnSelect: true,
          },
          {
            kind: "check",
            id: "b",
            label: "按创建时间",
            checked: false,
            onCheckedChange: onChange,
            closeOnSelect: true,
          },
        ]}
      />,
    );
    await d.settle();
    await d.click(trigger());
    await d.click(screen.getByRole("menuitemcheckbox", { name: "按创建时间" }));
    expect(onChange).toHaveBeenCalledWith(true);
    expect(menu()).toBeNull();
  });

  it("关闭：Esc 关菜单，焦点回触发器", async () => {
    await show(base().items);
    await openByKey();
    await d.keys("ArrowDown", "Escape");
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it("关闭：给了 finalFocus 时焦点去它给的元素（如 treegrid 的行）；它给 null 时仍回触发器", async () => {
    let to: HTMLElement | null = null;
    await show(base().items, { finalFocus: () => to });
    to = document.getElementById("outside");
    await openByKey();
    await d.keys("Escape");
    expect(menu()).toBeNull();
    expect(document.activeElement?.id).toBe("outside");
    to = null;
    await openByKey();
    await d.keys("Escape");
    expect(document.activeElement).toBe(trigger());
  });

  it("关闭：点菜单外面关，不执行任何一项", async () => {
    const { calls, items } = base();
    await show(items);
    await d.click(trigger());
    await d.click(document.body);
    expect(menu()).toBeNull();
    expect(calls.rename).not.toHaveBeenCalled();
  });

  it("关闭：再点触发器收起", async () => {
    await show(base().items);
    await d.click(trigger());
    expect(menu()).toBeTruthy();
    await d.click(trigger());
    expect(menu()).toBeNull();
  });

  it("关闭：Tab 离开菜单就关（菜单不是焦点陷阱）", async () => {
    await show(base().items);
    await openByKey();
    await d.keys("Tab");
    expect(menu()).toBeNull();
  });

  it("输入法组字中：Esc 与方向键归输入法，菜单不关、高亮不动", async () => {
    await show(base().items);
    await openByKey();
    expect(focusedName()).toBe("重命名");
    const item = document.activeElement as HTMLElement;
    // 对照：同一个 fireEvent 发一下不带组字标记的 ↓，高亮要动。否则（ui-sdk 只认可信事件）下面的断言不管有没有
    // 输入法守卫都成立，这条用例就测不出东西
    fireEvent.keyDown(item, { key: "ArrowDown" });
    expect(focusedName()).toBe("复制链接");
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "ArrowUp" });
    expect(focusedName()).toBe("重命名");
    for (const key of ["Escape", "ArrowDown"]) {
      // 组字中的键：isComposing 与 keyCode 229（Safari 补发的那一下）都带上
      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key,
        keyCode: 229,
        isComposing: true,
      });
      expect(menu(), key).toBeTruthy();
      expect(focusedName(), key).toBe("重命名");
    }
    // 对照：不带组字标记的 Esc 同样走 fireEvent，要关
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Escape" });
    expect(menu()).toBeNull();
  });

  it("危险动作：标成 destructive，字色由样式画 --bad", async () => {
    await show(base().items);
    await d.click(trigger());
    expect(screen.getByRole("menuitem", { name: "删除" }).hasAttribute("data-destructive")).toBe(
      true,
    );
    expect(screen.getByRole("menuitem", { name: "重命名" }).hasAttribute("data-destructive")).toBe(
      false,
    );
  });

  it("补充说明与快捷键提示：画在项里，只是文字，菜单关着时按键不会执行它", async () => {
    const onSelect = vi.fn();
    await show([{ id: "export", label: "导出", hint: "含全部版本", shortcut: "⌘E", onSelect }]);
    fireEvent.keyDown(document.body, { key: "e", metaKey: true });
    expect(onSelect).not.toHaveBeenCalled();
    await d.click(trigger());
    const item = screen.getByRole("menuitem", { name: /导出/ });
    expect(within(item).getByText("含全部版本")).toBeTruthy();
    expect(within(item).getByText("⌘E").tagName).toBe("KBD");
    expect(item.hasAttribute("aria-keyshortcuts")).toBe(false);
  });

  it("勾选项也能带补充说明：灰字画在项里", async () => {
    await show([
      {
        kind: "check",
        id: "team",
        label: "工坊团队",
        hint: "这个工坊的人",
        checked: true,
        onCheckedChange: () => {},
      },
    ]);
    await d.click(trigger());
    const item = screen.getByRole("menuitemcheckbox", { name: /工坊团队/ });
    expect(within(item).getByText("这个工坊的人").className).toBe("band-plugin-react-menu-hint");
  });

  it("分组：组标题标出这一组，读屏按组读", async () => {
    await show([
      {
        kind: "group",
        label: "排序",
        items: [{ id: "name", label: "按名称", onSelect: () => {} }],
      },
      { kind: "separator" },
      { id: "x", label: "其他", onSelect: () => {} },
    ]);
    await d.click(trigger());
    const group = screen.getByRole("group", { name: "排序" });
    expect(within(group).getByRole("menuitem", { name: "按名称" })).toBeTruthy();
    expect(screen.getAllByRole("separator").length).toBe(1);
  });

  it("两个分组同名：各自的项都在，不报重复 key（分组按位置定身份）", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    await show([
      { kind: "group", label: "显示", items: [{ id: "a", label: "批注", onSelect: () => {} }] },
      { kind: "separator" },
      { kind: "group", label: "显示", items: [{ id: "b", label: "已解决", onSelect: () => {} }] },
    ]);
    await d.click(trigger());
    const groups = screen.getAllByRole("group", { name: "显示" });
    expect(groups.length).toBe(2);
    expect(within(groups[0] as HTMLElement).getByRole("menuitem", { name: "批注" })).toBeTruthy();
    expect(within(groups[1] as HTMLElement).getByRole("menuitem", { name: "已解决" })).toBeTruthy();
    expect(err.mock.calls.some((c) => String(c[0]).includes("same key"))).toBe(false);
    err.mockRestore();
  });

  it("位置：缺省在下面左对齐；side / align 照传", async () => {
    const r = await show(base().items);
    await d.click(trigger());
    expect(menu()?.getAttribute("data-side")).toBe("bottom");
    expect(menu()?.getAttribute("data-align")).toBe("start");
    r.unmount();
    await show(base().items, { side: "top", align: "end" });
    await d.click(trigger());
    expect(menu()?.getAttribute("data-side")).toBe("top");
    expect(menu()?.getAttribute("data-align")).toBe("end");
  });

  it("触发器就是调用方给的那个按钮：自己的类名与属性保留，不多包一层", async () => {
    render(
      <Menu
        label="更多操作"
        trigger={
          <button type="button" className="iconbtn mine" aria-label="更多">
            …
          </button>
        }
        items={base().items}
      />,
    );
    await d.settle();
    expect(trigger().className).toContain("mine");
    expect(document.querySelectorAll('button[aria-label="更多"]').length).toBe(1);
  });

  it("触发器可以是包着 Tooltip 的按钮：同一个按钮点了弹菜单、键盘到了有提示，两边都不丢（按钮自己的 onClick 与 ref 也在）", async () => {
    const own = vi.fn();
    const ownRef = { current: null as HTMLButtonElement | null };
    render(
      <Menu
        label="更多操作"
        trigger={
          <Tooltip label="更多操作提示">
            <button
              type="button"
              aria-label="更多"
              className="iconbtn"
              ref={ownRef}
              onClick={own}
            />
          </Tooltip>
        }
        items={base().items}
      />,
    );
    await d.settle();
    expect(document.querySelectorAll('button[aria-label="更多"]').length).toBe(1);
    act(() => trigger().focus());
    await d.keys("Tab");
    act(() => {
      trigger().blur();
      trigger().focus();
    });
    await d.settle();
    expect(document.querySelector('[role="tooltip"]')?.hasAttribute("data-open")).toBe(true);
    await d.click(trigger());
    expect(menu()).toBeTruthy();
    expect(trigger().getAttribute("aria-haspopup")).toBe("menu");
    expect(own).toHaveBeenCalledTimes(1);
    expect(ownRef.current).toBe(trigger());
  });
});

describe("Menu 动作图标", () => {
  const rename = { id: "rename", label: "重命名", icon: Pencil, onSelect: () => {} };
  const copy = { id: "copy", label: "复制链接", icon: Link, onSelect: () => {} };
  const remove = { id: "delete", label: "删除", icon: Trash2, danger: true, onSelect: () => {} };
  const icons = () => menu()?.querySelectorAll(".band-plugin-react-menu-icon");

  it("三项都有图标才画：隔线不计数、分组里的项同样计数，危险项复用勾选栏", async () => {
    await show([
      rename,
      { kind: "separator" },
      { kind: "group", label: "管理", items: [copy, remove] },
    ]);
    await openByKey();
    expect(icons()).toHaveLength(3);
    const danger = screen.getByRole("menuitem", { name: "删除" });
    expect(danger.hasAttribute("data-destructive")).toBe(true);
    expect(danger.classList.contains("band-plugin-react-menu-has-icon")).toBe(true);
    expect(danger.classList.contains("band-plugin-react-menu-has-check")).toBe(true);
    expect(danger.querySelector(".band-plugin-react-menu-check svg")).toBe(
      danger.querySelector('.band-plugin-react-menu-icon svg[aria-hidden="true"]'),
    );
    expect(danger.querySelector(".band-plugin-react-menu-icon svg")).not.toBeNull();
  });

  it("缺一个图标就全不画，即使词表认识该项", async () => {
    await show([rename, copy, { id: "delete", label: "删除", onSelect: () => {} }]);
    await openByKey();
    expect(screen.getAllByRole("menuitem")).toHaveLength(3);
    expect(icons()).toHaveLength(0);
  });

  it("分组里有勾选项就不画动作图标，勾选位照常", async () => {
    await show([
      rename,
      copy,
      remove,
      {
        kind: "group",
        label: "显示",
        items: [
          {
            kind: "check",
            id: "notes",
            label: "显示批注",
            checked: true,
            onCheckedChange: () => {},
          },
        ],
      },
    ]);
    await openByKey();
    expect(icons()).toHaveLength(0);
    const check = screen.getByRole("menuitemcheckbox", { name: "显示批注", checked: true });
    expect(check.querySelector(".band-plugin-react-menu-check[data-checked] svg")).not.toBeNull();
  });

  it("只有两项时，即使都有图标也不画（隔线不算一项）", async () => {
    await show([rename, { kind: "separator" }, copy]);
    await openByKey();
    expect(screen.getAllByRole("menuitem")).toHaveLength(2);
    expect(icons()).toHaveLength(0);
  });
});

describe("Menu 快捷键、受控与右键区域", () => {
  const keyed = () => {
    const calls = { rename: vi.fn(), copy: vi.fn(), del: vi.fn(), save: vi.fn() };
    const items: MenuEntry[] = [
      { id: "rename", label: "改名", shortcut: "R", onSelect: calls.rename },
      {
        kind: "group",
        label: "分享",
        items: [{ id: "copy", label: "复制链接", shortcut: "C", onSelect: calls.copy }],
      },
      { id: "save", label: "保存", shortcut: "⌘S", onSelect: calls.save },
      {
        id: "del",
        label: "删除",
        shortcut: "D",
        danger: true,
        disabled: true,
        onSelect: calls.del,
      },
    ];
    return { calls, items };
  };

  it("菜单开着按单字符快捷键（不分大小写、分组里也找）等于点这一项：执行并关上", async () => {
    const { calls, items } = keyed();
    await show(items);
    await openByKey();
    await d.keys("r");
    expect(calls.rename).toHaveBeenCalledTimes(1);
    await d.settle();
    expect(menu()).toBeNull();
    await openByKey();
    await d.keys("C");
    expect(calls.copy).toHaveBeenCalledTimes(1);
  });

  it("单字符快捷键不画键帽、写进 aria-keyshortcuts；多字符提示画键帽、不写", async () => {
    const { items } = keyed();
    await show(items);
    await openByKey();
    const item = (name: string | RegExp) =>
      within(menu() as HTMLElement).getByRole("menuitem", { name });
    expect(item("改名").getAttribute("aria-keyshortcuts")).toBe("R");
    expect(item(/^保存/).hasAttribute("aria-keyshortcuts")).toBe(false);
    // 「⋯」菜单里不出快捷键提示：字母键没有键帽，名字里也没有那个字母
    expect(item("改名").querySelector(".band-plugin-react-menu-keys")).toBeNull();
    expect(item("改名").textContent).toBe("改名");
    expect(item(/^保存/).querySelector(".band-plugin-react-menu-keys")?.textContent).toBe("⌘S");
  });

  it("置灰的项、多字符的提示（⌘S）不响应；菜单关着按键不响应", async () => {
    const { calls, items } = keyed();
    await show(items);
    act(() => trigger().focus());
    await d.keys("r");
    expect(calls.rename).not.toHaveBeenCalled();
    await openByKey();
    await d.keys("d", "s");
    expect(calls.del).not.toHaveBeenCalled();
    expect(calls.save).not.toHaveBeenCalled();
    expect(menu()).toBeTruthy();
  });

  it("输入法组字中的按键不算快捷键", async () => {
    const { calls, items } = keyed();
    await show(items);
    await openByKey();
    const el = document.activeElement as HTMLElement;
    fireEvent.keyDown(el, { key: "r", isComposing: true });
    fireEvent.keyDown(el, { key: "r", keyCode: 229 });
    expect(calls.rename).not.toHaveBeenCalled();
  });

  it("受控：open / onOpenChange 跟着点开、Esc 关", async () => {
    const seen: boolean[] = [];
    function Host() {
      const [open, setOpen] = useState(false);
      return (
        <Menu
          label="更多操作"
          trigger={<button type="button">更多</button>}
          items={base().items}
          open={open}
          onOpenChange={(o) => {
            seen.push(o);
            setOpen(o);
          }}
        />
      );
    }
    render(<Host />);
    await d.settle();
    await d.click(trigger());
    expect(menu()).toBeTruthy();
    await d.keys("Escape");
    await d.settle();
    expect(menu()).toBeNull();
    expect(seen).toEqual([true, false]);
  });

  it("右键区域：右键这块弹同一份菜单（浏览器把 Shift+F10、触屏长按也派成 contextmenu）；区域本身的点击照常", async () => {
    const open = vi.fn();
    await show(base().items, {
      contextArea: (
        <button type="button" onClick={open}>
          项目行
        </button>
      ),
    });
    const area = screen.getByRole("button", { name: "项目行" });
    await d.click(area);
    expect(open).toHaveBeenCalledTimes(1);
    expect(menu()).toBeNull();
    act(() => {
      fireEvent.contextMenu(area, { button: 2, clientX: 40, clientY: 40 });
    });
    await d.settle();
    expect(menu()).toBeTruthy();
    expect(within(menu() as HTMLElement).getByRole("menuitem", { name: "重命名" })).toBeTruthy();
  });
});
