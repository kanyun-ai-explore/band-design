// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { useSettledText } from "./settled-text";

afterEach(cleanup);

function Box() {
  const [text, setText] = useState("");
  const { settled, imeProps } = useSettledText(text);
  return (
    <>
      <input aria-label="搜" value={text} onChange={(e) => setText(e.target.value)} {...imeProps} />
      <output>{settled}</output>
    </>
  );
}

const shown = () => screen.getByRole("status").textContent;

describe("useSettledText（组字期间不拿半截拼音去搜）", () => {
  it("Chrome 次序：组字中的 input 不算；最后一次 input 之后 compositionend，跟上选好的字", () => {
    render(<Box />);
    const box = screen.getByRole("textbox", { name: "搜" });
    fireEvent.change(box, { target: { value: "a" } });
    expect(shown()).toBe("a");
    fireEvent.compositionStart(box);
    fireEvent.change(box, { target: { value: "aluo" } });
    fireEvent.change(box, { target: { value: "aluod" } });
    expect(shown()).toBe("a");
    fireEvent.change(box, { target: { value: "a罗德" } });
    expect(shown()).toBe("a");
    fireEvent.compositionEnd(box);
    expect(shown()).toBe("a罗德");
    // 组字结束后照常边打边跟
    fireEvent.change(box, { target: { value: "a罗" } });
    expect(shown()).toBe("a罗");
  });

  it("Safari 次序：先 compositionend（输入框里已是选好的字、受控值还是拼音），再补一次 input", () => {
    render(<Box />);
    const box = screen.getByRole("textbox", { name: "搜" }) as HTMLInputElement;
    fireEvent.compositionStart(box);
    fireEvent.change(box, { target: { value: "luod" } });
    expect(shown()).toBe("");
    // 受控值还是「luod」，输入框里已经是选好的字：compositionend 取输入框的
    box.value = "罗德";
    fireEvent.compositionEnd(box);
    expect(shown()).toBe("罗德");
    fireEvent.change(box, { target: { value: "罗德" } });
    expect(shown()).toBe("罗德");
    fireEvent.change(box, { target: { value: "罗" } });
    expect(shown()).toBe("罗");
  });

  it("没有组字（打字母、粘贴）：边打边跟", () => {
    render(<Box />);
    const box = screen.getByRole("textbox", { name: "搜" });
    fireEvent.change(box, { target: { value: "lu" } });
    expect(shown()).toBe("lu");
    fireEvent.change(box, { target: { value: "luod" } });
    expect(shown()).toBe("luod");
  });
});
