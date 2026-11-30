import { findAllByRole, getByRole, queryByRole } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { type PersonDirectory, PersonPicker, type PickerPerson } from "band-design";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { render, unmountAll } from "./react";

afterEach(unmountAll);

const PEOPLE: PickerPerson[] = [
  { id: "zhoua", name: "周甲", chain: "1/2/5", path: "研发中心 / 前端组" },
  { id: "lib", name: "李乙", chain: "1/2/5", path: "研发中心 / 前端组" },
  { id: "wangc", name: "王丙", chain: "1/2", path: "研发中心" },
];
const directory: PersonDirectory = {
  async search(q) {
    return { orgs: [], people: PEOPLE.filter((p) => p.name.includes(q) || p.id.includes(q)) };
  },
};

function Host({ initial = [], readOnly, locked }: { initial?: PickerPerson[]; readOnly?: boolean; locked?: Record<string, string> }) {
  const [v, setV] = useState<readonly PickerPerson[]>(initial);
  return (
    <>
      <PersonPicker label="添加成员" directory={directory} value={v} onChange={setV} readOnly={readOnly} locked={locked} />
      <output data-testid="value">{v.map((p) => p.id).join(",")}</output>
    </>
  );
}
const value = (box: HTMLElement) => box.querySelector('[data-testid="value"]')?.textContent;
/** 候选异步到：等第一个选项出现（搜索有防抖，真时钟下等一等）。 */
const options = (box: HTMLElement) => findAllByRole(box, "option", {}, { timeout: 3000 });

describe("person-picker 行为", () => {
  it("读屏：名单是带标题的列表，标题写「<label>：已选 N 人」；输入框是组合框", () => {
    const box = render(<Host initial={[PEOPLE[0] as PickerPerson, PEOPLE[1] as PickerPerson]} />);
    expect(getByRole(box, "list", { name: "添加成员：已选 2 人" })).toBeTruthy();
    expect(getByRole(box, "combobox")).toBeTruthy();
  });

  it("移出：按钮的名字带人名，点了把这个人从名单里拿掉", async () => {
    const box = render(<Host initial={[PEOPLE[0] as PickerPerson, PEOPLE[1] as PickerPerson]} />);
    await userEvent.setup().click(getByRole(box, "button", { name: "移出周甲" }));
    expect(value(box)).toBe("lib");
    expect(queryByRole(box, "button", { name: "移出周甲" })).toBeNull();
  });

  it("空名单：写 emptyText 缺省的「还没有人」", () => {
    const box = render(<Host />);
    expect(box.textContent).toContain("还没有人");
    expect(queryByRole(box, "list")).toBeNull();
  });

  it("搜索选人：输入后 Enter 选中第一个人，加进名单，焦点一直留在输入框", async () => {
    const box = render(<Host />);
    const input = getByRole(box, "combobox") as HTMLInputElement;
    const user = userEvent.setup();
    await user.click(input);
    await user.keyboard("周");
    await options(box);
    await user.keyboard("{Enter}");
    expect(value(box)).toBe("zhoua");
    expect(document.activeElement).toBe(input);
  });

  it("↓ 移动高亮，焦点仍在输入框", async () => {
    const box = render(<Host />);
    const input = getByRole(box, "combobox") as HTMLInputElement;
    const user = userEvent.setup();
    await user.click(input);
    await user.keyboard("a");
    await options(box);
    const before = input.getAttribute("aria-activedescendant");
    await user.keyboard("{ArrowDown}");
    const after = input.getAttribute("aria-activedescendant");
    expect(after).toBeTruthy();
    expect(after).not.toBe(before);
    expect(document.activeElement).toBe(input);
  });

  it("Esc 收起弹层，已选不变", async () => {
    const box = render(<Host initial={[PEOPLE[2] as PickerPerson]} />);
    const input = getByRole(box, "combobox") as HTMLInputElement;
    const user = userEvent.setup();
    await user.click(input);
    await user.keyboard("周");
    await options(box);
    expect(queryByRole(box, "listbox")).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(queryByRole(box, "listbox")).toBeNull();
    expect(value(box)).toBe("wangc");
  });

  it("locked：被锁的人没有移出按钮，原因写在行上", () => {
    const box = render(<Host initial={[PEOPLE[0] as PickerPerson, PEOPLE[1] as PickerPerson]} locked={{ zhoua: "创建人" }} />);
    expect(queryByRole(box, "button", { name: "移出周甲" })).toBeNull();
    expect(getByRole(box, "button", { name: "移出李乙" })).toBeTruthy();
    expect(box.textContent).toContain("创建人");
  });

  it("readOnly：只列名单，没有加人框和移出按钮", () => {
    const box = render(<Host initial={[PEOPLE[0] as PickerPerson]} readOnly />);
    expect(box.textContent).toContain("周甲");
    expect(queryByRole(box, "combobox")).toBeNull();
    expect(queryByRole(box, "button", { name: /移出/ })).toBeNull();
  });
});
