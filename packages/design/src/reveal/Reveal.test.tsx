// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Reveal } from "./Reveal";

afterEach(cleanup);

/** jsdom 没有 inert 的反射属性，看元素上的属性值 */
const inertOf = (el: Element) => el.closest(".band-reveal-in")?.hasAttribute("inert");

describe("Reveal", () => {
  it("收起：内容 inert，不进 Tab 顺序、读屏不念", () => {
    render(
      <Reveal open={false}>
        <button type="button">去批准</button>
      </Reveal>,
    );
    expect(inertOf(screen.getByText("去批准"))).toBe(true);
  });

  it("展开：去掉 inert，带 is-open 走高度过渡", () => {
    const { container } = render(
      <Reveal open id="who">
        <button type="button">去批准</button>
      </Reveal>,
    );
    expect(inertOf(screen.getByText("去批准"))).toBe(false);
    const root = container.querySelector("#who");
    expect(root?.classList.contains("is-open")).toBe(true);
  });
});

describe("Reveal 焦点与裁切", () => {
  it("收起时焦点在里面：交回 aria-controls 指着它的触发器", () => {
    const { rerender } = render(
      <>
        <button type="button" aria-controls="pick">
          指定的人
        </button>
        <Reveal open id="pick">
          <input aria-label="加人" />
        </Reveal>
      </>,
    );
    act(() => screen.getByLabelText("加人").focus());
    rerender(
      <>
        <button type="button" aria-controls="pick">
          指定的人
        </button>
        <Reveal open={false} id="pick">
          <input aria-label="加人" />
        </Reveal>
      </>,
    );
    expect(document.activeElement).toBe(screen.getByText("指定的人"));
  });

  it("一开始就展开（没有动画要走）：停稳，不裁切", () => {
    const { container } = render(
      <Reveal open>
        <span>x</span>
      </Reveal>,
    );
    expect(container.querySelector(".band-reveal")?.classList.contains("is-settled")).toBe(true);
  });
});

describe("Reveal 没有 aria-controls 时", () => {
  it("收起：焦点回到展开时的那个元素", () => {
    function Harness({ open }: { open: boolean }) {
      return (
        <>
          <button type="button">开关</button>
          <Reveal open={open}>
            <input aria-label="里面" />
          </Reveal>
        </>
      );
    }
    const { rerender } = render(<Harness open={false} />);
    act(() => screen.getByText("开关").focus());
    rerender(<Harness open />);
    act(() => screen.getByLabelText("里面").focus());
    rerender(<Harness open={false} />);
    expect(document.activeElement).toBe(screen.getByText("开关"));
  });
});

describe("Reveal 焦点兜底", () => {
  it("一开始就展开、没有触发器：收起时 Reveal 自己接住焦点，不丢到 body", () => {
    const { rerender } = render(
      <Reveal open id="solo">
        <input aria-label="人选" />
      </Reveal>,
    );
    act(() => screen.getByLabelText("人选").focus());
    rerender(
      <Reveal open={false} id="solo">
        <input aria-label="人选" />
      </Reveal>,
    );
    expect(document.activeElement?.id).toBe("solo");
  });
});
