import { describe, expect, it } from "vitest";
import type { MemberView } from "../types";
import { memberDisplayName } from "./member-name";

const members: MemberView[] = [
  { actor: { kind: "human", id: "wang" }, displayName: "王敏", roles: ["editor"] },
  { actor: { kind: "human", id: "shared-id" }, displayName: "同名成员", roles: ["editor"] },
  { actor: { kind: "agent", id: "rush" }, displayName: "建站助手", roles: [] },
  { actor: { kind: "agent", id: "translator" }, displayName: "translator", roles: [] },
];

describe("memberDisplayName", () => {
  it("缺省：成员表里有就用显示名，不在表里的 Rondo 写 Rondo，不在表里的人不标成 Agent", () => {
    expect(memberDisplayName(members, "wang")).toBe("王敏");
    expect(memberDisplayName(members, "rush")).toBe("建站助手");
    expect(memberDisplayName([], "rondo")).toBe("Rondo");
    expect(memberDisplayName([], "rondo-media")).toBe("Rondo · media");
    expect(memberDisplayName([], "wang")).toBe("wang");
    expect(memberDisplayName(undefined, "li")).toBe("li");
  });

  it("kind='agent'：成员表里有就用显示名（含无 label 的 slug），Rondo 照旧，不在表里写「Agent」加短 id", () => {
    expect(memberDisplayName(members, "rush", "agent")).toBe("建站助手");
    expect(memberDisplayName(members, "translator", "agent")).toBe("translator");
    expect(memberDisplayName(members, "shared-id", "agent")).toBe("Agent shared-i");
    expect(memberDisplayName([], "rondo", "agent")).toBe("Rondo");
    expect(memberDisplayName([], "rondo-media", "agent")).toBe("Rondo · media");
    expect(memberDisplayName([], "helper", "agent")).toBe("Agent helper");
    expect(memberDisplayName(undefined, "agent_9f8e7d6c5b4a", "agent")).toBe("Agent agent_9f");
    expect(memberDisplayName([], "rondo-xxx", "agent")).toBe("Agent rondo-xx");
    expect(memberDisplayName([], "", "agent")).toBe("Agent");
    expect(memberDisplayName([], "   ", "agent")).toBe("Agent");
  });
});
