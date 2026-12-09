import { Cpu, Library, Link, Puzzle, Trash2, Users } from "lucide-react";
import { iconNames } from "lucide-react/dynamic";
import { describe, expect, it } from "vitest";
import {
  ACTION_ICONS,
  ICON_NAMES,
  PLACE_ICONS,
  PLUGIN_FALLBACK_ICON,
  actionIcon,
  placeIcon,
  wordOf,
} from "./icon-words";

describe("图标词表", () => {
  it("去掉省略号和行尾补充，不改实际词语", () => {
    expect(wordOf("  重命名… · 补充  ")).toBe("重命名");
    expect(wordOf("在 GitLab 打开")).toBe("在 GitLab 打开");
    expect(wordOf("甲·乙")).toBe("甲·乙");
    expect(wordOf("甲·乙 · 补充")).toBe("甲·乙");
    expect(wordOf(`重命名${" ".repeat(10_000)}`)).toBe("重命名");
    expect(actionIcon("复制项目链接… · 补充")).toBe(Link);
    expect(placeIcon("模型配置 · 补充")).toBe(Cpu);
  });

  it("未知词不查原型链，也不在两张表间兜底", () => {
    expect(actionIcon("首页")).toBeUndefined();
    expect(placeIcon("constructor")).toBeUndefined();
    expect(PLUGIN_FALLBACK_ICON).toBe(Puzzle);
  });

  it("词表导出同一组可声明的 lucide 名，共用词图标相同", () => {
    expect(new Set(Object.keys(ICON_NAMES))).toEqual(
      new Set([...Object.keys(ACTION_ICONS), ...Object.keys(PLACE_ICONS)]),
    );
    const allowed = new Set<string>(iconNames);
    for (const name of Object.values(ICON_NAMES)) expect(allowed.has(name), name).toBe(true);
    expect(actionIcon("成员")).toBe(Users);
    expect(placeIcon("成员")).toBe(Users);
    expect(actionIcon("资料库")).toBe(Library);
    expect(placeIcon("资料库")).toBe(Library);
    expect(actionIcon("删除")).toBe(Trash2);
    expect(ICON_NAMES.删除).toBe("trash-2");
  });
});
