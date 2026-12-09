// @vitest-environment jsdom
/**
 * `usePersonList`：读回名单的部门链状态。一份本页会话的缓存是链的唯一真源，只查缓存里没有的 id，
 * 没查到的本会话不再查；名单只经 load / onChange / onLearn 写；没有部门树时不报「部门没查到」。
 */
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePersonList } from "./person-list";
import type { PersonDirectory } from "./person-picker";

afterEach(cleanup);

type P = { id: string; name: string; chain?: string };

function tree(resolve: NonNullable<PersonDirectory["resolve"]>): PersonDirectory {
  return {
    search: async () => ({ orgs: [], people: [] }),
    browse: async () => ({ orgs: [], people: [] }),
    members: async () => ({ people: [], total: 0 }),
    resolve,
  };
}
const flush = () => act(async () => {});

describe("usePersonList", () => {
  it("读回只查缓存里没有的人；没查到的记下，再读回也不再查", async () => {
    const resolve = vi.fn<NonNullable<PersonDirectory["resolve"]>>(async (ids) => ({
      people: ids.map((id) => ({
        id,
        name: id,
        inBand: true,
        ...(id === "a" ? { chain: "1/2" } : {}),
      })),
      missing: [],
    }));
    const { result } = renderHook(() => usePersonList<P>(tree(resolve)));
    act(() =>
      result.current.load([
        { id: "a", name: "甲" },
        { id: "b", name: "乙" },
      ]),
    );
    await flush();
    expect(result.current.list).toEqual([
      { id: "a", name: "甲", chain: "1/2" },
      { id: "b", name: "乙" },
    ]);
    expect(result.current.noChain).toBe(1);
    act(() =>
      result.current.load([
        { id: "a", name: "甲" },
        { id: "b", name: "乙" },
      ]),
    );
    await flush();
    expect(resolve).toHaveBeenCalledTimes(1);
    // 新出现的人只查他一个
    act(() =>
      result.current.load([
        { id: "a", name: "甲" },
        { id: "c", name: "丙" },
      ]),
    );
    await flush();
    expect(resolve).toHaveBeenCalledTimes(2);
    expect(resolve.mock.calls[1]?.[0]).toEqual(["c"]);
  });

  it("onChange 收到不带链的人：从缓存填上，不被覆盖", async () => {
    const resolve = vi.fn<NonNullable<PersonDirectory["resolve"]>>(async () => ({
      people: [{ id: "a", name: "甲", chain: "1/2", inBand: true }],
      missing: [],
    }));
    const { result } = renderHook(() => usePersonList<P>(tree(resolve)));
    act(() => result.current.load([{ id: "a", name: "甲" }]));
    await flush();
    act(() =>
      result.current.onChange([
        { id: "a", name: "甲" },
        { id: "n", name: "新", chain: "1/9" },
      ]),
    );
    expect(result.current.list).toEqual([
      { id: "a", name: "甲", chain: "1/2" },
      { id: "n", name: "新", chain: "1/9" },
    ]);
  });

  it("onLearn：整部门取回的全员带链，名单里已有、还没链的人借此补上", async () => {
    const { result } = renderHook(() =>
      usePersonList<P>(
        tree(async () => {
          throw new Error("组织架构服务没有回应");
        }),
      ),
    );
    act(() => result.current.load([{ id: "a", name: "甲" }]));
    await flush();
    expect(result.current.noChain).toBe(1);
    act(() => result.current.onLearn([{ id: "a", chain: "1/2" }]));
    expect(result.current.list).toEqual([{ id: "a", name: "甲", chain: "1/2" }]);
    expect(result.current.noChain).toBe(0);
  });

  it("没有部门树（老宿主只给搜索）：不报「部门没查到」", async () => {
    const searchOnly: PersonDirectory = { search: async () => ({ orgs: [], people: [] }) };
    const { result } = renderHook(() => usePersonList<P>(searchOnly));
    act(() => result.current.load([{ id: "a", name: "甲" }]));
    await flush();
    expect(result.current.list).toEqual([{ id: "a", name: "甲" }]);
    expect(result.current.noChain).toBe(0);
  });

  it("组织架构没接（解析回包带原因）：不报「部门没查到」", async () => {
    const { result } = renderHook(() =>
      usePersonList<P>(
        tree(async (ids) => ({
          people: ids.map((id) => ({ id, name: id, inBand: true })),
          missing: [],
          fallback: "组织架构没有接上",
        })),
      ),
    );
    act(() => result.current.load([{ id: "a", name: "甲" }]));
    await flush();
    expect(result.current.noChain).toBe(0);
  });
});
