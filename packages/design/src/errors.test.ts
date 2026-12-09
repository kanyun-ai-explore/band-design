import { describe, expect, it } from "vitest";
import { FORBIDDEN_CODE, NETWORK_LOST_CODE, isForbidden, isNetworkLost } from "./errors";

describe("isForbidden：按宿主错误的 code 认 403", () => {
  it("code 是 FORBIDDEN 的错误算没有权限", () => {
    const e = Object.assign(new Error("只有工坊的创建人或管理员能改"), { code: FORBIDDEN_CODE });
    expect(isForbidden(e)).toBe(true);
  });
  it("别的 code、没有 code、不是对象都不算", () => {
    expect(isForbidden(Object.assign(new Error("x"), { code: "NOT_FOUND" }))).toBe(false);
    expect(isForbidden(Object.assign(new Error("x"), { code: NETWORK_LOST_CODE }))).toBe(false);
    expect(isForbidden(new Error("FORBIDDEN"))).toBe(false);
    expect(isForbidden("FORBIDDEN")).toBe(false);
    expect(isForbidden(null)).toBe(false);
    expect(isForbidden(undefined)).toBe(false);
  });
  it("断网与没有权限互不混淆", () => {
    const lost = Object.assign(new Error("x"), { code: NETWORK_LOST_CODE });
    expect(isNetworkLost(lost)).toBe(true);
    expect(isForbidden(lost)).toBe(false);
  });
});
