// @vitest-environment jsdom
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { When } from "./When";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 1, 16, 20, 30));
});
afterEach(() => vi.useRealTimers());

describe("When", () => {
  it("按离现在多远写，悬停给完整时刻；整分一到自己刷新", () => {
    const iso = new Date(2026, 11, 1, 16, 8).toISOString();
    const { container } = render(<When iso={iso} />);
    const t = container.querySelector("time");
    expect(t?.textContent).toBe("12 分钟前");
    expect(t?.getAttribute("title")).toBe("2026-12-01 16:08");
    expect(t?.getAttribute("datetime")).toBe(iso);
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(t?.textContent).toBe("13 分钟前");
  });
  it("解不出来的时刻不画", () => {
    const { container } = render(<When iso="nope" />);
    expect(container.querySelector("time")).toBeNull();
  });
});
