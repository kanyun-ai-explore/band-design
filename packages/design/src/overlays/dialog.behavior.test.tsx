// @vitest-environment jsdom
/**
 * Dialog / ConfirmDialog 的行为规格（Band Design 站 Dialog 页「键盘与无障碍」节的表，每个 `it` 是表里一行）。
 *
 * jsdom 里没有顶层（`showPopover` 不存在，ui-sdk 把内容渲染到 `document.body` 下、用 z-index 摆）、没有布局：
 * 这里测焦点、键盘、关闭方式、读屏、背景是否被挡；「遮罩盖住页面」「toast 画在弹窗之上」的真实顶层叠放见
 * `dialog.toast.test.tsx`（补了 `showPopover`）和真浏览器的核对。
 * 键盘与点击用 `./test-driver`（ui-sdk 只认可信事件）。
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmDialog, Dialog } from "./Dialog";
import { type Driver, driver } from "./test-driver";

let d: Driver;
beforeEach(() => {
  d = driver();
});
afterEach(() => {
  cleanup();
  d.dispose();
});

const dialog = () => screen.queryByRole("dialog");
const alertdialog = () => screen.queryByRole("alertdialog");
const wait = (ms: number) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });

/** 受控外壳：和调用方一样，`open` 在自己的状态里，`onOpenChange` 才会真的关。 */
function Host(
  props: Partial<React.ComponentProps<typeof Dialog>> & { log?: (open: boolean) => void },
) {
  const { log, ...rest } = props;
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" id="opener" onClick={() => setOpen(true)}>
        打开
      </button>
      <button type="button" id="other">
        页面上的别的按钮
      </button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          log?.(next);
          setOpen(next);
        }}
        title="重命名工坊"
        description="新名字会显示在所有项目里"
        actions={
          <button type="button" className="btn primary" id="save">
            保存
          </button>
        }
        {...rest}
      >
        <input id="name" aria-label="名字" />
      </Dialog>
    </>
  );
}
const opener = () => document.getElementById("opener") as HTMLButtonElement;

async function openFromButton(ui: React.ReactElement) {
  render(ui);
  await d.settle();
  act(() => opener().focus());
  await d.click(opener());
  await wait(30);
}

describe("Dialog 行为", () => {
  it("关着时什么也不画；open 为真才出现", async () => {
    render(<Host />);
    await d.settle();
    expect(dialog()).toBeNull();
    await d.click(opener());
    expect(dialog()).toBeTruthy();
  });

  it("读屏：是模态对话框，名字是标题，说明挂在它上面；没有说明就不挂", async () => {
    await openFromButton(<Host />);
    const el = screen.getByRole("dialog", { name: "重命名工坊" });
    expect(el.getAttribute("aria-modal")).toBe("true");
    const described = el.getAttribute("aria-describedby");
    expect(described && document.getElementById(described)?.textContent).toBe(
      "新名字会显示在所有项目里",
    );
    cleanup();
    await openFromButton(<Host description={undefined} />);
    expect(screen.getByRole("dialog").hasAttribute("aria-describedby")).toBe(false);
  });

  it("焦点：打开进里面第一个可聚焦元素", async () => {
    await openFromButton(<Host />);
    expect(document.activeElement).toBe(document.getElementById("name"));
  });

  it("焦点：Tab 困在里面循环，不漏到页面上", async () => {
    await openFromButton(<Host />);
    const inside = [
      document.getElementById("name"),
      screen.getByRole("button", { name: "取消" }),
      document.getElementById("save"),
    ];
    // 按 Tab 的落点由 ui-sdk 在 keydown 里算好；每按一次都落在弹窗里
    for (let i = 0; i < 5; i++) {
      await d.keys("Tab");
      expect(inside).toContain(document.activeElement);
    }
    await d.keys("Shift+Tab");
    expect(inside).toContain(document.activeElement);
  });

  it("焦点：关闭回到打开它的那个按钮（Dialog 自己没有触发器，靠打开前的焦点）", async () => {
    await openFromButton(<Host />);
    await d.keys("Escape");
    await wait(30);
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(opener());
  });

  it("背景：打开时页面上其余内容不可交互（inert），读屏读不到", async () => {
    await openFromButton(<Host />);
    // jsdom 没有 inert 的反射属性：ui-sdk 写的是元素上的 `inert` 属性值，沿祖先找
    const inert = (el: Element | null) => {
      for (let n = el; n; n = n.parentElement) if ((n as HTMLElement).inert === true) return true;
      return false;
    };
    expect(inert(document.getElementById("other"))).toBe(true);
    expect(inert(document.getElementById("name"))).toBe(false);
  });

  it("关闭：Esc 触发 onOpenChange(false)，不替调用方关（受控）", async () => {
    const log = vi.fn();
    await openFromButton(<Host log={log} />);
    await d.keys("Escape");
    expect(log).toHaveBeenCalledWith(false);
  });

  it("关闭：点遮罩（弹窗外面）触发 onOpenChange(false)", async () => {
    const log = vi.fn();
    await openFromButton(<Host log={log} />);
    // 外面 = 弹窗之外的任何地方；jsdom 没有布局，命中测试靠 mount 补的 elementFromPoint（按 data-slot 的 0 大小盒子），
    // 落到 body 上就是「弹窗外」
    await d.click(document.body);
    expect(log).toHaveBeenCalledWith(false);
  });

  it("关闭：点弹窗里面不关", async () => {
    const log = vi.fn();
    await openFromButton(<Host log={log} />);
    await d.click(screen.getByRole("dialog"));
    await d.click(document.getElementById("name") as HTMLElement);
    expect(log).not.toHaveBeenCalled();
    expect(dialog()).toBeTruthy();
  });

  it("进行中不许关：dismissible=false 时 Esc 与点遮罩都不关，动作区的按钮照常工作", async () => {
    const log = vi.fn();
    const onSave = vi.fn();
    await openFromButton(<Host log={log} dismissible={false} />);
    await d.keys("Escape");
    await d.click(document.body);
    expect(log).not.toHaveBeenCalled();
    expect(dialog()).toBeTruthy();
    document.getElementById("save")?.addEventListener("click", onSave);
    await d.click(document.getElementById("save") as HTMLElement);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("输入法组字中：Esc 归输入法，弹窗不关", async () => {
    const log = vi.fn();
    await openFromButton(<Host log={log} />);
    const input = document.getElementById("name") as HTMLElement;
    // 组字中的 Esc：isComposing 与 keyCode 229 都带上
    fireEvent.keyDown(input, { key: "Escape", keyCode: 229, isComposing: true });
    expect(log).not.toHaveBeenCalled();
    expect(dialog()).toBeTruthy();
    // 对照：同样是 fireEvent，不带组字标记的 Esc 要关；否则上一条断言不管有没有守卫都成立
    fireEvent.keyDown(input, { key: "Escape" });
    expect(log).toHaveBeenCalledWith(false);
  });

  it("尺寸：size 写到内容上（样式按它定宽），缺省 md", async () => {
    await openFromButton(<Host />);
    expect(screen.getByRole("dialog").getAttribute("data-size")).toBe("md");
    cleanup();
    await openFromButton(<Host size="lg" />);
    expect(screen.getByRole("dialog").getAttribute("data-size")).toBe("lg");
  });

  it("动作区在正文之后：最左固定是关闭按钮，调用方的 actions 排在它后面（主按钮放最右）", async () => {
    await openFromButton(<Host />);
    const el = screen.getByRole("dialog");
    const input = document.getElementById("name") as HTMLElement;
    const buttons = [...el.querySelectorAll(".band-plugin-react-dialog-actions button")];
    expect(buttons.map((b) => b.textContent)).toEqual(["取消", "保存"]);
    expect(buttons[1]?.id).toBe("save");
    expect(
      input.compareDocumentPosition(buttons[0] as Node) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("关闭按钮：不传 actions 也有，叫「关闭」，点了 onOpenChange(false)", async () => {
    const log = vi.fn();
    await openFromButton(<Host log={log} actions={undefined} />);
    const btns = screen.getAllByRole("button", { name: "关闭" });
    expect(btns).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "取消" })).toBeNull();
    await d.click(btns[0] as HTMLElement);
    expect(log).toHaveBeenLastCalledWith(false);
    await wait(30);
    expect(dialog()).toBeNull();
  });

  it("关闭按钮：传了 actions 时叫「取消」，排在 actions 前面，点了 onOpenChange(false)", async () => {
    const log = vi.fn();
    await openFromButton(<Host log={log} />);
    const cancel = screen.getByRole("button", { name: "取消" });
    const save = document.getElementById("save") as HTMLElement;
    expect(cancel.compareDocumentPosition(save) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await d.click(cancel);
    expect(log).toHaveBeenLastCalledWith(false);
  });

  it("关闭按钮：closeLabel 可改", async () => {
    await openFromButton(<Host closeLabel="先不改了" />);
    expect(screen.getByRole("button", { name: "先不改了" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "取消" })).toBeNull();
    cleanup();
    await openFromButton(<Host closeLabel="知道了" actions={undefined} />);
    expect(screen.getByRole("button", { name: "知道了" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "关闭" })).toBeNull();
  });

  it("关闭按钮：dismissible=false 时 aria-disabled，点、回车、空格都不关", async () => {
    const log = vi.fn();
    await openFromButton(<Host log={log} dismissible={false} />);
    const cancel = screen.getByRole("button", { name: "取消" });
    expect(cancel.getAttribute("aria-disabled")).toBe("true");
    await d.click(cancel);
    act(() => cancel.focus());
    await d.keys("Enter");
    await d.keys(" ");
    await wait(30);
    expect(log).not.toHaveBeenCalled();
    expect(dialog()).toBeTruthy();
  });

  it("关闭按钮：dismissible 来回翻转时焦点留在它上面，不掉出弹窗（按钮是同一个元素，不卸载重挂）", async () => {
    const r = render(<Host dismissible />);
    await d.settle();
    act(() => opener().focus());
    await d.click(opener());
    await wait(30);
    const close = screen.getByRole("button", { name: "取消" });
    act(() => close.focus());
    for (const next of [false, true]) {
      r.rerender(<Host dismissible={next} />);
      await wait(30);
      expect(document.activeElement).toBe(close);
      expect(dialog()?.contains(document.activeElement)).toBe(true);
    }
  });

  it("关闭按钮：平时不 aria-disabled，在 Tab 顺序里（没有正文时打开就落在它上面，是第一个；和保存之间两头绕回）", async () => {
    // 正文里没有可聚焦元素：第一个可聚焦的就是关闭按钮，不会被别的东西占先
    function Bare() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" id="opener" onClick={() => setOpen(true)}>
            打开
          </button>
          <Dialog
            open={open}
            onOpenChange={setOpen}
            title="提示"
            actions={
              <button type="button" className="btn primary" id="save">
                保存
              </button>
            }
          />
        </>
      );
    }
    await openFromButton(<Bare />);
    const cancel = screen.getByRole("button", { name: "取消" });
    expect(cancel.hasAttribute("aria-disabled")).toBe(false);
    expect(document.activeElement).toBe(cancel);
    // 两头的绕回由 ui-sdk 算（中间一步是浏览器原生的 Tab，jsdom 不做）：关闭按钮是第一个，保存是最后一个
    await d.keys("Shift+Tab");
    expect(document.activeElement).toBe(document.getElementById("save"));
    await d.keys("Tab");
    expect(document.activeElement).toBe(cancel);
  });

  it("叠放：弹窗里再开 ConfirmDialog，Esc 先关上面那个，下面的还在、焦点回到下面的按钮", async () => {
    function Stack() {
      const [a, setA] = useState(true);
      const [b, setB] = useState(false);
      return (
        <>
          <Dialog open={a} onOpenChange={setA} title="外层">
            <button type="button" id="ask" onClick={() => setB(true)}>
              删除
            </button>
          </Dialog>
          <ConfirmDialog
            open={b}
            onOpenChange={setB}
            title="确认删除"
            consequence="删掉后找不回来"
            confirmLabel="删除工坊"
            onConfirm={() => {}}
          />
        </>
      );
    }
    render(<Stack />);
    await d.settle();
    act(() => (document.getElementById("ask") as HTMLElement).focus());
    await d.click(document.getElementById("ask") as HTMLElement);
    await wait(30);
    expect(alertdialog()).toBeTruthy();
    await d.keys("Escape");
    await wait(30);
    expect(alertdialog()).toBeNull();
    expect(dialog()).toBeTruthy();
    expect(document.activeElement).toBe(document.getElementById("ask"));
  });
});

describe("ConfirmDialog 行为", () => {
  function Ask(
    props: Partial<React.ComponentProps<typeof ConfirmDialog>> & { log?: (o: boolean) => void },
  ) {
    const { log, ...rest } = props;
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" id="opener" onClick={() => setOpen(true)}>
          删除工坊…
        </button>
        <ConfirmDialog
          open={open}
          onOpenChange={(n) => {
            log?.(n);
            setOpen(n);
          }}
          title="删除「周报」工坊？"
          consequence="工坊里的 3 个项目会一起删掉，删除后找不回来。"
          confirmLabel="删除工坊"
          onConfirm={() => {}}
          {...rest}
        />
      </>
    );
  }
  const confirmBtn = () => screen.getByRole("button", { name: /删除工坊$|删除中/ });

  it("读屏：是警示对话框（alertdialog），后果写在说明里", async () => {
    await openFromButton(<Ask />);
    const el = screen.getByRole("alertdialog", { name: "删除「周报」工坊？" });
    expect(el.getAttribute("aria-modal")).toBe("true");
    const described = el.getAttribute("aria-describedby");
    expect(described && document.getElementById(described)?.textContent).toContain("找不回来");
  });

  it("焦点：打开进「取消」，不是危险的那一个", async () => {
    await openFromButton(<Ask danger />);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "取消" }));
  });

  it("取消的字可改，缺省「取消」", async () => {
    await openFromButton(<Ask cancelLabel="再想想" />);
    expect(screen.getByRole("button", { name: "再想想" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "取消" })).toBeNull();
  });

  it("关闭：点取消、Esc 都 onOpenChange(false)，焦点回到打开它的按钮", async () => {
    const log = vi.fn();
    await openFromButton(<Ask log={log} />);
    await d.click(screen.getByRole("button", { name: "取消" }));
    await wait(30);
    expect(log).toHaveBeenLastCalledWith(false);
    expect(alertdialog()).toBeNull();
    expect(document.activeElement).toBe(opener());

    await d.click(opener());
    await wait(30);
    await d.keys("Escape");
    await wait(30);
    expect(log).toHaveBeenCalledTimes(2);
    expect(alertdialog()).toBeNull();
  });

  it("点遮罩不关：收不回的动作要明确答一句", async () => {
    const log = vi.fn();
    await openFromButton(<Ask log={log} />);
    await d.click(document.body);
    expect(log).not.toHaveBeenCalled();
    expect(alertdialog()).toBeTruthy();
  });

  it("确认：点一下调 onConfirm 一次；不自己关，成功与否由调用方决定", async () => {
    const onConfirm = vi.fn();
    const log = vi.fn();
    await openFromButton(<Ask onConfirm={onConfirm} log={log} />);
    await d.click(confirmBtn());
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(log).not.toHaveBeenCalledWith(false);
    expect(alertdialog()).toBeTruthy();
  });

  it("危险：danger 时确认键换危险色的类，平时是主按钮", async () => {
    await openFromButton(<Ask />);
    expect(confirmBtn().className).toContain("primary");
    expect(confirmBtn().className).not.toContain("band-plugin-react-dialog-danger");
    cleanup();
    await openFromButton(<Ask danger />);
    expect(confirmBtn().className).toContain("band-plugin-react-dialog-danger");
  });

  it("进行中：确认键 aria-disabled 并标忙，点了不再调 onConfirm", async () => {
    const onConfirm = vi.fn();
    await openFromButton(<Ask busy confirmLabel="删除中…" onConfirm={onConfirm} />);
    const btn = confirmBtn();
    expect(btn.getAttribute("aria-disabled")).toBe("true");
    expect(btn.getAttribute("aria-busy")).toBe("true");
    expect(btn.textContent).toBe("删除中…");
    await d.click(btn);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("焦点：后果里有链接时，打开仍落在「取消」上（不落到链接，回车不会去点链接）", async () => {
    await openFromButton(
      <Ask
        consequence={
          <>
            删除后找不回来，
            <a href="https://example.com/help" id="detail-link">
              看说明
            </a>
            。
          </>
        }
      />,
    );
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "取消" }));
  });

  it("busy 来回翻转时焦点留在「取消」上，不掉出弹窗（确认失败留在弹窗里重试的那条路）", async () => {
    const r = render(<Ask />);
    await d.settle();
    act(() => opener().focus());
    await d.click(opener());
    await wait(30);
    const cancel = screen.getByRole("button", { name: "取消" });
    expect(document.activeElement).toBe(cancel);
    for (const busy of [true, false]) {
      r.rerender(<Ask busy={busy} />);
      await wait(30);
      expect(document.activeElement).toBe(cancel);
      expect(alertdialog()?.contains(document.activeElement)).toBe(true);
    }
  });

  it("进行中不能关：点取消、在取消上按回车 / 空格、Esc 都不关", async () => {
    const log = vi.fn();
    await openFromButton(<Ask busy log={log} />);
    expect(screen.getByRole("button", { name: "取消" }).getAttribute("aria-disabled")).toBe("true");
    await d.click(screen.getByRole("button", { name: "取消" }));
    act(() => screen.getByRole("button", { name: "取消" }).focus());
    await d.keys("Enter");
    await d.keys(" ");
    await d.keys("Escape");
    await wait(30);
    expect(log).not.toHaveBeenCalledWith(false);
    expect(alertdialog()).toBeTruthy();
  });

  it("输入法组字中：Esc 归输入法，不关", async () => {
    const log = vi.fn();
    await openFromButton(<Ask log={log} />);
    const cancel = screen.getByRole("button", { name: "取消" });
    fireEvent.keyDown(cancel, { key: "Escape", keyCode: 229, isComposing: true });
    expect(log).not.toHaveBeenCalledWith(false);
    fireEvent.keyDown(cancel, { key: "Escape" });
    expect(log).toHaveBeenCalledWith(false);
  });
});
