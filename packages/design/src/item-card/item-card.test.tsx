// @vitest-environment jsdom
/**
 * ItemCard：四类动作名、展开收起的读屏状态、已处理一行与撤销、窄栏密度。外形在真浏览器里看（截图门禁）。
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ITEM_KIND_LABEL,
  ItemCard,
  ItemCardActions,
  ItemCardDetail,
  ItemCardList,
} from "./ItemCard";

afterEach(cleanup);

const base = {
  ask: "「制作」第 3 版待批准",
  role: "以老师身份",
  project: "分牛问题",
  stages: [
    { label: "脚本", state: "done" as const },
    { label: "制作", state: "gate" as const },
  ],
  step: "第 2 步，共 3 步",
  when: "12 分钟前",
};

describe("ItemCard", () => {
  it.each(["approve", "question", "confirm", "submit"] as const)("%s 的动作名是 %s", (kind) => {
    render(<ItemCard {...base} kind={kind} open={false} onToggle={() => {}} />);
    expect(screen.getByText(ITEM_KIND_LABEL[kind])).toBeTruthy();
  });

  it("仅传旧 stages 仍画旧条且不改变头部名称；事项投影优先", () => {
    const props = { ...base, kind: "approve" as const, open: false, onToggle: () => {} };
    const { container, rerender } = render(<ItemCard {...props} />);
    expect(container.querySelectorAll('.band-pc-stages[aria-hidden="true"] i')).toHaveLength(2);
    expect(
      screen.getByRole("button", {
        name: "「制作」第 3 版待批准以老师身份分牛问题第 2 步，共 3 步12 分钟前批准",
      }),
    ).toBeTruthy();
    rerender(
      <ItemCard {...props} flow={{ offset: 0, step: 2, steps: 3, stages: [...base.stages] }} />,
    );
    expect(container.querySelector(".band-pc-stages")).toBeNull();
    expect(screen.getByRole("img", { name: /制作，待评审（你可批准）/ })).toBeTruthy();
  });

  it("收起时只有头部；点头部走 onToggle，aria-expanded 跟 open", () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <ItemCard {...base} kind="approve" open={false} onToggle={onToggle}>
        <ItemCardDetail>
          <p>详情</p>
        </ItemCardDetail>
      </ItemCard>,
    );
    const head = screen.getByRole("button", { name: /「制作」第 3 版待批准/ });
    expect(head.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("详情")).toBeNull();
    fireEvent.click(head);
    expect(onToggle).toHaveBeenCalledTimes(1);
    rerender(
      <ItemCard {...base} kind="approve" open onToggle={onToggle}>
        <ItemCardDetail>
          <p>详情</p>
        </ItemCardDetail>
      </ItemCard>,
    );
    expect(head.getAttribute("aria-expanded")).toBe("true");
    expect(head.getAttribute("aria-controls")).toBeTruthy();
    expect(screen.getByText("详情")).toBeTruthy();
  });

  it("展开区有预览时带 has-preview；清单与按钮行照常渲染", () => {
    const { container } = render(
      <ItemCard {...base} kind="approve" open onToggle={() => {}}>
        <ItemCardDetail preview={<img alt="" src="x" />}>
          <ItemCardList items={["改了一", "改了二"]} />
          <ItemCardActions trailing={<a href="/p">进入项目</a>}>
            <button type="button">批准这一版</button>
          </ItemCardActions>
        </ItemCardDetail>
      </ItemCard>,
    );
    expect(container.querySelector(".band-ic-detail.has-preview")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "进入项目" })).toBeTruthy();
  });

  it.each([
    [true, true],
    [true, false],
    [false, true],
    [false, false],
  ])("缩略图（%s）只决定卡头和缩进，预览（%s）独立决定展开区排法", (thumb, preview) => {
    const { container } = render(
      <ItemCard
        {...base}
        kind="confirm"
        open
        onToggle={() => {}}
        thumb={thumb ? <span>小图</span> : undefined}
      >
        <ItemCardDetail preview={preview ? <span>预览内容</span> : undefined}>
          <span>说明</span>
        </ItemCardDetail>
      </ItemCard>,
    );
    expect(!!container.querySelector(".band-ic.has-thumb")).toBe(thumb);
    expect(!!container.querySelector(".band-ic-detail.has-preview")).toBe(preview);
    if (thumb)
      expect(screen.getByText("小图").parentElement?.getAttribute("aria-hidden")).toBe("true");
  });

  it("已处理收成一行，不画头部；撤销走 onUndo", () => {
    const onUndo = vi.fn();
    render(
      <ItemCard
        {...base}
        kind="approve"
        open
        onToggle={() => {}}
        done={{ text: "已批准：分牛问题 · 「制作」", onUndo }}
      />,
    );
    expect(screen.queryByRole("button", { name: /第 3 版待批准/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "撤销" }));
    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  it("不给项目名时不画项目名（在项目里使用）；窄栏加 is-narrow", () => {
    const { container } = render(
      <ItemCard
        {...base}
        project={undefined}
        density="narrow"
        kind="confirm"
        open={false}
        onToggle={() => {}}
      />,
    );
    expect(container.querySelector(".band-ic-proj b")).toBeNull();
    expect(container.querySelector(".band-ic.is-narrow")).toBeTruthy();
  });

  it("键盘焦点在卡内时，进出已处理会把焦点交给撤销按钮与恢复后的头部", () => {
    const props = { ...base, kind: "approve" as const, open: true, onToggle: () => {} };
    const { rerender } = render(
      <ItemCard {...props}>
        <ItemCardDetail>
          <button type="button">批准这一版</button>
        </ItemCardDetail>
      </ItemCard>,
    );
    screen.getByRole("button", { name: "批准这一版" }).focus();
    rerender(<ItemCard {...props} done={{ text: "已批准", onUndo: () => {} }} />);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "撤销" }));
    rerender(<ItemCard {...props} />);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /第 3 版待批准/ }));
  });
});
