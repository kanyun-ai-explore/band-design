// @vitest-environment jsdom
/**
 * Tooltip 的行为规格（Band Design 站 Tooltip 页「键盘与无障碍」节的表，每个 `it` 是表里一行）。
 *
 * jsdom 里：没有顶层（`showPopover` 不存在，ui-sdk 退回 `z-index` + 就地渲染）、没有布局（位置全是 0），
 * 所以这里测「谁在什么时候出现、焦点去哪、读屏读到什么」，不测摆在哪；翻面与顶层叠放归真浏览器的核对。
 * 键盘与点击用 `./test-driver`（ui-sdk 只认可信事件，`fireEvent` 的会被当成程序触发）。
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Menu } from "./Menu";
import { Popover } from "./Popover";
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

  it("受控 open：由外层决定开合，onOpenChange 收到交互意图，切态不重挂按钮、不丢焦点与 ref", async () => {
    const onOpenChange = vi.fn();
    const ownRef = { current: null as HTMLButtonElement | null };
    const { rerender } = await show(
      <Tooltip label="完整说明" open={false} onOpenChange={onOpenChange}>
        {icon({ "aria-label": "查看说明", ref: ownRef })}
      </Tooltip>,
    );
    const trigger = screen.getByRole("button", { name: "查看说明" });
    expect(ownRef.current).toBe(trigger);
    expect(isOpen()).toBe(false);

    // 悬停请求打开，外层保持 open={false} 时不自行打开
    fireEvent.pointerEnter(trigger, { pointerType: "mouse" });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700));
    });
    expect(isOpen()).toBe(false);
    expect(onOpenChange).toHaveBeenCalledWith(true);

    // 键盘聚焦时同样保持关着，且焦点与按钮节点不变
    await d.keys("Tab");
    act(() => trigger.focus());
    await d.settle();
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger);

    // 外层切到 open={true}：立即出现，同一按钮、同一 ref、焦点与 aria-describedby 都在
    rerender(
      <Tooltip label="完整说明" open={true} onOpenChange={onOpenChange}>
        {icon({ "aria-label": "查看说明", ref: ownRef })}
      </Tooltip>,
    );
    await d.settle();
    expect(isOpen()).toBe(true);
    expect(screen.getByRole("button", { name: "查看说明" })).toBe(trigger);
    expect(ownRef.current).toBe(trigger);
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-describedby")).toBe(tip().id);

    // Esc 通知外层关闭，焦点留在触发器
    onOpenChange.mockClear();
    await d.keys("Escape");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(document.activeElement).toBe(trigger);

    // 外层再切回 open={false}：收起且仍不重挂按钮
    rerender(
      <Tooltip label="完整说明" open={false} onOpenChange={onOpenChange}>
        {icon({ "aria-label": "查看说明", ref: ownRef })}
      </Tooltip>,
    );
    await d.settle();
    expect(isOpen()).toBe(false);
    expect(screen.getByRole("button", { name: "查看说明" })).toBe(trigger);
    expect(ownRef.current).toBe(trigger);
    expect(document.activeElement).toBe(trigger);
  });

  it("受控 open={false} 不传 onOpenChange 时锁定关闭，悬停与聚焦都不打开", async () => {
    await show(
      <Tooltip label="锁定关闭" open={false}>
        {icon({ "aria-label": "说明" })}
      </Tooltip>,
    );
    const trigger = screen.getByRole("button", { name: "说明" });
    fireEvent.pointerEnter(trigger, { pointerType: "mouse" });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700));
    });
    expect(isOpen()).toBe(false);
    await d.keys("Tab");
    act(() => trigger.focus());
    await d.settle();
    expect(isOpen()).toBe(false);
  });

  it("disabled：禁止出现且立即收起已开提示，切回 false 后不自动弹回，按钮与焦点/ref/读屏名不变", async () => {
    const onClick = vi.fn();
    const onOpenChange = vi.fn();
    const ownRef = { current: null as HTMLButtonElement | null };

    const { rerender } = await show(
      <Tooltip label="仅可只读打开" disabled={false} onOpenChange={onOpenChange}>
        <button type="button" className="iconbtn" ref={ownRef} onClick={onClick}>
          <svg aria-hidden="true" />
        </button>
      </Tooltip>,
    );
    const trigger = screen.getByRole("button", { name: "仅可只读打开" });
    expect(ownRef.current).toBe(trigger);

    // 先用键盘焦点把提示打开
    await d.keys("Tab");
    act(() => trigger.focus());
    await d.settle();
    expect(isOpen()).toBe(true);

    // 切到 disabled={true}：立即收起，不重挂按钮，焦点、ref 与无障碍名都保留，按钮自己仍可点
    onOpenChange.mockClear();
    rerender(
      <Tooltip label="仅可只读打开" disabled={true} onOpenChange={onOpenChange}>
        <button type="button" className="iconbtn" ref={ownRef} onClick={onClick}>
          <svg aria-hidden="true" />
        </button>
      </Tooltip>,
    );
    await d.settle();
    expect(isOpen()).toBe(false);
    expect(screen.getByRole("button", { name: "仅可只读打开" })).toBe(trigger);
    expect(ownRef.current).toBe(trigger);
    expect(document.activeElement).toBe(trigger);
    expect(trigger.hasAttribute("disabled")).toBe(false);
    fireEvent.click(trigger);
    expect(onClick).toHaveBeenCalledTimes(1);

    // disabled 期间悬停与键盘聚焦都不再打开，也不发 onOpenChange(true)
    fireEvent.pointerEnter(trigger, { pointerType: "mouse" });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700));
    });
    expect(isOpen()).toBe(false);
    act(() => trigger.blur());
    await d.keys("Tab");
    act(() => trigger.focus());
    await d.settle();
    expect(isOpen()).toBe(false);
    expect(onOpenChange).not.toHaveBeenCalledWith(true);

    // disabled 与受控 open={true} 同传时，disabled 优先不显示
    rerender(
      <Tooltip label="仅可只读打开" open={true} disabled={true} onOpenChange={onOpenChange}>
        <button type="button" className="iconbtn" ref={ownRef} onClick={onClick}>
          <svg aria-hidden="true" />
        </button>
      </Tooltip>,
    );
    await d.settle();
    expect(isOpen()).toBe(false);

    // 解除 disabled 后不自动弹回，后续正常悬停可再打开
    fireEvent.pointerLeave(trigger, { pointerType: "mouse", clientX: 500, clientY: 500 });
    rerender(
      <Tooltip label="仅可只读打开" disabled={false} onOpenChange={onOpenChange}>
        <button type="button" className="iconbtn" ref={ownRef} onClick={onClick}>
          <svg aria-hidden="true" />
        </button>
      </Tooltip>,
    );
    await d.settle();
    expect(isOpen()).toBe(false);
    expect(screen.getByRole("button", { name: "仅可只读打开" })).toBe(trigger);
    expect(ownRef.current).toBe(trigger);

    fireEvent.pointerEnter(trigger, { pointerType: "mouse" });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700));
    });
    expect(isOpen()).toBe(true);
  });

  it("包着 Popover 触发器（鼠标/键盘/触控矩阵）：浮层打开时不叠加提示，不拆包裹、焦点与 ref 稳定", async () => {
    const ownRef = { current: null as HTMLButtonElement | null };
    function Harness() {
      const [open, setOpen] = useState(false);
      const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
      return (
        <>
          <Tooltip label="完整说明" side="bottom" disabled={open}>
            <button
              ref={(el) => {
                ownRef.current = el;
                setAnchor(el);
              }}
              type="button"
              className="btn"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              2 个无法打开
            </button>
          </Tooltip>
          <Popover open={open} onOpenChange={setOpen} anchor={anchor} title="2 个无法打开">
            <p>这些项目的可见范围不包含你。</p>
          </Popover>
        </>
      );
    }

    await show(<Harness />);
    const trigger = screen.getByRole("button", { name: "2 个无法打开" });
    expect(ownRef.current).toBe(trigger);

    // 1) 鼠标矩阵：先悬停出提示，再点击开浮层 -> 提示关、浮层开；浮层开着时移开再悬停不叠出提示
    fireEvent.pointerEnter(trigger, { pointerType: "mouse" });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700));
    });
    expect(isOpen()).toBe(true);

    await d.click(trigger);
    await d.settle();
    expect(screen.getByRole("dialog", { name: "2 个无法打开" })).toBeTruthy();
    expect(isOpen()).toBe(false);
    expect(screen.getByRole("button", { name: "2 个无法打开" })).toBe(trigger);
    expect(ownRef.current).toBe(trigger);

    fireEvent.pointerLeave(trigger, { pointerType: "mouse", clientX: 500, clientY: 500 });
    fireEvent.pointerEnter(trigger, { pointerType: "mouse" });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700));
    });
    expect(isOpen()).toBe(false);
    expect(screen.getByRole("dialog", { name: "2 个无法打开" })).toBeTruthy();

    // Esc 关浮层：焦点回到同一个按钮，不落到 body
    await d.keys("Escape");
    await d.settle();
    expect(screen.queryByRole("dialog", { name: "2 个无法打开" })).toBeNull();
    expect(screen.getByRole("button", { name: "2 个无法打开" })).toBe(trigger);
    expect(ownRef.current).toBe(trigger);
    expect(document.activeElement).toBe(trigger);

    // 2) 键盘矩阵：聚焦状态打开浮层后，再次聚焦触发器不叠加提示；关浮层仍保同一按钮与焦点
    await d.click(trigger);
    await d.settle();
    expect(screen.getByRole("dialog", { name: "2 个无法打开" })).toBeTruthy();
    expect(isOpen()).toBe(false);
    await d.keys("Tab");
    act(() => trigger.focus());
    await d.settle();
    expect(isOpen()).toBe(false);

    await d.keys("Escape");
    await d.settle();
    expect(screen.queryByRole("dialog", { name: "2 个无法打开" })).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(screen.getByRole("button", { name: "2 个无法打开" })).toBe(trigger);

    // 3) 触控矩阵：触屏轻点直接开浮层，提示始终不出现
    fireEvent.pointerEnter(trigger, { pointerType: "touch" });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700));
    });
    expect(isOpen()).toBe(false);
    fireEvent.click(trigger);
    await d.settle();
    expect(screen.getByRole("dialog", { name: "2 个无法打开" })).toBeTruthy();
    expect(isOpen()).toBe(false);
    expect(screen.getByRole("button", { name: "2 个无法打开" })).toBe(trigger);
    expect(ownRef.current).toBe(trigger);
  });
});
