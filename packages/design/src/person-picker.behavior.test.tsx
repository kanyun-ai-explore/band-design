// @vitest-environment jsdom
/**
 * 人员选择器的行为：一条用例对应行为表的一行（键盘、焦点、关闭、异步、空状态、部门勾选、名单）。
 * 目录是内存里的假数据，人名与部门都是虚构的。
 */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Profiler, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type BlockedPerson,
  type PersonDirectory,
  PersonPicker,
  PersonSearch,
  type PickerOrg,
  type PickerPerson,
  peopleDirectory,
} from "./person-picker";

afterEach(cleanup);

const ORGS: (PickerOrg & { parent: string | null })[] = [
  { id: "rd", name: "研发中心", chain: "1/2", count: 3, parent: null },
  { id: "rdx", name: "研发中心二部", chain: "1/23", count: 1, parent: null },
  { id: "web", name: "前端组", chain: "1/2/5", count: 2, parent: "rd" },
];
const PEOPLE: PickerPerson[] = [
  { id: "zhoua", name: "周甲", chain: "1/2/5", path: "研发中心 / 前端组" },
  { id: "lib", name: "李乙", chain: "1/2/5", path: "研发中心 / 前端组" },
  { id: "wangc", name: "王丙", chain: "1/2", path: "研发中心" },
  { id: "zhaod", name: "赵丁", chain: "1/23", path: "研发中心二部" },
];

function dir(over: Partial<PersonDirectory> = {}): PersonDirectory {
  return {
    async search(q) {
      return { orgs: [], people: PEOPLE.filter((p) => p.name.includes(q) || p.id.includes(q)) };
    },
    async browse(orgId) {
      const here = ORGS.find((o) => o.id === orgId);
      return {
        orgs: ORGS.filter((o) => o.parent === orgId),
        people: here ? PEOPLE.filter((p) => p.chain === here.chain) : [],
      };
    },
    async members(orgId) {
      const o = ORGS.find((x) => x.id === orgId);
      const people = PEOPLE.filter((p) => o?.chain && `/${p.chain}/`.startsWith(`/${o.chain}/`));
      return { people, total: people.length };
    },
    async resolve(ids) {
      const people = PEOPLE.filter((p) => ids.includes(p.id));
      return { people, missing: ids.filter((i) => !people.some((p) => p.id === i)) };
    },
    // 宿主给的公司邮箱域名（`ctx.people.companyEmailDomains` 经 `peopleDirectory` 转进来）
    companyEmailDomains: ["example.com"],
    ...over,
  };
}

function Multi({
  initial = [],
  directory = dir(),
  room,
  disabled,
}: {
  initial?: PickerPerson[];
  directory?: PersonDirectory;
  room?: number;
  disabled?: BlockedPerson[];
}) {
  const [v, setV] = useState<readonly PickerPerson[]>(initial);
  return (
    <>
      <PersonSearch
        label="加人"
        directory={directory}
        picked={v}
        onPick={(p) => setV([...v, ...p])}
        onUnpick={(ids) => setV(v.filter((x) => !ids.includes(x.id)))}
        multiple
        room={room}
        disabled={disabled}
      />
      <output data-testid="value">{v.map((p) => p.id).join(",")}</output>
    </>
  );
}
const box = () => screen.getByRole("combobox") as HTMLInputElement;
const value = () => screen.getByTestId("value").textContent;
async function openRoot() {
  act(() => box().focus());
  await screen.findByRole("listbox");
}
function key(k: string) {
  fireEvent.keyDown(box(), { key: k });
}
const activeText = () => {
  const id = box().getAttribute("aria-activedescendant");
  return id ? (document.getElementById(id)?.textContent ?? "") : "";
};

describe("U-07 搜索结果", () => {
  const search = async () => ({
    people: [{ id: "zhang", name: "张甲", path: "公司 / 研发中心 / 平台组" }],
    orgs: Array.from({ length: 5 }, (_, i) => ({
      id: `org-${i}`,
      name: `张甲${i}组`,
      path: `公司 / 研发中心 / 张甲${i}组`,
    })),
    truncated: true,
  });
  async function results() {
    render(<Multi directory={dir({ search })} />);
    fireEvent.focus(box());
    fireEvent.change(box(), { target: { value: "张" } });
    return await screen.findByRole("listbox");
  }
  it("搜索命中的人排在部门前，键盘首次回车直接选人", async () => {
    const list = await results();
    expect(within(list).getAllByRole("option")[0]?.textContent).toContain("张甲 zhang");
    key("Enter");
    expect(value()).toBe("zhang");
  });
  it("部门仅显示前三条，点击还有 N 个部门才展开其余部门", async () => {
    const list = await results();
    expect(within(list).queryByRole("option", { name: /张甲3组/ })).toBeNull();
    expect(within(list).getAllByRole("option")).toHaveLength(5);
    fireEvent.click(screen.getByRole("option", { name: "还有 2 个部门" }));
    expect(within(list).getAllByRole("option")).toHaveLength(6);
    expect(within(list).getByRole("option", { name: /张甲4组/ })).toBeTruthy();
    fireEvent.change(box(), { target: { value: "张甲" } });
    await screen.findByRole("option", { name: "还有 2 个部门" });
    expect(screen.queryByRole("option", { name: /张甲3组/ })).toBeNull();
  });
  it("展开部门支持键盘，部门与人的全路径可在悬停或高亮时查看", async () => {
    await results();
    expect(screen.getByTitle("公司 / 研发中心 / 平台组")).toBeTruthy();
    expect(screen.getByTitle("公司 / 研发中心 / 张甲0组")).toBeTruthy();
    for (let i = 0; i < 4; i++) key("ArrowDown");
    expect(activeText()).toBe("还有 2 个部门");
    key("Enter");
    expect(screen.getByRole("option", { name: /张甲4组/ })).toBeTruthy();
    expect(screen.getByText("只显示了前 1 人，换个更准的词")).toBeTruthy();
  });
  it("最多三个部门不显示展开入口；按部门浏览仍列出全部子部门", async () => {
    const page = await search();
    render(
      <Multi
        directory={dir({
          search: async () => ({ ...page, orgs: page.orgs.slice(0, 3) }),
          browse: async () => page,
        })}
      />,
    );
    await openRoot();
    expect(screen.getByRole("option", { name: /张甲4组/ })).toBeTruthy();
    fireEvent.change(box(), { target: { value: "张" } });
    await waitFor(() => expect(screen.queryByRole("option", { name: /张甲4组/ })).toBeNull());
    expect(screen.queryByText(/还有 .* 个部门/)).toBeNull();
  });
});

it("名单已满时手动账号按钮明确禁用，不让用户点了却没有反馈", async () => {
  const change = vi.fn();
  render(
    <PersonPicker
      label="分享给谁"
      directory={dir()}
      value={[PEOPLE[0] as PickerPerson]}
      onChange={change}
      max={1}
      allowUnknown
      unknownIdKind="account"
    />,
  );
  fireEvent.focus(box());
  fireEvent.change(box(), { target: { value: "new.user" } });
  const add = screen.getByRole("button", { name: "按账号加「new.user」" }) as HTMLButtonElement;
  expect(add.disabled).toBe(true);
  fireEvent.click(add);
  expect(change).not.toHaveBeenCalled();
  expect(screen.getByText("1 / 1 人")).toBeTruthy();
});

it("单选手动历史账号后收起并回到输入框，不把查不到标成没登录过", async () => {
  const pick = vi.fn();
  render(
    <PersonSearch
      label="选一个账号"
      directory={dir()}
      picked={[]}
      onPick={pick}
      allowUnknown
      unknownIdKind="account"
    />,
  );
  fireEvent.focus(box());
  fireEvent.change(box(), { target: { value: "Zhang.San" } });
  const add = screen.getByRole("button", { name: "按账号加「Zhang.San」" });
  act(() => add.focus());
  fireEvent.click(add);
  expect(pick).toHaveBeenCalledWith([{ id: "Zhang.San", name: "Zhang.San" }]);
  expect(box().getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(box());
});

describe("键盘", () => {
  it("↓ 移动高亮并循环；焦点一直在输入框", async () => {
    render(<Multi />);
    await openRoot();
    expect(activeText()).toContain("研发中心");
    key("ArrowDown");
    expect(activeText()).toContain("研发中心二部");
    key("ArrowDown");
    expect(activeText()).toContain("研发中心");
    expect(document.activeElement).toBe(box());
  });
  it("回车在部门行上是进入部门；← 回上一级", async () => {
    render(<Multi />);
    await openRoot();
    key("Enter");
    await screen.findByText("返回 全部门");
    expect(screen.getByRole("navigation", { name: "部门路径" }).textContent).toContain("研发中心");
    key("ArrowLeft");
    await waitFor(() => expect(screen.queryByText("返回 全部门")).toBeNull());
  });
  it("空格在部门行上勾整个部门（含下级），不进入", async () => {
    render(<Multi />);
    await openRoot();
    key(" ");
    await waitFor(() => expect(value()).toBe("zhoua,lib,wangc"));
    expect(screen.queryByText("返回 全部门")).toBeNull();
  });
  it("Esc 收起弹层并拦下这一下，已选不变", async () => {
    const outer = vi.fn();
    render(
      <div onKeyDown={outer}>
        <Multi initial={[PEOPLE[0] as PickerPerson]} />
      </div>,
    );
    await openRoot();
    key("Escape");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(outer).not.toHaveBeenCalled();
    expect(value()).toBe("zhoua");
  });
  it("输入法组字中的回车不当成选中", async () => {
    render(<Multi />);
    await openRoot();
    fireEvent.keyDown(box(), { key: "Enter", isComposing: true });
    expect(screen.queryByText("返回 全部门")).toBeNull();
  });
});

describe("部门勾选", () => {
  it("选了部门里一部分人：部门行是半选", async () => {
    render(<Multi initial={[PEOPLE[0] as PickerPerson]} />);
    await openRoot();
    const rd = screen.getByRole("checkbox", { name: /选研发中心全部 3 人/ }) as HTMLInputElement;
    expect(rd.indeterminate).toBe(true);
    expect(rd.checked).toBe(false);
  });
  it("半选在画出部门行的那次提交里就写上（layout 阶段），不晚一拍", async () => {
    // Profiler 的 onRender 在提交的 layout 阶段、子树 layout effect 之后调用，早于被动 effect。
    // 改回 useEffect 写 indeterminate 时，第一次画出这个勾选框的那次提交里读到的是 false。
    const seen: boolean[] = [];
    render(
      <Profiler
        id="pp"
        onRender={() => {
          const el = document.querySelector<HTMLInputElement>(
            'input[aria-label^="选研发中心全部"]',
          );
          if (el) seen.push(el.indeterminate);
        }}
      >
        <Multi initial={[PEOPLE[0] as PickerPerson]} />
      </Profiler>,
    );
    await openRoot();
    await screen.findByRole("checkbox", { name: /选研发中心全部 3 人/ });
    expect(seen[0]).toBe(true);
  });
  it("隔壁部门（链 1/23）选的人不让「研发中心」（链 1/2）变半选", async () => {
    render(<Multi initial={[PEOPLE[3] as PickerPerson]} />);
    await openRoot();
    const rd = screen.getByRole("checkbox", { name: /选研发中心全部/ }) as HTMLInputElement;
    expect(rd.indeterminate).toBe(false);
    expect(rd.checked).toBe(false);
  });
  it("不能选的人扣掉后其余都选了：勾上", async () => {
    render(
      <Multi
        initial={[PEOPLE[0], PEOPLE[1]] as PickerPerson[]}
        disabled={[{ id: "wangc", chain: "1/2", reason: "已经是管理员" }]}
      />,
    );
    await openRoot();
    const rd = screen.getByRole("checkbox", { name: /取消研发中心全部 2 人/ }) as HTMLInputElement;
    expect(rd.checked).toBe(true);
  });
  it("点勾选框是勾整个部门、点行是进入", async () => {
    render(<Multi />);
    await openRoot();
    fireEvent.click(screen.getByRole("checkbox", { name: /选研发中心全部/ }));
    await waitFor(() => expect(value()).toBe("zhoua,lib,wangc"));
    expect(screen.queryByText("返回 全部门")).toBeNull();
    fireEvent.click(screen.getByRole("option", { name: /^研发中心\b|研发中心.*3 人/ }));
    await screen.findByText("返回 全部门");
  });
  it("勾上的部门再点：取消这个部门下已选的人，别的部门的不动", async () => {
    render(<Multi initial={[...PEOPLE] as PickerPerson[]} />);
    await openRoot();
    fireEvent.click(screen.getByRole("checkbox", { name: /取消研发中心全部/ }));
    await waitFor(() => expect(value()).toBe("zhaod"));
  });
  it("还差的人数超过剩余名额：不取全员，一个都不加，写明原因", async () => {
    const members = vi.fn(dir().members);
    render(<Multi directory={dir({ members })} room={2} />);
    await openRoot();
    fireEvent.click(screen.getByRole("checkbox", { name: /选研发中心全部/ }));
    expect(
      await screen.findByText("研发中心还有 3 人没选，名单最多还能加 2 人，没有加"),
    ).toBeTruthy();
    expect(members).not.toHaveBeenCalled();
    expect(value()).toBe("");
  });
  it("部门人数超过一次能取的上限（不限名单人数时）：不发请求，写明原因", async () => {
    const members = vi.fn(dir().members);
    const big = dir({
      members,
      async browse(orgId) {
        return orgId === null
          ? { orgs: [{ id: "huge", name: "大部门", chain: "1/9", count: 501 }], people: [] }
          : { orgs: [], people: [] };
      },
    });
    render(<Multi directory={big} />);
    await openRoot();
    fireEvent.click(screen.getByRole("checkbox", { name: /选大部门全部 501 人/ }));
    expect(await screen.findByText("大部门有 501 人，超过一次能加的 500 人，没有加")).toBeTruthy();
    expect(members).not.toHaveBeenCalled();
  });
  it("取到部门全员时把带链的人交给宿主（onLearn），包括已在名单里的", async () => {
    const learned: string[] = [];
    function Learn() {
      const [v, setV] = useState<readonly PickerPerson[]>([{ id: "zhoua", name: "周甲" }]);
      return (
        <PersonSearch
          label="加人"
          directory={dir()}
          picked={v}
          onPick={(p) => setV([...v, ...p])}
          multiple
          onLearn={(people) => learned.push(...people.map((p) => p.id))}
        />
      );
    }
    render(<Learn />);
    await openRoot();
    fireEvent.click(screen.getByRole("checkbox", { name: /选研发中心全部/ }));
    await waitFor(() => expect(learned).toEqual(["zhoua", "lib", "wangc"]));
  });
  it("勾整部门：先交新加的人（onPick），再交带链的全员（onLearn），宿主不会同一刻收到两份状态", async () => {
    const order: string[] = [];
    function Order() {
      const [v, setV] = useState<readonly PickerPerson[]>([]);
      return (
        <PersonSearch
          label="加人"
          directory={dir()}
          picked={v}
          onPick={(p) => {
            order.push("pick");
            setV([...v, ...p]);
          }}
          multiple
          onLearn={() => order.push("learn")}
        />
      );
    }
    render(<Order />);
    await openRoot();
    fireEvent.click(screen.getByRole("checkbox", { name: /选研发中心全部/ }));
    await waitFor(() => expect(order).toEqual(["pick", "learn"]));
  });
  it("部门全员里有重复的人：按 ldap 去重后再加", async () => {
    const twice = dir({
      async members() {
        const p = PEOPLE.slice(0, 3);
        return { people: [...p, p[0] as PickerPerson], total: 4 };
      },
    });
    render(<Multi directory={twice} />);
    await openRoot();
    fireEvent.click(screen.getByRole("checkbox", { name: /选研发中心全部/ }));
    await waitFor(() => expect(value()).toBe("zhoua,lib,wangc"));
  });
  it("整部门的人还没取回来就关了弹层：取消请求，回来的结果不进名单", async () => {
    let release: () => void = () => {};
    let aborted = false;
    const slow = dir({
      members: (_id, o) =>
        new Promise((res) => {
          o.signal.addEventListener("abort", () => {
            aborted = true;
          });
          release = () => res({ people: PEOPLE.slice(0, 3), total: 3 });
        }),
    });
    render(<Multi directory={slow} />);
    await openRoot();
    fireEvent.click(screen.getByRole("checkbox", { name: /选研发中心全部/ }));
    key("Escape");
    expect(aborted).toBe(true);
    await act(async () => release());
    expect(value()).toBe("");
  });
  it("关弹层后重开再点同一部门：旧请求回来不清掉新请求的加载态，也不进名单", async () => {
    const releases: (() => void)[] = [];
    // 宿主不往下传取消信号（peopleDirectory 就是这样）：旧请求照样会回来
    const slow = dir({
      members: () =>
        new Promise((res) => {
          releases.push(() => res({ people: PEOPLE.slice(0, 3), total: 3 }));
        }),
    });
    render(<Multi directory={slow} />);
    await openRoot();
    fireEvent.click(screen.getByRole("checkbox", { name: /选研发中心全部/ }));
    key("Escape");
    fireEvent.click(box());
    await screen.findByRole("listbox");
    fireEvent.click(screen.getByRole("checkbox", { name: /选研发中心全部/ }));
    expect(screen.getByText("正在取部门的人…")).toBeTruthy();
    await act(async () => releases[0]?.());
    expect(screen.getByText("正在取部门的人…")).toBeTruthy();
    expect(value()).toBe("");
    await act(async () => releases[1]?.());
    await waitFor(() => expect(value()).toBe("zhoua,lib,wangc"));
    expect(screen.queryByText("正在取部门的人…")).toBeNull();
  });
  it("整部门的人还在取时粘贴多个 ldap：部门加载态清掉，之后还能勾部门", async () => {
    const releases: (() => void)[] = [];
    const slow = dir({
      members: () =>
        new Promise((res) => {
          releases.push(() => res({ people: PEOPLE.slice(0, 3), total: 3 }));
        }),
    });
    render(<Multi directory={slow} />);
    await openRoot();
    fireEvent.click(screen.getByRole("checkbox", { name: /选研发中心全部/ }));
    expect(screen.getByText("正在取部门的人…")).toBeTruthy();
    fireEvent.paste(box(), { clipboardData: { getData: () => "zhaod nobody9" } });
    await waitFor(() => expect(value()).toBe("zhaod"));
    await act(async () => releases[0]?.());
    expect(screen.queryByText("正在取部门的人…")).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: /选研发中心全部/ }));
    await act(async () => releases[1]?.());
    await waitFor(() => expect(value()).toBe("zhaod,zhoua,lib,wangc"));
  });
  it("进部门、勾整个部门时把这个部门的 id 链交给目录（宿主据此给下级算链）", async () => {
    const seen: { browse: (string | undefined)[]; members: (string | undefined)[] } = {
      browse: [],
      members: [],
    };
    const base = dir();
    const spy = dir({
      browse: (id, o) => {
        seen.browse.push(o.chain);
        return (base.browse as NonNullable<typeof base.browse>)(id, o);
      },
      members: (id, o) => {
        seen.members.push(o.chain);
        return (base.members as NonNullable<typeof base.members>)(id, o);
      },
    });
    render(<Multi directory={spy} />);
    await openRoot();
    fireEvent.click(screen.getByRole("checkbox", { name: /选研发中心全部/ }));
    await waitFor(() => expect(seen.members).toEqual(["1/2"]));
    key("Enter");
    await screen.findByText("返回 全部门");
    expect(seen.browse).toEqual([undefined, "1/2"]);
  });
  it("进了部门：第一行「整个<部门>」也是三态，勾它等于勾这个部门", async () => {
    render(<Multi />);
    await openRoot();
    key("Enter");
    await screen.findByText("返回 全部门");
    fireEvent.click(screen.getByRole("checkbox", { name: /选研发中心全部 3 人/ }));
    await waitFor(() => expect(value()).toBe("zhoua,lib,wangc"));
  });
});

describe("异步与空状态", () => {
  it("加载中画五线谱和一句话", async () => {
    render(<Multi directory={dir({ browse: () => new Promise(() => {}) })} />);
    act(() => box().focus());
    expect(await screen.findByText("正在读组织架构")).toBeTruthy();
  });
  it("失败：写原因，给「重试」，重试成功后出列表", async () => {
    let fail = true;
    const d = dir();
    const browse = d.browse?.bind(d);
    render(
      <Multi
        directory={{
          ...d,
          browse: async (id, o) => {
            if (fail) throw new Error("组织架构服务没有回应");
            return (browse as NonNullable<typeof browse>)(id, o);
          },
        }}
      />,
    );
    act(() => box().focus());
    expect(await screen.findByText(/组织架构没读出来：组织架构服务没有回应/)).toBeTruthy();
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    await screen.findByRole("listbox");
  });
  it("组织架构用不了（没有 browse）：没输入时提示输入，并一直写明原因", async () => {
    const { browse: _b, ...rest } = dir();
    render(
      <Multi directory={{ ...rest, unavailable: "组织架构暂时读不到，只能搜登录过 Band 的人" }} />,
    );
    act(() => box().focus());
    expect(screen.getByText("输入姓名或 ldap 查找")).toBeTruthy();
    expect(screen.getByText("组织架构暂时读不到，只能搜登录过 Band 的人")).toBeTruthy();
  });
  it("宿主给了浏览但组织架构读不到（空页带原因）：写原因并提示输入，不显示「这个部门没有人」", async () => {
    render(
      <Multi
        directory={dir({
          async browse() {
            return { orgs: [], people: [], fallback: "组织架构暂时读不到，只能搜登录过 Band 的人" };
          },
        })}
      />,
    );
    act(() => box().focus());
    expect(await screen.findByText("组织架构暂时读不到，只能搜登录过 Band 的人")).toBeTruthy();
    expect(screen.getByText("输入姓名或 ldap 查找")).toBeTruthy();
    expect(screen.queryByText("这个部门没有人")).toBeNull();
  });
  it("搜不到：没有找到「词」", async () => {
    render(<Multi />);
    act(() => box().focus());
    fireEvent.change(box(), { target: { value: "无此人" } });
    expect(await screen.findByText("没有找到「无此人」")).toBeTruthy();
  });
  it("搜索结果被截断：提示换个更准的词", async () => {
    render(
      <Multi
        directory={dir({
          async search() {
            return { orgs: [], people: PEOPLE, truncated: true };
          },
        })}
      />,
    );
    act(() => box().focus());
    fireEvent.change(box(), { target: { value: "研发" } });
    expect(await screen.findByText(`只显示了前 ${PEOPLE.length} 人，换个更准的词`)).toBeTruthy();
  });
});

describe("选人", () => {
  it("不能选的人写原因，点了不选", async () => {
    render(<Multi disabled={[{ id: "wangc", reason: "已经是管理员" }]} />);
    act(() => box().focus());
    fireEvent.change(box(), { target: { value: "王" } });
    const row = await screen.findByRole("option", { name: /王丙/ });
    expect(within(row).getByText("已经是管理员")).toBeTruthy();
    fireEvent.click(row);
    expect(value()).toBe("");
  });
  it("粘贴多个 ldap：按 ldap 去重解析，找不到的写出来", async () => {
    render(<Multi />);
    act(() => box().focus());
    fireEvent.paste(box(), { clipboardData: { getData: () => "zhoua, lib zhoua nobody9" } });
    await waitFor(() => expect(value()).toBe("zhoua,lib"));
    expect(screen.getByText("加了 2 人；1 个没找到：nobody9")).toBeTruthy();
  });
  it("粘贴群成员邮箱地址（分号结尾）：去掉 @ 后缀当 ldap，去重，查不到的写出来", async () => {
    const resolve = vi.fn(async (ids: string[]) => {
      const known = ["alice01", "bob02"];
      return {
        people: known.filter((i) => ids.includes(i)).map((id) => ({ id, name: id })),
        missing: ids.filter((i) => !known.includes(i)),
      };
    });
    render(<Multi directory={dir({ resolve })} />);
    act(() => box().focus());
    const text = "alice01@example.com;bob02@example.com；Carol＠example.com，alice01@example.com;";
    fireEvent.paste(box(), { clipboardData: { getData: () => text } });
    await waitFor(() => expect(value()).toBe("alice01,bob02"));
    expect(resolve).toHaveBeenCalledWith(["alice01", "bob02", "carol"], expect.anything());
    expect(screen.getByText("加了 2 人；1 个没找到：carol")).toBeTruthy();
  });
  it("粘贴外部域名的邮箱：不当 ldap、不加，列出来；公司域名大小写混写也认", async () => {
    render(<Multi />);
    act(() => box().focus());
    const text = "zhoua@ExAmple.COM;lib@other-company.com;wangc＠example.com;";
    fireEvent.paste(box(), { clipboardData: { getData: () => text } });
    await waitFor(() => expect(value()).toBe("zhoua,wangc"));
    expect(screen.getByText("加了 2 人；外部邮箱，没加：lib@other-company.com")).toBeTruthy();
  });
  it("peopleDirectory 把宿主的 companyEmailDomains 转进目录；宿主没给就不带", () => {
    const api = {
      search: async () => ({ orgs: [], people: [] }),
      org: async () => ({ orgs: [], people: [] }),
      members: async () => ({ people: [], total: 0 }),
      resolve: async () => ({ people: [], missing: [] }),
    };
    expect(
      peopleDirectory({ ...api, companyEmailDomains: ["example.com"] }).companyEmailDomains,
    ).toEqual(["example.com"]);
    expect("companyEmailDomains" in peopleDirectory(api)).toBe(false);
  });
  it("组件的 companyEmailDomains 属性优先于目录给的", async () => {
    render(
      <PersonSearch
        label="加人"
        directory={dir()}
        companyEmailDomains={["corp.test"]}
        picked={[]}
        onPick={() => {}}
        multiple
      />,
    );
    act(() => box().focus());
    fireEvent.paste(box(), { clipboardData: { getData: () => "zhoua@example.com;" } });
    expect(await screen.findByText("外部邮箱，没加：zhoua@example.com")).toBeTruthy();
  });
  it("宿主没给公司邮箱域名（缺省空数组）：所有邮箱都当外部，一个人都不加", async () => {
    render(<Multi directory={dir({ companyEmailDomains: undefined })} />);
    act(() => box().focus());
    fireEvent.paste(box(), {
      clipboardData: { getData: () => "zhoua@example.com;wangc＠example.com;" },
    });
    expect(
      await screen.findByText("外部邮箱，没加：zhoua@example.com、wangc＠example.com"),
    ).toBeTruthy();
    expect(value()).toBe("");
  });
  it("只粘贴外部邮箱：一个人都不加，说明原因", async () => {
    render(<Multi />);
    act(() => box().focus());
    fireEvent.paste(box(), { clipboardData: { getData: () => "lib@other-company.com;" } });
    expect(await screen.findByText("外部邮箱，没加：lib@other-company.com")).toBeTruthy();
    expect(value()).toBe("");
  });
  it("粘贴回执：按类分组、前 4 项后「另外 N 个」、手动关闭；加载中输入框只读", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => {
      release = r;
    });
    const resolve = vi.fn(async (ids: string[]) => {
      await gate;
      const people = PEOPLE.filter((p) => ids.includes(p.id));
      return { people, missing: ids.filter((i) => !people.some((p) => p.id === i)) };
    });
    render(<Multi directory={dir({ resolve })} />);
    act(() => box().focus());
    const text =
      "zhoua lib a1@other.com a2@other.com a3@other.com a4@other.com a5@other.com ghost1 ghost2 zhoua";
    fireEvent.paste(box(), { clipboardData: { getData: () => text } });
    await waitFor(() => expect(box().readOnly).toBe(true));
    expect(screen.getByText(/正在识别/)).toBeTruthy();
    release();
    await waitFor(() => expect(value()).toBe("zhoua,lib"));
    const report = screen.getByRole("region", { name: "粘贴结果" });
    expect(within(report).getByText("已加入 2 人")).toBeTruthy();
    expect(within(report).getByText("外部邮箱 · 5")).toBeTruthy();
    expect(within(report).getByText("没找到 · 2")).toBeTruthy();
    expect(within(report).queryByText("a5@other.com")).toBeNull();
    fireEvent.click(within(report).getByRole("button", { name: "另外 1 个" }));
    expect(within(report).getByText("a5@other.com")).toBeTruthy();
    fireEvent.click(within(report).getByRole("button", { name: "关闭粘贴结果" }));
    expect(screen.queryByRole("region", { name: "粘贴结果" })).toBeNull();
  });
  it("输入框贴近视口底部：弹层翻到上方，top 显式清掉、只留 bottom", async () => {
    const spy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      x: 20,
      y: 700,
      left: 20,
      top: 700,
      right: 420,
      bottom: 740,
      width: 400,
      height: 40,
      toJSON: () => ({}),
    });
    try {
      render(<Multi />);
      act(() => box().focus());
      await screen.findByRole("listbox");
      const pop = document.querySelector<HTMLElement>(".band-plugin-react-pp-pop");
      expect(pop?.dataset.side).toBe("top");
      expect(pop?.style.top).toBe("auto");
      expect(pop?.style.bottom).not.toBe("");
    } finally {
      spy.mockRestore();
    }
  });
  it("粘贴识别中关弹层：加载态与只读一并清掉，输入框恢复可用", async () => {
    const resolve = vi.fn(() => new Promise<never>(() => {}));
    render(<Multi directory={dir({ resolve })} />);
    act(() => box().focus());
    fireEvent.paste(box(), { clipboardData: { getData: () => "zhoua lib" } });
    await waitFor(() => expect(box().readOnly).toBe(true));
    fireEvent.pointerDown(document.body);
    await waitFor(() => expect(box().readOnly).toBe(false));
    expect(screen.queryByText(/正在识别/)).toBeNull();
  });
  it("粘贴「姓名 <邮箱>」：取尖括号里的邮箱，不留 < >", async () => {
    const resolve = vi.fn(async (ids: string[]) => ({
      people: PEOPLE.filter((p) => ids.includes(p.id)),
      missing: [] as string[],
    }));
    render(<Multi directory={dir({ resolve })} />);
    act(() => box().focus());
    fireEvent.paste(box(), {
      clipboardData: { getData: () => "周甲 <zhoua@example.com>, 李乙<lib@example.com>" },
    });
    await waitFor(() => expect(value()).toBe("zhoua,lib"));
    expect(resolve).toHaveBeenCalledWith(["zhoua", "lib"], expect.anything());
  });
  it("粘贴单个邮箱地址：也走粘贴解析", async () => {
    render(<Multi />);
    act(() => box().focus());
    fireEvent.paste(box(), { clipboardData: { getData: () => "zhoua@example.com;" } });
    await waitFor(() => expect(value()).toBe("zhoua"));
  });
  it("粘贴时允许目录外的 ldap：加进来，同时写明哪些没查到", async () => {
    render(
      <PersonSearch
        label="加人"
        directory={dir()}
        picked={[]}
        onPick={() => {}}
        multiple
        allowUnknown
      />,
    );
    act(() => box().focus());
    fireEvent.paste(box(), {
      clipboardData: { getData: () => "zhoua@example.com;nobody9@example.com;" },
    });
    expect(
      await screen.findByText("加了 2 人；1 个组织架构里没查到，名字先显示 ldap：nobody9"),
    ).toBeTruthy();
  });
  it("粘贴解析时组织架构读不到：没找到的人后面写明原因", async () => {
    render(
      <Multi
        directory={dir({
          async resolve() {
            return { people: [], missing: ["nobody9", "lib"], fallback: "组织架构暂时读不到" };
          },
        })}
      />,
    );
    act(() => box().focus());
    fireEvent.paste(box(), { clipboardData: { getData: () => "nobody9 lib" } });
    expect(
      await screen.findByText("加了 0 人；2 个没找到：nobody9、lib（组织架构暂时读不到）"),
    ).toBeTruthy();
  });
  it("按 ldap 加：不能选的人（已在名单里这类）不给这一行", async () => {
    render(
      <PersonSearch
        label="设谁为管理员"
        directory={dir({ search: async () => ({ orgs: [], people: [] }) })}
        picked={[]}
        onPick={() => {}}
        allowUnknown
        disabled={[{ id: "wangc", reason: "已经能管这个工坊" }]}
      />,
    );
    act(() => box().focus());
    fireEvent.change(box(), { target: { value: "wangc" } });
    expect(await screen.findByText("没有找到「wangc」")).toBeTruthy();
    expect(screen.queryByText(/按 ldap 加/)).toBeNull();
    fireEvent.change(box(), { target: { value: "newbie9" } });
    expect(await screen.findByText("按 ldap 加「newbie9」")).toBeTruthy();
  });
  it("粘贴：ldap 的形状同 contracts（大写不算 ldap，数字开头算）", async () => {
    render(<Multi directory={dir({ resolve: undefined })} />);
    act(() => box().focus());
    fireEvent.paste(box(), { clipboardData: { getData: () => "Bad 9lives" } });
    expect(await screen.findByText(/这些不是 ldap：Bad/)).toBeTruthy();
  });
  it("单选：选中的人留在输入框里，× 换人", async () => {
    function One() {
      const [v, setV] = useState<PickerPerson | null>(null);
      return (
        <PersonSearch
          label="设谁为管理员"
          directory={dir()}
          picked={v ? [v] : []}
          onPick={(p) => setV(p[0] ?? null)}
          onUnpick={() => setV(null)}
        />
      );
    }
    render(<One />);
    act(() => box().focus());
    fireEvent.change(box(), { target: { value: "周" } });
    fireEvent.click(await screen.findByRole("option", { name: /周甲/ }));
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(box().placeholder).toBe("换一个人");
    fireEvent.click(screen.getByRole("button", { name: "换掉周甲" }));
    expect(box().placeholder).not.toBe("换一个人");
    expect(document.activeElement).toBe(box());
  });
});

describe("手机：底部面板", () => {
  it("多选在手机宽度上点输入框开面板，搜索框在面板里，完成收起", async () => {
    vi.stubGlobal(
      "matchMedia",
      (q: string) =>
        ({
          matches: q.includes("860"),
          media: q,
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
    try {
      render(<Multi />);
      expect(screen.queryByRole("combobox")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "加人" }));
      const dlg = document.querySelector("dialog.band-plugin-react-pp-sheet");
      expect(dlg).toBeTruthy();
      await screen.findByRole("listbox");
      expect(within(dlg as HTMLElement).getByRole("combobox")).toBeTruthy();
      fireEvent.click(within(dlg as HTMLElement).getByRole("button", { name: "完成" }));
      expect(document.querySelector("dialog.band-plugin-react-pp-sheet")).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("名单", () => {
  function List(props: { confirmRemove?: boolean; readOnly?: boolean }) {
    const [v, setV] = useState<readonly PickerPerson[]>(PEOPLE.slice(0, 3));
    return (
      <>
        <PersonPicker
          label="管理员"
          directory={dir()}
          value={v}
          onChange={setV}
          locked={{ zhoua: "创建人" }}
          {...props}
        />
        <output data-testid="value">{v.map((p) => p.id).join(",")}</output>
      </>
    );
  }
  it("移出确认：先问一次，取消不动，确认才移出", () => {
    render(<List confirmRemove />);
    fireEvent.click(screen.getByRole("button", { name: "移出李乙" }));
    const group = screen.getByRole("group", { name: "确认移出李乙" });
    fireEvent.click(within(group).getByRole("button", { name: "取消" }));
    expect(value()).toBe("zhoua,lib,wangc");
    fireEvent.click(screen.getByRole("button", { name: "移出李乙" }));
    fireEvent.click(
      within(screen.getByRole("group", { name: "确认移出李乙" })).getByRole("button", {
        name: "移出",
      }),
    );
    expect(value()).toBe("zhoua,wangc");
  });
  it("移出与清空：6 秒内可撤销，撤销后名单原样恢复", () => {
    render(<List />);
    fireEvent.click(screen.getByRole("button", { name: "移出李乙" }));
    expect(value()).toBe("zhoua,wangc");
    fireEvent.click(screen.getByRole("button", { name: "撤销" }));
    expect(value()).toBe("zhoua,lib,wangc");
    fireEvent.click(screen.getByRole("button", { name: "清空" }));
    expect(value()).toBe("zhoua");
    fireEvent.click(screen.getByRole("button", { name: "撤销" }));
    expect(value()).toBe("zhoua,lib,wangc");
  });
  it("撤销只在名单还是移出之后的样子时有效：宿主清空后不再把旧名单写回", () => {
    function Host() {
      const [v, setV] = useState<readonly PickerPerson[]>(PEOPLE.slice(0, 2));
      return (
        <>
          <PersonPicker label="管理员" directory={dir()} value={v} onChange={setV} />
          <button type="button" onClick={() => setV([])}>
            宿主清空
          </button>
        </>
      );
    }
    render(<Host />);
    fireEvent.click(screen.getByRole("button", { name: "移出李乙" }));
    expect(screen.getByRole("button", { name: "撤销" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "宿主清空" }));
    expect(screen.queryByRole("button", { name: "撤销" })).toBeNull();
  });
  it("名单超过限高行数：只露前几行，「展开全部」后全列、可收起", () => {
    const many: PickerPerson[] = Array.from({ length: 9 }, (_, i) => ({
      id: `u${i}`,
      name: `成员${i}`,
    }));
    // jsdom 不排版：假装 9 行各 37px、可视 6 行
    const sh = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(9 * 37);
    const ch = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(6 * 37);
    render(<PersonPicker label="邀请谁" directory={dir()} value={many} onChange={() => {}} />);
    const more = screen.getByRole("button", { name: /展开全部/ });
    expect(more.textContent).toContain("3");
    fireEvent.click(more);
    expect(screen.getByRole("button", { name: /收起/ })).toBeTruthy();
    sh.mockRestore();
    ch.mockRestore();
  });
  it("锁定的人（创建人）没有移出按钮，取消整个部门也不动他", async () => {
    render(<List />);
    expect(screen.queryByRole("button", { name: "移出周甲" })).toBeNull();
    act(() => box().focus());
    await screen.findByRole("listbox");
    fireEvent.click(screen.getByRole("checkbox", { name: /取消研发中心全部/ }));
    await waitFor(() => expect(value()).toBe("zhoua"));
  });
  it("只读：只列名单，没有移出也没有搜索框", () => {
    render(<List readOnly />);
    expect(screen.queryByRole("button", { name: /移出/ })).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByRole("list", { name: "管理员：已选 3 人" })).toBeTruthy();
  });
});
