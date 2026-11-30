import { getByLabelText, getByRole } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, mount, specimenHtml } from "./helpers";

afterEach(cleanup);

const text = () => specimenHtml("field", "输入框");

describe("field 行为", () => {
  it("读屏：是文本框，名字来自 aria-label 或 label", () => {
    const box = mount(text());
    expect(getByRole(box, "textbox", { name: "域名前缀" })).toBeTruthy();
    const withLabel = mount(
      `<label for="p">域名前缀</label><input id="p" class="field" aria-invalid="true" aria-describedby="p-err"><p id="p-err">只能用小写字母</p>`,
    );
    expect(getByLabelText(withLabel, "域名前缀")).toBeTruthy();
  });

  it("Tab 进入，再 Tab 离开", async () => {
    const box = mount(`${text()}<button type="button">下一个</button>`);
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(getByRole(box, "textbox"));
    await user.tab();
    expect(document.activeElement).toBe(getByRole(box, "button"));
  });

  it("单行输入框里 Enter 提交所在的表单", async () => {
    const box = mount(`<form>${text()}<button type="submit">存</button></form>`);
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    box.querySelector("form")?.addEventListener("submit", onSubmit);
    const user = userEvent.setup();
    await user.type(getByRole(box, "textbox"), "spring{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("多行里 Enter 换行，不提交", async () => {
    const box = mount(`<form><textarea class="field" aria-label="备注"></textarea></form>`);
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    box.querySelector("form")?.addEventListener("submit", onSubmit);
    const area = getByRole(box, "textbox", { name: "备注" }) as HTMLTextAreaElement;
    await userEvent.setup().type(area, "a{Enter}b");
    expect(area.value).toBe("a\nb");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("鼠标点进来也拿到焦点（焦点环用 :focus，不用 :focus-visible）", async () => {
    const box = mount(text());
    const input = getByRole(box, "textbox");
    await userEvent.setup().click(input);
    expect(document.activeElement).toBe(input);
    expect(input.matches(":focus")).toBe(true);
  });

  it("出错：aria-invalid 为真，说明文字挂在输入框上", () => {
    const box = mount(
      `<label for="p">域名前缀</label><input id="p" class="field" aria-invalid="true" aria-describedby="p-err" value="Rush_Site"><p id="p-err">只能用小写字母、数字和连字符</p>`,
    );
    const input = getByRole(box, "textbox", { name: "域名前缀" });
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const id = input.getAttribute("aria-describedby") as string;
    expect(box.querySelector(`#${id}`)?.textContent).toContain("小写字母");
  });

  it("禁用：拿不到焦点，打不进字", async () => {
    const box = mount(text());
    const input = getByRole(box, "textbox") as HTMLInputElement;
    input.disabled = true;
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).not.toBe(input);
    await user.type(input, "abc");
    expect(input.value).toBe("");
  });

  it("下拉 select.field：是下拉，选一项值就变", async () => {
    const box = mount(specimenHtml("field", "下拉 select.field"));
    const select = getByRole(box, "combobox", { name: "工坊类型" }) as HTMLSelectElement;
    const onChange = vi.fn();
    select.addEventListener("change", onChange);
    await userEvent.setup().selectOptions(select, "对话式");
    expect(select.value).toBe("对话式");
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
