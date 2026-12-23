import instrumentIndex from "@kanyun-ai-infra/band-tokens/assets/instruments/index.json";
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MemberView } from "./types";
import {
  Avatar,
  ErrorNote,
  INSTRUMENTS,
  WorkshopEmblem,
  WorkshopIcon,
  avatarInitial,
  avatarTone,
  instrumentOf,
  memberOrder,
} from "./ui";

afterEach(cleanup);

describe("Avatar", () => {
  it("人：名字首字（中文取姓、拉丁大写），底色按 id 固定在五种之一", () => {
    expect(avatarInitial("王敏")).toBe("王");
    expect(avatarInitial("  alex")).toBe("A");
    expect(avatarInitial("")).toBe("?");
    // 大写后变成两个字母的（ß → SS）不改，圈里只放一个字
    expect(avatarInitial("ßen")).toBe("ß");
    const tones = ["zhou", "li", "chen", "wang", "alex", "u_1", "u_2"].map((id) => avatarTone(id));
    for (const t of tones) expect(t >= 1 && t <= 5).toBe(true);
    expect(avatarTone("zhou")).toBe(avatarTone("zhou"));
    expect(new Set(tones).size).toBeGreaterThan(1);
  });

  it("给了项目成员顺序：五人以内底色互不相同，Agent 不占位；不在里面的按 id 取", () => {
    const members: MemberView[] = [
      { actor: { kind: "human", id: "wang" }, displayName: "王敏", roles: [] },
      { actor: { kind: "agent", id: "rondo" }, displayName: "Rondo", roles: [] },
      { actor: { kind: "human", id: "chen" }, displayName: "陈静", roles: [] },
      { actor: { kind: "human", id: "zhou" }, displayName: "周航", roles: [] },
    ];
    const order = memberOrder(members);
    expect(order).toEqual(["wang", "chen", "zhou"]);
    expect(order.map((id) => avatarTone(id, order))).toEqual([1, 2, 3]);
    expect(avatarTone("stranger", order)).toBe(avatarTone("stranger"));
  });

  it("单独出现时读出名字；旁边写了名字时读屏跳过", () => {
    render(<Avatar id="zhou" name="周航" />);
    const img = screen.getByRole("img", { name: "周航" });
    expect(img.textContent).toBe("周");
    expect(img.getAttribute("style")).toContain(`var(--av${avatarTone("zhou")})`);
    cleanup();
    const { container } = render(<Avatar id="zhou" name="周航" decorative />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector(".av")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("Agent 是蓝色符头，不写字、不带人的底色", () => {
    const { container } = render(<Avatar id="rondo" name="Rondo" agent />);
    const av = container.querySelector(".av");
    expect(av?.classList.contains("bot")).toBe(true);
    expect(av?.querySelector("svg ellipse")).not.toBeNull();
    expect(av?.getAttribute("style")).toBeNull();
    expect(av?.textContent).toBe("");
  });
});

describe("instrumentOf", () => {
  it("Rondo 不拿乐器；同一个名字在不同顺序的同伴里结果一样", () => {
    expect(instrumentOf("rondo", ["tool-dev"])).toBeUndefined();
    expect(instrumentOf("Rondo", [])).toBeUndefined();
    const a = instrumentOf("tool-dev", ["storyboard", "narrator"]);
    expect(a).toBe(instrumentOf("tool-dev", ["narrator", "storyboard", "rondo"]));
    expect(INSTRUMENTS).toContain(a);
  });

  it("乐器顺序就是 tokens index.json 的顺序（取模结果依赖它）", () => {
    expect([...INSTRUMENTS]).toEqual(instrumentIndex.map((i: { id: string }) => i.id));
  });

  it("同一个工坊里不撞：六个以内各拿一件", () => {
    const peers = ["a", "b", "c", "d", "e", "f"];
    const got = peers.map((n) => instrumentOf(n, peers));
    expect(new Set(got).size).toBe(6);
  });

  it("Avatar 传了乐器就画乐器，不画符头；读屏只念名字", () => {
    render(<Avatar id="tool-dev" name="tool-dev" agent instrument="violin" />);
    const av = screen.getByRole("img", { name: "tool-dev" });
    expect(av.querySelector(".band-plugin-react-instrument")).not.toBeNull();
    expect(av.querySelector("svg")).toBeNull();
  });
});

describe("WorkshopIcon / WorkshopEmblem", () => {
  const srcOf = (el: HTMLElement) => el.querySelector("img")?.getAttribute("src");

  it("小图标画简版；大卡 48px 及以上画带英文名的完整版，以下回到简版", () => {
    const small = render(<WorkshopIcon icon="genre:jazz" size={64} tile />).container;
    const big = render(<WorkshopEmblem icon="genre:jazz" size={48} />).container;
    const mid = render(<WorkshopEmblem icon="genre:jazz" size={40} />).container;
    expect(srcOf(big)).toBeTruthy();
    expect(srcOf(big)).not.toBe(srcOf(small));
    expect(srcOf(mid)).toBe(srcOf(small));
    expect(big.querySelector(".band-plugin-react-wstile.is-large")).not.toBeNull();
  });

  it("认不出的 icon 画标志简版", () => {
    const { container } = render(<WorkshopEmblem icon="genre:nope" size={48} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("同源图片地址与页面预览画成图片，任何尺寸都是同一张", () => {
    for (const icon of ["/api/icon/a.png", "blob:http://x/1", "data:image/png;base64,AA"]) {
      expect(srcOf(render(<WorkshopIcon icon={icon} size={14} />).container)).toBe(icon);
      expect(srcOf(render(<WorkshopEmblem icon={icon} size={64} />).container)).toBe(icon);
    }
  });

  it("外站与换主机的写法不画图片，退回标志", () => {
    for (const icon of [
      "https://x.test/a.png",
      "//x.test/a.png",
      "/\\x.test/a.png",
      "/\t/x.test/a.png",
      "/\n\\x.test/a.png",
      "./a.png",
    ])
      expect(srcOf(render(<WorkshopIcon icon={icon} />).container)).toBeUndefined();
  });

  it("图片加载失败退回标志；换了地址重新试", () => {
    const { container, rerender } = render(<WorkshopEmblem icon="/a.png" />);
    fireEvent.error(container.querySelector("img") as HTMLImageElement);
    expect(container.querySelector("svg")).not.toBeNull();
    rerender(<WorkshopEmblem icon="/b.png" />);
    expect(srcOf(container)).toBe("/b.png");
  });
});

describe("ErrorNote", () => {
  it("操作失败：只有一行提示，不是 alert（由调用方决定怎么报）", () => {
    render(<ErrorNote>没发出去：配额用完了</ErrorNote>);
    expect(screen.getByText("没发出去：配额用完了").className).toBe("band-plugin-react-error");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("读失败（给了 retry）：提示和「重试」在同一个 alert 里，点了调 retry", () => {
    const retry = vi.fn();
    render(<ErrorNote retry={retry}>记忆没取到：网络断了</ErrorNote>);
    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(1);
    const alert = alerts[0] as HTMLElement;
    expect(alert.querySelector(".band-plugin-react-error")?.textContent).toBe(
      "记忆没取到：网络断了",
    );
    const button = screen.getByRole("button", { name: "重试" });
    expect(alert.contains(button)).toBe(true);
    fireEvent.click(button);
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("没有内容时什么也不画，给了 retry 也一样", () => {
    const { container } = render(<ErrorNote retry={() => {}}>{null}</ErrorNote>);
    expect(container.innerHTML).toBe("");
  });
});
