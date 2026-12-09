// @vitest-environment jsdom
/**
 * ProjectCard：读屏名、题卡（字段名 + 值）、纸底一条、阶段条、项目色稳定。
 * 外形在真浏览器里看（设计站与截图门禁），这里只测结构与行为。
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProjectCard, projectTone } from "./ProjectCard";

afterEach(cleanup);

describe("ProjectCard", () => {
  it("读屏名是项目名、状态、时间、纸底一条与阶段；点开走 onOpen", () => {
    const onOpen = vi.fn();
    const { container } = render(
      <ProjectCard
        id="p1"
        name="年货节主图视频"
        phase="running"
        where="第 2 轮"
        when="4 分钟前"
        live="Rondo 在剪第 2 版"
        stages={[
          { label: "脚本", state: "done" },
          { label: "成片", state: "run" },
        ]}
        onOpen={onOpen}
      />,
    );
    const card = screen.getByRole("button", {
      name: "年货节主图视频，第 2 轮，4 分钟前，Rondo 在剪第 2 版，阶段 脚本、成片",
    });
    expect(container.querySelectorAll(".band-pc-stages i")).toHaveLength(2);
    expect(container.querySelector(".band-score")).toBeNull();
    fireEvent.click(card);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("flow 优先于旧 stages 和状态词，链接一次读出阶段与状态", () => {
    const { container } = render(
      <ProjectCard
        id="p"
        name="项目"
        phase="idle"
        where="进行中"
        href="/p"
        stages={[{ label: "旧步骤", state: "todo" }]}
        flow={{
          stages: [{ label: "制作", state: "wait" }],
          step: 1,
          steps: 1,
          offset: 0,
          now: "review",
        }}
      />,
    );
    expect(container.querySelector(".band-pc-stages")).toBeNull();
    expect(container.querySelector(".band-pc-where")?.textContent).toBe("待评审");
    expect(screen.getByRole("link", { name: "项目，第 1 步，共 1 步：制作，待评审" })).toBeTruthy();
  });

  it("有缩略图时纸面是缩略图，不画题卡", () => {
    const { container } = render(
      <ProjectCard id="p" name="N" phase="done" where="已完成" art={<img alt="" src="x" />} />,
    );
    expect(container.querySelector(".band-fc-art img")).not.toBeNull();
    expect(container.querySelector(".band-pc-brief")).toBeNull();
  });

  it("没有产物时画题卡：每个值前写字段名，链接只露域名", () => {
    const { container } = render(
      <ProjectCard
        id="p"
        name="双十二预热"
        phase="draft"
        where="表单已填"
        brief={{
          title: ["商品", "双十二满减预热"],
          rows: [
            ["要写进去的要点", "活动规则与适用范围"],
            ["时长", "30 秒"],
          ],
          link: ["商品页", "shop.example.com"],
        }}
      />,
    );
    const rows = [...container.querySelectorAll(".band-pc-rows > span")].map((r) => [
      r.querySelector("i")?.textContent,
      r.querySelector("u")?.textContent,
    ]);
    expect(rows).toEqual([
      ["要写进去的要点", "活动规则与适用范围"],
      ["时长", "30 秒"],
      ["商品页", "shop.example.com ↗"],
    ]);
    expect(container.querySelector(".band-pc-k")?.textContent).toBe("商品");
    expect(container.querySelector(".band-pc-mono")?.textContent).toBe("双");
    expect(container.querySelector(".band-pc-sheet-brief")).not.toBeNull();
  });

  it("自由创作的题卡写「你的要求」与开场那句话", () => {
    const { container } = render(
      <ProjectCard
        id="p"
        name="入职指南"
        phase="running"
        where="第一轮"
        prompt={{ text: "写一份第一周入职指南", who: "陈雨 · 2 分钟前" }}
      />,
    );
    expect(container.querySelector(".band-pc-k")?.textContent).toBe("你的要求");
    expect(container.querySelector("q")?.textContent).toBe("写一份第一周入职指南");
  });

  it("失败原因压在纸底，没有脉动点；工坊名画在纸角", () => {
    const { container } = render(
      <ProjectCard
        id="p"
        name="开业海报"
        phase="failed"
        where="失败"
        fail="字体授权检查没过"
        workshop="海报工坊"
        action={<button type="button">重试</button>}
      />,
    );
    expect(container.querySelector(".band-pc-live.is-bad")?.textContent).toBe("字体授权检查没过");
    // 一条放不下时靠文字那一格截成省略号，全文留在 title 里
    expect(container.querySelector(".band-pc-live.is-bad")?.getAttribute("title")).toBe(
      "字体授权检查没过",
    );
    expect(container.querySelector(".band-pc-live.is-bad .band-pc-live-t")?.textContent).toBe(
      "字体授权检查没过",
    );
    expect(container.querySelector(".band-pc-dot")).toBeNull();
    expect(container.querySelector(".band-fc-badge")?.textContent).toBe("海报工坊");
    expect(screen.getByRole("button", { name: "重试" })).toBeTruthy();
  });

  it("项目色按 id 取五色之一，同一个 id 永远同一个", () => {
    expect(projectTone("abc")).toBe(projectTone("abc"));
    const tones = new Set(Array.from({ length: 60 }, (_, i) => projectTone(`proj-${i}`)));
    expect(tones.size).toBe(5);
    const { container } = render(<ProjectCard id="abc" name="N" phase="idle" where="w" />);
    expect(
      container.querySelector<HTMLElement>(".band-fc-sheet")?.style.getPropertyValue("--pc-tone"),
    ).toBe(`var(--av${projectTone("abc")})`);
  });

  it("没有缩略图和题卡时纸面写一句 note，没有首字色块；有题卡时不画 note", () => {
    const a = render(
      <ProjectCard id="n1" name="N" phase="queued" where="排队" note="排队，等前面的建完" />,
    );
    expect(a.container.querySelector(".band-pc-note")?.textContent).toBe("排队，等前面的建完");
    expect(a.container.querySelector(".band-pc-mono")).toBeNull();
    const b = render(
      <ProjectCard
        id="n2"
        name="N"
        phase="queued"
        where="排队"
        note="不画"
        brief={{ title: ["商品", "双十二"] }}
      />,
    );
    expect(b.container.querySelector(".band-pc-note")).toBeNull();
  });
});
