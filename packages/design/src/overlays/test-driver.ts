/**
 * 行为用例的「真人输入」：`@ui-sdk/react` 只认可信事件。键盘形态（Tab 之后的焦点才算「键盘焦点」）、点击来源
 * （触屏还是鼠标）、Esc 都按 `event.isTrusted` 判，jsdom 里 `fireEvent` 派发的事件 `isTrusted` 是 false，会被当成
 * 「程序触发」，Tooltip 的键盘焦点、Menu 的方向键因此不响应。`@ui-sdk/core/testing` 的输入助手派发的事件在它内部登记过，
 * 算可信；它只经 `mount()` 对外，所以这里挂一个最小的 button 原语拿它的 `keys` / `click` / `hover`，
 * 它们作用于整个 document（按键发给当前焦点元素），不限于那个原语的标记。
 *
 * 测试专用，不在任何构建入口里。jsdom 缺的 popover / 动画 / 命中测试由 `mount()` 补上（`fillGaps`），
 * 补不了的（`showPopover` 与顶层）见各用例注释。
 */
import { button } from "@ui-sdk/core/button";
import { mount } from "@ui-sdk/core/testing";

export interface Driver {
  /** 一个接一个按键，发给当前焦点元素：`"Tab"`、`"Escape"`、`"ArrowDown"`、`"Shift+Tab"`。 */
  keys: (...names: string[]) => Promise<void>;
  click: (el: Element) => Promise<void>;
  hover: (el: Element) => Promise<void>;
  settle: () => Promise<void>;
  dispose: () => void;
}

export function driver(): Driver {
  const m = mount(button, {}, "<root>driver</root>");
  // 这个按钮只是借来拿输入助手的：藏起来，别进角色查询，也别当 Tab 的落点
  m.root.hidden = true;
  m.root.setAttribute("aria-hidden", "true");
  return {
    keys: m.keys,
    click: (el) => m.click(el as HTMLElement),
    hover: (el) => m.hover(el as HTMLElement),
    settle: m.settle,
    dispose: m.unmount,
  };
}
