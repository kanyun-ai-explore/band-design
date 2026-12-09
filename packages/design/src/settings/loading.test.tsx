// @vitest-environment jsdom
/** SettingsLoading：延迟 200ms 后才画表单形骨架，读屏文字始终在。 */
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SettingsLoading } from "./kit";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("前 200ms 没有骨架条；之后画三行标签 + 输入，读屏文字不变", () => {
  const { container } = render(<SettingsLoading text="正在读取成员…" />);
  // 延迟期只占位（`.band-skel-hold`，看不见），画出来的条一根也没有
  expect(
    [...container.querySelectorAll(".band-skel")].filter((el) => !el.closest(".band-skel-hold")),
  ).toHaveLength(0);
  act(() => {
    vi.advanceTimersByTime(200);
  });
  expect(container.querySelectorAll(".band-sf-load-row")).toHaveLength(3);
  expect(container.querySelector(".sr-only")?.textContent).toBe("正在读取成员…");
  expect(container.querySelector(".tuning")).toBeNull();
});
