// @vitest-environment jsdom
/**
 * Tooltip 的行为规格（Band Design 站 Tooltip 页「键盘与无障碍」节的表，每个 `it` 是表里一行）。
 *
 * jsdom 里：没有顶层（`showPopover` 不存在，ui-sdk 退回 `z-index` + 就地渲染）、没有布局（位置全是 0），
 * 所以这里测「谁在什么时候出现、焦点去哪、读屏读到什么」，不测摆在哪；翻面与顶层叠放归真浏览器的核对。
 * 键盘与点击用 `./test-driver`（ui-sdk 只认可信事件，`fireEvent` 的会被当成程序触发）。
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Menu } from "./Menu";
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

/** 渲染后等一拍：ui-sdk 的输入形态监听（键盘还是鼠标）在第一次渲染后的微任务里才装上。 */
async function show(ui: React.ReactElement) {
  const r = render(ui);
  await d.settle();
  return r;
}
const tip = () => document.querySelector('[role="tooltip"]') as HTMLElement;
const isOpen = () => tip().hasAttribute("data-open");

const icon = (props: Partial<React.ComponentProps<"button">> = {}) => (
  <button type="button" className="iconbtn" {...props}>
    +
  </button>
);

describe("Tooltip 行为", () => {
  it("悬停：鼠标停在触发器上一小会儿才出现，移开就收", async () => {
    await show(<Tooltip label="新建">{icon()}</Tooltip>);
    expect(isOpen()).toBe(false);
    fireEvent.pointerEnter(screen.getByRole("button"), { pointerType: "mouse" });
    // 缺省延时 600ms：太早不出现，免得鼠标划过就闪
    await act(async () => {
      await new Promise((r) => setTimeout(r, 200));
    });
    expect(isOpen()).toBe(false);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700));
    });
    expect(isOpen()).toBe(true);
    // 指针要真的走远：ui-sdk 在触发器与提示之间留一条「桥」，jsdom 里两者都是 0 大小，原点算桥里
    fireEvent.pointerLeave(screen.getByRole("button"), {
      pointerType: "mouse",
      clientX: 500,
      clientY: 500,
    });
    await d.settle();
    expect(isOpen()).toBe(false);
  });

  it("键盘：Tab 到触发器立刻出现，不等延时", async () => {
    await show(
      <>
        <button type="button" id="before">
          前一个
        </button>
        <Tooltip label="新建">{icon({ "aria-label": "新建项目" })}</Tooltip>
      </>,
    );
    act(() => document.getElementById("before")?.focus());
    await d.keys("Tab");
    // d.keys 的 Tab 只在它自己的小范围里移焦点，这里按真浏览器的结果把焦点放到下一个
    act(() => screen.getByRole("button", { name: "新建项目" }).focus());
    await d.settle();
    expect(isOpen()).toBe(true);
  });

  it("Esc 关，焦点留在触发器上", async () => {
    await show(<Tooltip label="新建">{icon({ "aria-label": "新建项目" })}</Tooltip>);
    await d.keys("Tab");
    const trigger = screen.getByRole("button", { name: "新建项目" });
    act(() => trigger.focus());
    await d.settle();
    expect(isOpen()).toBe(true);
    await d.keys("Escape");
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("触屏：轻点只触发按钮本身，不靠悬停，提示不出现", async () => {
    const onClick = vi.fn();
    await show(<Tooltip label="新建">{icon({ onClick, "aria-label": "新建项目" })}</Tooltip>);
    const trigger = screen.getByRole("button", { name: "新建项目" });
    fireEvent.pointerEnter(trigger, { pointerType: "touch" });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 800));
    });
    expect(isOpen()).toBe(false);
    fireEvent.click(trigger);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(isOpen()).toBe(false);
  });

  it("点击触发器：提示收起，不盖住点击带来的变化", async () => {
    await show(<Tooltip label="新建">{icon({ "aria-label": "新建项目" })}</Tooltip>);
    await d.keys("Tab");
    const trigger = screen.getByRole("button", { name: "新建项目" });
    act(() => trigger.focus());
    await d.settle();
    expect(isOpen()).toBe(true);
    await d.click(trigger);
    expect(isOpen()).toBe(false);
  });

  it("读屏：没有自己名字的图标按钮，提示文字就是它的名字", async () => {
    await show(
      <Tooltip label="新建项目">
        <button type="button" className="iconbtn">
          <svg aria-hidden="true" />
        </button>
      </Tooltip>,
    );
    expect(screen.getByRole("button", { name: "新建项目" })).toBeTruthy();
  });

  it("读屏：已经有名字的按钮，提示是补充说明（描述），不改它的名字", async () => {
    await show(<Tooltip label="按住 Shift 可多选">{icon({ "aria-label": "新建项目" })}</Tooltip>);
    const trigger = screen.getByRole("button", { name: "新建项目" });
    const described = trigger.getAttribute("aria-describedby");
    expect(described).toBe(tip().id);
    expect(tip().textContent).toContain("按住 Shift 可多选");
  });

  it("关着时提示留在文档里但是隐藏的：不抢读屏的位置，也点不到", async () => {
    await show(<Tooltip label="新建项目">{icon({ "aria-label": "新建" })}</Tooltip>);
    expect(tip().hasAttribute("hidden")).toBe(true);
  });

  it("提示本身不可聚焦（要放链接、按钮的内容用 Popover）", async () => {
    await show(<Tooltip label="新建项目">{icon({ "aria-label": "新建" })}</Tooltip>);
    expect(tip().hasAttribute("tabindex")).toBe(false);
  });

  it("触发器就是调用方给的那个元素：不多包一层按钮，自己的属性和处理函数都在", async () => {
    const onClick = vi.fn();
    await show(
      <Tooltip label="新建">
        <button
          type="button"
          className="iconbtn mine"
          data-x="1"
          onClick={onClick}
          aria-label="新建"
        >
          +
        </button>
      </Tooltip>,
    );
    const trigger = screen.getByRole("button", { name: "新建" });
    expect(trigger.className).toContain("mine");
    expect(trigger.getAttribute("data-x")).toBe("1");
    expect(trigger.parentElement?.querySelectorAll("button").length).toBe(1);
    fireEvent.click(trigger);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("放进 Menu 的触发器：按钮自己的 onClick 照样执行、ref 照样拿到，菜单也照样打开（同名属性合并，不互相顶掉）", async () => {
    const own = vi.fn();
    const ownRef = { current: null as HTMLButtonElement | null };
    render(
      <Menu
        label="更多操作"
        trigger={
          <Tooltip label="更多">
            <button type="button" className="iconbtn mine" onClick={own} ref={ownRef}>
              ⋯
            </button>
          </Tooltip>
        }
        items={[{ id: "a", label: "重命名", onSelect: () => {} }]}
      />,
    );
    const btn = screen.getByRole("button", { name: /更多|⋯/ });
    await d.click(btn);
    expect(own).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeNull();
    expect(btn.classList.contains("mine")).toBe(true);
    expect(ownRef.current).toBe(btn);
  });

  it("快捷键提示画在文字旁边，只是文字：不绑定按键，也不写 aria-keyshortcuts", async () => {
    const onClick = vi.fn();
    await show(
      <Tooltip label="搜索" shortcut="⌘K">
        {icon({ "aria-label": "搜索", onClick })}
      </Tooltip>,
    );
    const keys = tip().querySelector("kbd");
    expect(keys?.textContent).toBe("⌘K");
    expect(tip().textContent).toBe("搜索⌘K");
    fireEvent.keyDown(document.body, { key: "k", metaKey: true });
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "搜索" }).hasAttribute("aria-keyshortcuts")).toBe(
      false,
    );
  });

  it("位置：缺省在上面，side 指哪面就从哪面出（放不下时翻面由 ui-sdk 在真浏览器里做）", async () => {
    const top = await show(<Tooltip label="新建">{icon({ "aria-label": "a" })}</Tooltip>);
    act(() => screen.getByRole("button", { name: "a" }).focus());
    fireEvent.pointerEnter(screen.getByRole("button", { name: "a" }), { pointerType: "mouse" });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700));
    });
    expect(tip().getAttribute("data-side")).toBe("top");
    top.unmount();

    await show(
      <Tooltip label="新建" side="right">
        {icon({ "aria-label": "b" })}
      </Tooltip>,
    );
    fireEvent.pointerEnter(screen.getByRole("button", { name: "b" }), { pointerType: "mouse" });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700));
    });
    expect(tip().getAttribute("data-side")).toBe("right");
  });
});
