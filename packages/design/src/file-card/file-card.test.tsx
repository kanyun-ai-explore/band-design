// @vitest-environment jsdom
/**
 * FileCard / FolderCard：读屏名、链接与按钮两种打开方式、修饰键放行、文档 / 图片 / 表格三种纸面、文件夹前一张纸。
 * 外形与动效在真浏览器里看（设计站与截图门禁），这里只测结构与行为。
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FileCard, FolderCard } from "./FileCard";

afterEach(cleanup);

describe("FileCard", () => {
  it("给了 href 是链接，读屏名是名称、元信息、状态；纸面内容不重复读", () => {
    render(
      <FileCard
        name="海报文案"
        meta="Rondo · 11-22 21:40"
        href="/w/a/p/x"
        state={{ label: "待评审", tone: "warn" }}
        body={<h1>新学期</h1>}
      />,
    );
    const link = screen.getByRole("link", { name: "海报文案，Rondo · 11-22 21:40，待评审" });
    expect(link.getAttribute("href")).toBe("/w/a/p/x");
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("主键点击交给 onOpen，带修饰键的点击放给浏览器（新标签打开）", () => {
    const onOpen = vi.fn();
    render(<FileCard name="A" meta="m" href="/a" onOpen={onOpen} />);
    const link = screen.getByRole("link", { name: "A，m" });
    fireEvent.click(link, { button: 0, metaKey: true });
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(link, { button: 0 });
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it.each([["metaKey"], ["ctrlKey"], ["shiftKey"], ["altKey"]] as const)(
    "链接上带 %s 的点击放给浏览器，不调 onOpen",
    (key) => {
      const onOpen = vi.fn();
      render(<FileCard name="A" meta="m" href="/a" onOpen={onOpen} />);
      fireEvent.click(screen.getByRole("link", { name: "A，m" }), { button: 0, [key]: true });
      expect(onOpen).not.toHaveBeenCalled();
    },
  );

  it("没有 href 时是按钮", () => {
    const onOpen = vi.fn();
    render(<FileCard name="B" meta="m" onOpen={onOpen} />);
    fireEvent.click(screen.getByRole("button", { name: "B，m" }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("就地展开的按钮带 aria-expanded；不给就不带", () => {
    const { rerender } = render(<FileCard name="B" meta="m" onOpen={() => {}} expanded={false} />);
    expect(screen.getByRole("button").getAttribute("aria-expanded")).toBe("false");
    rerender(<FileCard name="B" meta="m" onOpen={() => {}} expanded />);
    expect(screen.getByRole("button").getAttribute("aria-expanded")).toBe("true");
    rerender(<FileCard name="B" meta="m" onOpen={() => {}} />);
    expect(screen.getByRole("button").hasAttribute("aria-expanded")).toBe(false);
  });

  it("文档：标题在纸顶、谁 · 时间在纸底；没给正文画表格骨架", () => {
    const { container, rerender } = render(
      <FileCard name="C" meta="林夏 · 11-20" onOpen={() => {}} />,
    );
    expect(container.querySelector(".band-fc-page-t")?.textContent).toBe("C");
    expect(container.querySelector(".band-fc-page-meta")?.textContent).toBe("林夏 · 11-20");
    expect(container.querySelectorAll(".band-fc-grid i")).toHaveLength(30);
    rerender(<FileCard name="C" meta="m" body={<span>正文</span>} onOpen={() => {}} />);
    expect(container.querySelector(".band-fc-page-b")?.textContent).toBe("正文");
    expect(container.querySelector(".band-fc-grid")).toBeNull();
  });

  it("图片：满铺，名称写在压暗带上，不画纸顶标题", () => {
    const { container } = render(
      <FileCard
        name="参考图集"
        meta="Rondo · 11-20"
        image={<img alt="" src="x.png" />}
        onOpen={() => {}}
      />,
    );
    expect(container.querySelector(".band-fc-page-t")).toBeNull();
    expect(container.querySelector(".band-fc-art-cap b")?.textContent).toBe("参考图集");
  });

  it("状态签按色调给类；选中时卡片带 is-picked", () => {
    const { container } = render(
      <FileCard
        name="D"
        meta="m"
        state={{ label: "已批准", tone: "ok" }}
        picked
        onOpen={() => {}}
      />,
    );
    expect(container.querySelector(".band-fc-state.is-ok")?.textContent).toBe("已批准");
    expect(container.querySelector(".band-fc.is-picked")).not.toBeNull();
    // 选中不只靠颜色：读屏名里也说
    expect(screen.getByRole("button", { name: "D，m，已批准，已选" })).toBeTruthy();
  });

  it("类型签画在纸左上角、读屏名里跟在名称后面；图片上用压暗底；没给就不画", () => {
    const { container, rerender } = render(
      <FileCard name="品牌规范.pdf" meta="李想 · 3 天前" badge="PDF" onOpen={() => {}} />,
    );
    expect(container.querySelector(".band-fc-badge")?.textContent).toBe("PDF");
    expect(container.querySelector(".band-fc-sheet.has-badge")).not.toBeNull();
    expect(screen.getByRole("button", { name: "品牌规范.pdf，PDF，李想 · 3 天前" })).toBeTruthy();
    rerender(
      <FileCard
        name="海报"
        meta="m"
        badge="图片"
        image={<img alt="" src="x.png" />}
        onOpen={() => {}}
      />,
    );
    expect(container.querySelector(".band-fc-badge.on-art")).not.toBeNull();
    rerender(<FileCard name="海报" meta="m" onOpen={() => {}} />);
    expect(container.querySelector(".band-fc-badge")).toBeNull();
  });

  it("没有 href 也没有 onOpen：静态预览，不是可聚焦的按钮", () => {
    render(<FileCard name="F" meta="m" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("img", { name: "F，m" })).toBeTruthy();
  });
});

describe("FolderCard", () => {
  it("读屏名带「文件夹」；三张纸，前一张写最新一份的标题与正文", () => {
    const { container } = render(
      <FolderCard
        name="春季读书会海报"
        meta="4 份 · 文案 · 待评审"
        frontTitle="海报文案"
        frontBody={<span>正文</span>}
        href="/w/a/p/context"
      />,
    );
    expect(
      screen.getByRole("link", { name: "文件夹 春季读书会海报，4 份 · 文案 · 待评审" }),
    ).toBeTruthy();
    expect(container.querySelectorAll(".band-fc-fpaper")).toHaveLength(3);
    expect(container.querySelector(".band-fc-fpaper.is-p1 .band-fc-fpaper-t")?.textContent).toBe(
      "海报文案",
    );
    expect(container.querySelector(".band-fc-fpaper.is-p1 .band-fc-page-b")?.textContent).toBe(
      "正文",
    );
  });

  it("只给 onOpen 是按钮；什么都不给是静态预览", () => {
    const onOpen = vi.fn();
    const { rerender } = render(<FolderCard name="G" meta="m" onOpen={onOpen} />);
    fireEvent.click(screen.getByRole("button", { name: "文件夹 G，m" }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    rerender(<FolderCard name="G" meta="m" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("img", { name: "文件夹 G，m" })).toBeTruthy();
  });

  it("给了画面就盖在前一张纸上，下面仍留标题作退路；后两张不画", () => {
    const { container } = render(
      <FolderCard
        name="秋游"
        meta="1 份"
        frontTitle="集合须知页"
        frontArt={<img alt="" src="data:," />}
        onOpen={() => {}}
      />,
    );
    const art = container.querySelectorAll(".band-fc-fpaper-art");
    expect(art).toHaveLength(1);
    expect(art[0]?.closest(".band-fc-fpaper")?.classList.contains("is-p1")).toBe(true);
    expect(art[0]?.querySelector("img")).toBeTruthy();
    expect(container.querySelector(".band-fc-fpaper-t")?.textContent).toBe("集合须知页");
  });

  it("没给前一张的标题时用文件夹名", () => {
    const { container } = render(<FolderCard name="E" meta="m" onOpen={() => {}} />);
    expect(container.querySelector(".band-fc-fpaper-t")?.textContent).toBe("E");
  });
});
