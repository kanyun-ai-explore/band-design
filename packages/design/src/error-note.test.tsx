// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ErrorNote, subscribeErrorNotes } from "./ui";

afterEach(cleanup);

it("给了 report 才有「反馈这个问题」，点了交出按钮位置", () => {
  const report = vi.fn();
  const view = render(<ErrorNote>读不出来</ErrorNote>);
  expect(screen.queryByRole("button")).toBeNull();
  view.rerender(<ErrorNote report={report}>读不出来</ErrorNote>);
  fireEvent.click(screen.getByRole("button", { name: "反馈这个问题" }));
  expect(report).toHaveBeenCalledTimes(1);
});

it("出现时通知订阅者一次且不带内容；空内容不通知", () => {
  const seen = vi.fn();
  const stop = subscribeErrorNotes(seen);
  const view = render(<ErrorNote>{null}</ErrorNote>);
  expect(seen).not.toHaveBeenCalled();
  view.rerender(<ErrorNote>服务器出错了</ErrorNote>);
  view.rerender(<ErrorNote>服务器出错了（又一次渲染）</ErrorNote>);
  expect(seen).toHaveBeenCalledTimes(1);
  expect(seen.mock.calls[0]).toEqual([]);
  stop();
});

it("当普通函数调用不抛（viewer-storyboard 这样用）", () => {
  expect(() => ErrorNote({ children: "读取失败", retry: () => {} })).not.toThrow();
});
