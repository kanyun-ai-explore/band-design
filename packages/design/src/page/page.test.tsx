// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppHeader } from "./AppHeader";
import { NoticeStack } from "./NoticeStack";

afterEach(cleanup);

const inertOf = (el: Element) => el.closest(".band-reveal-in")?.hasAttribute("inert");

describe("AppHeader", () => {
  it("顶层页：只有标题、说明与动作，没有面包屑", () => {
    render(
      <AppHeader title="工坊" desc="团队的做法" actions={<button type="button">新建</button>} />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "工坊" })).toBeTruthy();
    expect(screen.getByText("团队的做法")).toBeTruthy();
    expect(screen.getByRole("button", { name: "新建" })).toBeTruthy();
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("keepCrumbRow：顶层也留面包屑那一行（空着，lead 放进去），不画导航", () => {
    const { container } = render(
      <AppHeader title="产物" keepCrumbRow lead={<button type="button">打开侧栏</button>} />,
    );
    const row = container.querySelector(".band-apphead-crumbrow");
    expect(row).not.toBeNull();
    expect(row?.querySelector("button")?.textContent).toBe("打开侧栏");
    expect(container.querySelector(".band-apphead-row button")).toBeNull();
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("第二层：面包屑从根到父、当前页 aria-current，另有回上一层", () => {
    const onClick = vi.fn();
    render(
      <AppHeader
        title="Context"
        crumbs={[
          { label: "项目", href: "/p" },
          { label: "发布会", onClick },
        ]}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "位置" });
    const items = nav.querySelectorAll("li");
    expect(items).toHaveLength(3);
    expect(nav.querySelector("a")?.getAttribute("href")).toBe("/p");
    expect(nav.querySelector('[aria-current="page"]')?.textContent).toBe("Context");
    const back = document.querySelector(".band-apphead-back");
    expect(back?.textContent).toBe("发布会");
    fireEvent.click(back as Element);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("crumbTitle：面包屑末段用纯文字，标题里的链接只在标题里", () => {
    render(
      <AppHeader
        title={<a href="/w/x/p">发布会</a>}
        crumbTitle="发布会"
        crumbs={[{ label: "产物", href: "/artifacts" }]}
      />,
    );
    const current = screen
      .getByRole("navigation", { name: "位置" })
      .querySelector('[aria-current="page"]');
    expect(current?.textContent).toBe("发布会");
    expect(current?.querySelector("a")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 }).querySelector("a")?.getAttribute("href")).toBe(
      "/w/x/p",
    );
  });
});

describe("NoticeStack", () => {
  const items = [
    { id: "a", text: "两份待你批准", action: { label: "去批准", onClick: vi.fn() } },
    { id: "b", text: "插件加载失败", note: "只有管理员看得到" },
  ];

  it("没有条目不渲染", () => {
    const { container } = render(<NoticeStack items={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("收起：开关 aria-expanded=false、指着列表，列表 inert；缺省摘要列出各条", () => {
    render(<NoticeStack items={items} />);
    const bar = screen.getByRole("button", { expanded: false });
    expect(bar.textContent).toContain("2 条提醒：两份待你批准 · 插件加载失败");
    const list = document.getElementById(bar.getAttribute("aria-controls") ?? "");
    expect(list).toBeTruthy();
    expect(inertOf(screen.getByRole("button", { name: "去批准", hidden: true }))).toBe(true);
  });

  it("点开：展开、动作可点，受控时回报 onOpenChange", () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <NoticeStack items={items} open={false} onOpenChange={onOpenChange} />,
    );
    fireEvent.click(screen.getByRole("button", { expanded: false }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    rerender(<NoticeStack items={items} open onOpenChange={onOpenChange} />);
    expect(screen.getByRole("button", { expanded: true })).toBeTruthy();
    const act1 = screen.getByRole("button", { name: "去批准" });
    expect(inertOf(act1)).toBe(false);
    act(() => act1.click());
    expect(items[0]?.action?.onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByText("只有管理员看得到")).toBeTruthy();
  });

  it("非受控：自己记展开", () => {
    render(<NoticeStack items={items} summary="有事" />);
    fireEvent.click(screen.getByRole("button", { name: /有事/ }));
    expect(screen.getByRole("button", { expanded: true })).toBeTruthy();
  });
});

describe("AppHeader 面包屑细节", () => {
  it("修饰键点链接不调 onClick（留给浏览器开新标签）；没有地址和动作的层级不是按钮", () => {
    const onClick = vi.fn();
    render(
      <AppHeader
        title="设置"
        crumbs={[{ label: "根", href: "/", onClick }, { label: "纯文字" }]}
      />,
    );
    const link = screen.getByRole("navigation").querySelector("a") as HTMLAnchorElement;
    fireEvent.click(link, { metaKey: true });
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "纯文字" })).toBeNull();
  });
});
