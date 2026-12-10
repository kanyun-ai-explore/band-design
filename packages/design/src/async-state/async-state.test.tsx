// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AsyncState } from "./AsyncState";

afterEach(cleanup);

describe("AsyncState", () => {
  it("renders loading, empty, error with retry, and ready states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(<AsyncState status="loading" loadingLabel="正在读取记录" />);
    expect(screen.getByText("正在读取记录")).toBeTruthy();

    rerender(
      <AsyncState status="empty" emptyTitle="尚无评审记录" emptyDescription="发起一次评审后会出现在这里。" />,
    );
    expect(screen.getByText("尚无评审记录")).toBeTruthy();

    rerender(<AsyncState status="error" errorMessage="无法获取数据" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(
      <AsyncState status="ready">
        <div>已加载正文</div>
      </AsyncState>,
    );
    expect(screen.getByText("已加载正文")).toBeTruthy();
  });
});
