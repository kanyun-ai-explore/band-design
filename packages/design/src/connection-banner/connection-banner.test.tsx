// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConnectionBanner } from "./ConnectionBanner";

afterEach(cleanup);

describe("ConnectionBanner", () => {
  it("uses status role when connected and shows latency", () => {
    render(<ConnectionBanner state="connected" target="本地 Daemon" latency="18ms" />);
    const el = screen.getByRole("status");
    expect(el.textContent).toContain("本地 Daemon");
    expect(el.textContent).toContain("18ms");
  });

  it("uses alert role on offline / auth-expired and triggers action", () => {
    const onRetry = vi.fn();
    render(
      <ConnectionBanner
        state="offline"
        target="云端沙盒"
        action={{ label: "立即重连", onClick: onRetry }}
      />,
    );
    expect(screen.getByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "立即重连" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
