import userEvent from "@testing-library/user-event";
import { WorkshopEmblem } from "band-design";
import { afterEach, describe, expect, it } from "vitest";
import { render, unmountAll } from "./react";

afterEach(unmountAll);

const tile = (box: HTMLElement) => box.firstElementChild as HTMLElement;
const art = (box: HTMLElement) => box.querySelector("img, svg") as Element;

describe("workshop-emblem 行为", () => {
  it("读屏：装饰，对读屏隐藏，不带名字", () => {
    const box = render(<WorkshopEmblem icon="genre:jazz" />);
    expect(tile(box).getAttribute("aria-hidden")).toBe("true");
    expect(box.querySelector("[aria-label], [role]")).toBeNull();
  });

  it("键盘：不可聚焦，Tab 直接略过", async () => {
    const box = render(
      <>
        <WorkshopEmblem icon="genre:jazz" />
        <button type="button">后面</button>
      </>,
    );
    await userEvent.setup().tab();
    expect(document.activeElement?.textContent).toBe("后面");
    expect(box.querySelector("[tabindex]")).toBeNull();
  });

  it("48 及以上：画完整版，宽高等于 size", () => {
    const box = render(<WorkshopEmblem icon="genre:jazz" size={64} />);
    const img = art(box);
    expect(img.tagName).toBe("IMG");
    expect(img.getAttribute("width")).toBe("64");
    expect(img.getAttribute("height")).toBe("64");
  });

  it("小于 48：退回简版，不是同一张图", () => {
    const full = art(render(<WorkshopEmblem icon="genre:jazz" size={48} />)).getAttribute("src");
    const small = art(render(<WorkshopEmblem icon="genre:jazz" size={40} />)).getAttribute("src");
    expect(full).toBeTruthy();
    expect(small).toBeTruthy();
    expect(small).not.toBe(full);
  });

  it("认不出的 icon：退回标志，不留空", () => {
    for (const icon of [undefined, "", "band:custom", "genre:nope"]) {
      const box = render(<WorkshopEmblem icon={icon} />);
      expect(art(box)).toBeTruthy();
      expect(art(box).tagName).toBe("svg");
    }
  });

  it("底板：永远画在方底板上", () => {
    for (const size of [24, 48]) {
      const box = render(<WorkshopEmblem icon="genre:jazz" size={size} />);
      expect(tile(box).className).toMatch(/wstile/);
      expect(tile(box).getAttribute("style")).toContain(`${size}px`);
    }
  });
});
