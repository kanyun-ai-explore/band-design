// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CopyButton } from "./CopyButton";

afterEach(cleanup);

describe("CopyButton", () => {
  it("writes text to clipboard and announces copied state", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    const onCopied = vi.fn();

    render(<CopyButton value="pnpm test" label="复制命令" onCopied={onCopied} />);
    fireEvent.click(screen.getByRole("button", { name: "复制命令" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith("pnpm test"));
    expect(onCopied).toHaveBeenCalledWith("pnpm test");
    expect(screen.getByRole("status").textContent).toBe("已复制");
  });

  it("supports lazy value getter and icon-only mode", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<CopyButton value={() => "lazy-token"} ariaLabel="复制令牌" />);
    fireEvent.click(screen.getByRole("button", { name: "复制令牌" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith("lazy-token"));
  });
});
