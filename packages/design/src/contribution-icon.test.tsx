// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { resolveContributionIcon } from "./contribution-icon";
import { Icon } from "./icon";

afterEach(cleanup);

it("显示 Lucide 图标，漏写或旧清单带未知名时显示拼图，入口名保持不变", async () => {
  const { rerender } = render(
    <button type="button">
      <Icon icon={resolveContributionIcon("calendar-clock")} />
      定时任务
    </button>,
  );
  const entry = screen.getByRole("button", { name: "定时任务" });
  await waitFor(() => expect(entry.querySelector("svg.lucide-calendar-clock")).not.toBeNull());
  expect(entry.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");

  for (const icon of ["constructor", undefined]) {
    rerender(
      <button type="button">
        <Icon icon={resolveContributionIcon(icon)} />
        定时任务
      </button>,
    );
    expect(screen.getByRole("button", { name: "定时任务" })).toBe(entry);
    expect(entry.querySelector("svg.lucide-puzzle")).not.toBeNull();
    expect(entry.querySelector("svg.lucide-calendar-clock")).toBeNull();
  }
});
