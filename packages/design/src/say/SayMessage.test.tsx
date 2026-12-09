import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
// @vitest-environment jsdom
import { SAY_REDACTED } from "../display-helpers";
import { SayMessage, visibleSayParts } from "./SayMessage";

afterEach(cleanup);

describe("SayMessage", () => {
  it("写到一半：名字后「正在说」、正文灰色「…」、正文区不播报", () => {
    const { container } = render(
      <SayMessage agent="rondo" members={[]} parts={[{ id: "a", text: "" }]} streaming />,
    );
    expect(container.querySelector(".band-say-head")?.textContent).toBe("Rondo · 正在说");
    expect(container.querySelector(".band-say-pending")?.textContent).toBe("…");
    expect(container.querySelector(".band-say-body")?.getAttribute("aria-live")).toBe("off");
  });

  it("收全：整段按 Markdown 出现，换行保留", () => {
    const { container } = render(
      <SayMessage
        agent="rondo"
        members={[]}
        parts={[{ id: "a", text: "第一行\n第二行 **粗**", ended: true }]}
        streaming
      />,
    );
    expect(container.querySelector("br")).not.toBeNull();
    expect(container.querySelector("strong")?.textContent).toBe("粗");
    expect(container.querySelector(".band-say-pending")).toBeNull();
  });

  it("占位：文案取 SAY_REDACTED 常量，画成一行灰字", () => {
    const { container } = render(
      <SayMessage
        agent="rondo"
        members={[]}
        parts={[{ id: "a", text: SAY_REDACTED, ended: true }]}
        streaming
      />,
    );
    expect(container.querySelector(".band-say-redacted")?.textContent).toBe(SAY_REDACTED);
  });

  it("落成评论（streaming 关）：同样的字，去掉「正在说」与 aria-live；没有内容时不画「…」", () => {
    const parts = [{ id: "a", text: "好的。", ended: true }];
    const live = render(<SayMessage agent="rondo" members={[]} parts={parts} streaming />);
    const liveBody = live.container.querySelector(".band-say-body")?.textContent;
    live.unmount();
    const done = render(<SayMessage agent="rondo" members={[]} parts={parts} />);
    expect(done.container.querySelector(".band-say-body")?.textContent).toBe(liveBody);
    expect(done.container.textContent).not.toContain("正在说");
    expect(done.container.querySelector(".band-say-body")?.getAttribute("aria-live")).toBeNull();
    done.unmount();
    const empty = render(<SayMessage agent="rondo" members={[]} parts={[]} />);
    expect(empty.container.querySelector(".band-say-pending")).toBeNull();
  });

  it("visibleSayParts：没放行任何字的次数不画", () => {
    expect(
      visibleSayParts([
        { id: "a", text: "有" },
        { id: "b", text: "" },
      ]).map((p) => p.id),
    ).toEqual(["a"]);
  });

  it("已放行的字就画出来，不要求 ended（放行后不撤回）；没有字的次数画「…」", () => {
    const { container } = render(
      <SayMessage
        agent="rondo"
        members={[]}
        parts={[{ id: "a", text: "先说这半句", ended: false }]}
        streaming
      />,
    );
    expect(container.querySelector(".band-say-body")?.textContent).toBe("先说这半句");
    expect(container.querySelector(".band-say-pending")).toBeNull();
  });
});
