import { describe, expect, it } from "vitest";
import {
  chainUnder,
  idsUnder,
  normChain,
  orgCheck,
  parsePasted,
  planOrgAdd,
  precheckOrgAdd,
} from "./person-picker-model";

describe("部门链比较", () => {
  it("两边补分隔符：1/2 不误中 1/23（避免前缀误匹配）", () => {
    expect(chainUnder("1/23/7", "1/2")).toBe(false);
    expect(chainUnder("1/2/7", "1/2")).toBe(true);
    expect(chainUnder("1/2", "1/2")).toBe(true);
  });
  it("首尾斜杠写不写都一样", () => {
    expect(normChain("/1/2/")).toBe("/1/2/");
    expect(normChain("1/2")).toBe("/1/2/");
    expect(chainUnder("/1/2/9/", "1/2")).toBe(true);
  });
});

describe("部门三态", () => {
  const org = { chain: "1/2", count: 4 };
  it("没选是空、选了一部分是半选、选满是勾上", () => {
    expect(orgCheck(org, [], [])?.state).toBe("off");
    expect(orgCheck(org, [{ id: "a", chain: "1/2" }], [])?.state).toBe("mixed");
    const all = ["a", "b", "c", "d"].map((id) => ({ id, chain: "1/2/5" }));
    expect(orgCheck(org, all, [])?.state).toBe("on");
  });
  it("隔壁部门（1/23）选的人不算进来", () => {
    expect(orgCheck(org, [{ id: "x", chain: "1/23" }], [])?.state).toBe("off");
  });
  it("不能选的人从分母里扣掉：其余都选了就算勾上", () => {
    const blocked = [{ id: "d", chain: "1/2", reason: "已经是管理员" }];
    const picked = ["a", "b", "c"].map((id) => ({ id, chain: "1/2" }));
    const c = orgCheck(org, picked, blocked);
    expect(c).toEqual({ state: "on", selectable: 3, selected: 3 });
  });
  it("同一个人在已选里出现两次只算一次（按 ldap 去重）", () => {
    const c = orgCheck(
      org,
      [
        { id: "a", chain: "1/2" },
        { id: "a", chain: "1/2/5" },
      ],
      [],
    );
    expect(c?.selected).toBe(1);
  });
  it("没有人数或部门链：判不了，不画勾选框", () => {
    expect(orgCheck({ chain: "1/2" }, [], [])).toBeNull();
    expect(orgCheck({ count: 3 }, [], [])).toBeNull();
  });
});

describe("勾整个部门：先判名额，不加进去一半", () => {
  const org = { name: "平台组" };
  it("还差的人数超过剩余名额：不去取，写明原因", () => {
    const why = precheckOrgAdd(org, { state: "off", selectable: 30, selected: 0 }, 12);
    expect(why).toBe("平台组还有 30 人没选，名单最多还能加 12 人，没有加");
  });
  it("名额够：可以去取", () => {
    expect(precheckOrgAdd(org, { state: "mixed", selectable: 30, selected: 20 }, 12)).toBeNull();
  });
  it("部门里的人都不能选：直接说", () => {
    expect(precheckOrgAdd(org, { state: "off", selectable: 0, selected: 0 }, undefined)).toBe(
      "平台组里的人都不能选",
    );
  });
  it("取到全员后：跳过已选与不能选、按 ldap 去重", () => {
    const members = [{ id: "a" }, { id: "b" }, { id: "b" }, { id: "c" }, { id: "d" }];
    const plan = planOrgAdd(org, members, [{ id: "a" }], [{ id: "d", reason: "本人" }], undefined);
    expect(plan).toEqual({ add: [{ id: "b" }, { id: "c" }], skipped: 2 });
  });
  it("取到的实数超过名额：一个都不加", () => {
    const members = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect(planOrgAdd(org, members, [], [], 2)).toEqual({
      refuse: "平台组还有 3 人没选，名单最多还能加 2 人，没有加",
    });
  });
});

describe("取消整个部门", () => {
  it("只取在这个部门之下的已选的人", () => {
    const picked = [
      { id: "a", chain: "1/2" },
      { id: "b", chain: "1/23" },
      { id: "c", chain: "1/2/9" },
      { id: "d" },
    ];
    expect(idsUnder({ chain: "1/2" }, picked)).toEqual(["a", "c"]);
  });
});

describe("parsePasted", () => {
  const dom = ["example.com"];
  it("独立邮箱挨着「姓名 <邮箱>」：前面的独立邮箱与 ldap 不被当成姓名吞掉", () => {
    const a = parsePasted("alice@example.com Bob <bob@example.com>", ["example.com"]);
    expect(a.ids).toEqual(["alice", "bob"]);
    expect(a.names.get("bob")).toBe("Bob");
    const b = parsePasted("alice@example.com <bob@example.com>", ["example.com"]);
    expect(b.ids).toEqual(["alice", "bob"]);
    const c = parsePasted("zhoua 王五 <wangwu@example.com>", ["example.com"]);
    expect(c.ids).toEqual(["zhoua", "wangwu"]);
    expect(c.names.get("wangwu")).toBe("王五");
  });
  it("「姓名 <邮箱>」：剥尖括号取邮箱，姓名只留作显示", () => {
    const r = parsePasted("张三 <ZhangSan@Example.com>; 李四<lisi@example.com>，wangwu", dom);
    expect(r.ids).toEqual(["zhangsan", "lisi", "wangwu"]);
    expect(r.names.get("zhangsan")).toBe("张三");
    expect(r.external).toEqual([]);
  });
  it("外部邮箱列出、不当 ldap；重复只算一次并记下", () => {
    const r = parsePasted("a@example.com;b@other.com;a@example.com;c@other.com;", dom);
    expect(r.ids).toEqual(["a"]);
    expect(r.external).toEqual(["b@other.com", "c@other.com"]);
    expect(r.repeated).toEqual(["a"]);
  });
  it("历史账号：公司邮箱转 ldap，其余带 @ 的原样当账号", () => {
    const r = parsePasted("a@example.com legacy@old.net", dom, "account");
    expect(r.ids).toEqual(["a", "legacy@old.net"]);
    expect(r.external).toEqual([]);
  });
  it("全角 ＠ 与大小写混写的域名也认", () => {
    expect(parsePasted("Carol＠EXAMPLE.com", dom).ids).toEqual(["carol"]);
  });
});
