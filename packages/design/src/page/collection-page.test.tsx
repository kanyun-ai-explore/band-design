// @vitest-environment jsdom
/**
 * CollectionPage：面包屑行永远在（顶层空着、下一层放面包屑）、工具栏左右两边、透传主区属性。
 * 留白与分档在真浏览器里看（设计站与截图门禁），这里只测结构。
 */
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CollectionPage } from "./CollectionPage";

afterEach(cleanup);

describe("CollectionPage", () => {
  it("顶层：留空的面包屑行，标题、主动作；工具栏左边范围、右边搜索", () => {
    const { container } = render(
      <CollectionPage
        title="产物"
        desc="说明"
        actions={<button type="button">上传</button>}
        toolbar={<span>范围</span>}
        search={<input aria-label="搜索" />}
        filter={{ count: 2, open: false, onOpen: () => {} }}
        view={{ value: "grid", onChange: () => {} }}
        data-view="grid"
      >
        <p>内容</p>
      </CollectionPage>,
    );
    const main = screen.getByRole("main");
    expect(main.getAttribute("data-view")).toBe("grid");
    expect(container.querySelector(".band-apphead-crumbrow")?.childElementCount).toBe(0);
    expect(screen.getByRole("heading", { level: 1, name: "产物" })).toBeTruthy();
    const bar = container.querySelector(".band-collection-bar");
    expect(bar?.firstElementChild?.textContent).toBe("范围");
    // 右边一排顺序由本件定死：（手机档的收拢图标）→ 搜索 → 筛选 → 显示方式（网格在前、列表在后）
    const end = bar?.querySelector(".band-collection-end");
    expect(
      [...(end?.children ?? [])].map((c) =>
        c.className.split(" ").find((n) => n.startsWith("band-")),
      ),
    ).toEqual(["band-collection-findbtn", "band-collection-find", "band-seg"]);
    const find = end?.querySelector(".band-collection-find");
    expect([...(find?.children ?? [])].map((c) => c.tagName)).toEqual(["INPUT", "SPAN", "BUTTON"]);
    expect(screen.getByRole("button", { name: "筛选 · 2" })).toBeTruthy();
    expect(
      [...(end?.querySelectorAll('[role="radio"]') ?? [])].map(
        (r) => r.getAttribute("aria-label") ?? r.textContent,
      ),
    ).toEqual(["网格", "列表"]);
    // 页头 → 工具栏 → 内容，依次排在主区里
    expect([...main.children].map((c) => c.className || c.tagName)).toEqual([
      "band-apphead",
      "band-collection-bar",
      "P",
    ]);
  });

  it("下一层：同一行放面包屑，段可以带图标", () => {
    const { container } = render(
      <CollectionPage
        title="Context"
        crumbs={[
          { label: "视频工坊", icon: <svg data-testid="ws" /> },
          { label: "春季招生", href: "/p" },
        ]}
      />,
    );
    const row = container.querySelector(".band-apphead-crumbrow");
    expect(row?.querySelector("nav")).not.toBeNull();
    expect(screen.getByTestId("ws").closest("li")?.textContent).toBe("视频工坊");
    expect(row?.querySelector("nav a")?.getAttribute("href")).toBe("/p");
    // 没给工具栏就不画空栏
    expect(container.querySelector(".band-collection-bar")).toBeNull();
  });

  it("bare：不画页头、不出 main 地标，只画工具栏与内容", () => {
    const { container } = render(
      <CollectionPage bare toolbar={<span>范围</span>} data-view="grid">
        <p>内容</p>
      </CollectionPage>,
    );
    expect(container.querySelector(".band-apphead")).toBeNull();
    expect(screen.queryByRole("main")).toBeNull();
    const root = container.querySelector(".band-collection-main");
    expect(root?.classList.contains("is-bare")).toBe(true);
    expect(root?.getAttribute("data-view")).toBe("grid");
    expect(container.querySelector(".band-collection-bar")?.textContent).toBe("范围");
    expect(screen.getByText("内容")).toBeTruthy();
  });

  it("批量条：给了 toolbarLabel 才是 toolbar，右边一排不画", () => {
    render(
      <CollectionPage
        title="T"
        toolbar={<b>已选 2 份</b>}
        toolbarLabel="已选的操作"
        view={{ value: "grid", onChange: () => {} }}
      />,
    );
    expect(screen.getByRole("toolbar", { name: "已选的操作" })).toBeTruthy();
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  it("手机档的搜索图标点开后展开搜索与筛选、焦点进搜索框，焦点离开且没字时收回；有字时一直展开", () => {
    const { container, rerender } = render(
      <CollectionPage
        title="产物"
        search={<input aria-label="搜索" />}
        filter={{ count: 0, open: false, onOpen: () => {} }}
      />,
    );
    const bar = container.querySelector(".band-collection-bar");
    const btn = screen.getByRole("button", { name: "搜索和筛选" });
    expect(bar?.classList.contains("is-searching")).toBe(false);
    act(() => btn.click());
    expect(bar?.classList.contains("is-searching")).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "搜索" }));
    act(() => (document.activeElement as HTMLElement).blur());
    expect(bar?.classList.contains("is-searching")).toBe(false);
    rerender(
      <CollectionPage
        title="产物"
        search={<input aria-label="搜索" />}
        searchActive
        filter={{ count: 1, open: false, onOpen: () => {} }}
      />,
    );
    expect(bar?.classList.contains("is-searching")).toBe(true);
    expect(screen.getByRole("button", { name: "搜索和筛选（已筛 1 项）" })).toBeTruthy();
  });
});
