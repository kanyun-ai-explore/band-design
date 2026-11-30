import { getByRole, queryByRole } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { ErrorNote } from "band-design";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, rerender, unmountAll } from "./react";

afterEach(unmountAll);

describe("error-note 行为", () => {
  it("不给 retry：只写原因，没有按钮", () => {
    const box = render(<ErrorNote>没发出去：不是这个项目的成员</ErrorNote>);
    expect(box.textContent).toBe("没发出去：不是这个项目的成员");
    expect(box.querySelector("button")).toBeNull();
    expect(queryByRole(box, "alert")).toBeNull();
  });

  it("给 retry：整行是 alert，后面跟「重试」按钮", () => {
    const box = render(<ErrorNote retry={() => {}}>产物列表没取到：网络断了</ErrorNote>);
    const alert = getByRole(box, "alert");
    expect(alert.textContent).toContain("产物列表没取到：网络断了");
    expect(getByRole(alert, "button", { name: "重试" })).toBeTruthy();
  });

  it("点「重试」：调一次 retry", async () => {
    const retry = vi.fn();
    const box = render(<ErrorNote retry={retry}>没取到</ErrorNote>);
    await userEvent.setup().click(getByRole(box, "button", { name: "重试" }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(getByRole(box, "alert").textContent).toContain("没取到");
  });

  it("键盘：Tab 聚焦「重试」，Enter 与空格各触发一次", async () => {
    const retry = vi.fn();
    const box = render(<ErrorNote retry={retry}>没取到</ErrorNote>);
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(getByRole(box, "button", { name: "重试" }));
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(retry).toHaveBeenCalledTimes(2);
  });

  it("没有内容：什么也不渲染，带不带 retry 都一样", () => {
    for (const empty of [null, undefined, "", false] as const) {
      const a = render(<ErrorNote>{empty}</ErrorNote>);
      const b = render(<ErrorNote retry={() => {}}>{empty}</ErrorNote>);
      expect(a.innerHTML).toBe("");
      expect(b.innerHTML).toBe("");
    }
  });

  it("放进表单：点「重试」不提交表单", async () => {
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    const box = render(
      <form onSubmit={onSubmit as never}>
        <ErrorNote retry={() => {}}>没取到</ErrorNote>
      </form>,
    );
    await userEvent.setup().click(getByRole(box, "button", { name: "重试" }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("原因变了：换文字，不叠加", () => {
    const box = render(<ErrorNote retry={() => {}}>网络断了</ErrorNote>);
    rerender(box, <ErrorNote retry={() => {}}>没有权限</ErrorNote>);
    expect(box.querySelectorAll('[role="alert"]').length).toBe(1);
    expect(getByRole(box, "alert").textContent).toContain("没有权限");
    expect(box.textContent).not.toContain("网络断了");
  });
});
