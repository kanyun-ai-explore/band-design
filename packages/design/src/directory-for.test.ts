import { describe, expect, it, vi } from "vitest";
import { type PeopleApi, directoryFor } from "./person-picker";

describe("directoryFor", () => {
  it("宿主给了 ctx.people：按组织架构选（能按部门浏览、能解析），不走旧的 searchUsers", async () => {
    const people: PeopleApi = {
      search: vi.fn(async () => ({ orgs: [], people: [{ id: "a1", name: "甲", inBand: false }] })),
      org: vi.fn(async () => ({ orgs: [], people: [] })),
      members: vi.fn(async () => ({ people: [], total: 0 })),
      resolve: vi.fn(async () => ({ people: [], missing: [] })),
    };
    const searchUsers = vi.fn(async () => []);
    const dir = directoryFor(people, searchUsers);
    const signal = new AbortController().signal;
    expect((await dir.search("甲", { signal })).people[0]?.id).toBe("a1");
    expect(dir.browse).toBeDefined();
    await dir.browse?.("rd", { signal, chain: "1/2" });
    expect(people.org).toHaveBeenCalledWith("rd", { chain: "1/2" });
    expect(searchUsers).not.toHaveBeenCalled();
  });
  it("老宿主没有 ctx.people：退回 searchUsers，只能搜、不能按部门浏览", async () => {
    const searchUsers = vi.fn(async () => [{ id: "wang", displayName: "王敏", title: "" }]);
    const dir = directoryFor(undefined, searchUsers);
    expect(dir.browse).toBeUndefined();
    const r = await dir.search("wang", { signal: new AbortController().signal });
    expect(r.people).toEqual([{ id: "wang", name: "王敏", inBand: true }]);
    // 弹层顶上写原因：只能搜登录过 Band 的人
    expect(dir.unavailable).toBe("组织架构没有接上：只能搜登录过 Band 的人，也可以按 ldap 加");
  });
  it("连 searchUsers 也没有（内测名单）：搜不出人，原因写按 ldap 加或粘贴", async () => {
    const dir = directoryFor(undefined);
    expect(dir.browse).toBeUndefined();
    expect(dir.unavailable).toBe(
      "这里没有接组织架构，搜不了人：输入 ldap 按 ldap 加，也可以粘贴多个 ldap",
    );
    expect((await dir.search("王", { signal: new AbortController().signal })).people).toEqual([]);
  });
  it("有 ctx.people：不写退路的原因", () => {
    const people: PeopleApi = {
      search: vi.fn(),
      org: vi.fn(),
      members: vi.fn(),
      resolve: vi.fn(),
    };
    expect(directoryFor(people).unavailable).toBeUndefined();
  });
});
