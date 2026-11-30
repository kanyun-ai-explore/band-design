import { getAllByRole, getByRole } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, mount, nth, specimenHtml } from "./helpers";

afterEach(cleanup);

/**
 * 类名标签页只管样式，方向键与 Home / End 由插件的脚本做。这是页面「键盘」一节写的做法的参考写法：
 * 只有选中的那页 `tabindex="0"`，其余 `-1`；← → 循环移动并切换，Home / End 跳头尾。
 */
function wireTabs(list: HTMLElement): void {
  const tabs = () => Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]'));
  const select = (to: HTMLElement) => {
    for (const t of tabs()) {
      const on = t === to;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    }
    to.focus();
  };
  list.addEventListener("keydown", (e) => {
    const all = tabs();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const next =
      e.key === "ArrowRight"
        ? all[(at + 1) % all.length]
        : e.key === "ArrowLeft"
          ? all[(at - 1 + all.length) % all.length]
          : e.key === "Home"
            ? all[0]
            : e.key === "End"
              ? all[all.length - 1]
              : null;
    if (!next) return;
    e.preventDefault();
    select(next);
  });
}

const tabs = (row = ".tabs") => {
  const box = mount(`${specimenHtml("tabs", row)}<button type="button">内容里的按钮</button>`);
  const list = getByRole(box, "tablist");
  return { box, list, items: getAllByRole(box, "tab"), after: getByRole(box, "button") };
};

describe("tabs 行为", () => {
  it("读屏：标签栏里是 tab，选中的那页 aria-selected 为真", () => {
    const { list, items } = tabs();
    expect(list.getAttribute("aria-label")).toBe("视图");
    expect(items.map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false"]);
  });

  it("只有选中的那页在 Tab 顺序里，再按 Tab 进入下面的内容", async () => {
    const { items, after } = tabs();
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(items[0]);
    await user.tab();
    expect(document.activeElement).toBe(after);
    expect(items.map((t) => t.tabIndex)).toEqual([0, -1]);
  });

  it("→ 移到下一个标签并切换，到头循环", async () => {
    const { list, items } = tabs();
    wireTabs(list);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(items[1]);
    expect(items.map((t) => t.getAttribute("aria-selected"))).toEqual(["false", "true"]);
    expect(items.map((t) => t.tabIndex)).toEqual([-1, 0]);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(items[0]);
  });

  it("← 移到上一个标签并切换，到头循环", async () => {
    const { list, items } = tabs();
    wireTabs(list);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(items[1]);
  });

  it("Home / End 跳到第一个、最后一个标签", async () => {
    const { list, items } = tabs();
    wireTabs(list);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{End}");
    expect(document.activeElement).toBe(items[1]);
    await user.keyboard("{Home}");
    expect(document.activeElement).toBe(items[0]);
  });

  it("点一下切换：切了以后 Tab 落在新选中的那页", async () => {
    const { list, items } = tabs();
    wireTabs(list);
    const [first, second] = [nth(items, 0), nth(items, 1)];
    second.addEventListener("click", () => {
      first.setAttribute("aria-selected", "false");
      first.tabIndex = -1;
      second.setAttribute("aria-selected", "true");
      second.tabIndex = 0;
    });
    const user = userEvent.setup();
    await user.click(second);
    await user.tab({ shift: true });
    await user.tab();
    expect(document.activeElement).toBe(second);
  });

  it("Enter、空格都能激活当前这个标签（原生按钮的行为）", async () => {
    const { items } = tabs();
    const onClick = vi.fn();
    nth(items, 0).addEventListener("click", onClick);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it(".tabs.plain 与 .tabs 同一套：角色、选中、Tab 顺序都一样", async () => {
    const { items } = tabs(".tabs.plain");
    expect(items.map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false"]);
    await userEvent.setup().tab();
    expect(document.activeElement).toBe(items[0]);
  });

  it("禁用的标签拿不到焦点", async () => {
    const { items, list } = tabs();
    wireTabs(list);
    const second = nth(items, 1) as HTMLButtonElement;
    second.disabled = true;
    await userEvent.setup().click(second);
    expect(document.activeElement).not.toBe(second);
  });
});
