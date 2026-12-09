// @vitest-environment jsdom
/**
 * 版面快照存在本机，可能读到旧格式、手改或跨版本的残值：不合法整份不认，外壳退回布局预设，
 * 画等待层时不抛错。
 */
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it } from "vitest";
import {
  LAYOUT_SNAPSHOT_LIMITS,
  LayoutSkeleton,
  presetLayoutSnapshot,
  readLayoutSnapshot,
  writeLayoutSnapshot,
} from "./Layout";

afterEach(() => localStorage.clear());

const put = (raw: string) => localStorage.setItem("band.layout-snapshot.p1", raw);

it.each([
  ["items 是 null", '{"layout":"flow","left":{"items":null}}'],
  ["没有 items", '{"layout":"flow","left":{}}'],
  ["items 与 tabs 类型不对", '{"layout":"flow","right":{"items":"x","tabs":"2"}}'],
  ["形状不在枚举里", '{"layout":"flow","left":{"items":[{"shape":"grid"}]}}'],
  ["条目不是对象", '{"layout":"flow","left":{"items":["list"]}}'],
  ["高度不是有限数", '{"layout":"flow","left":{"items":[],"footer":-1}}'],
  ["顶区是字符串", '{"layout":"flow","top":"20"}'],
  ["没有 layout", '{"left":{"items":[]}}'],
  ["不是 JSON", "{"],
  ["是数组", "[]"],
])("%s：不认，回 undefined", (_, raw) => {
  put(raw);
  expect(readLayoutSnapshot("p1")).toBeUndefined();
});

it("合法的快照原样读回，能画", () => {
  const snap = {
    layout: "flow",
    left: { items: [{ shape: "list" as const }, { shape: "none" as const }] },
    right: { tabs: 2, items: [{ shape: "list" as const, stretch: true }], footer: 104 },
    top: 24,
  };
  writeLayoutSnapshot("p1", snap);
  const back = readLayoutSnapshot("p1");
  expect(back).toEqual(snap);
  expect(() => renderToStaticMarkup(<LayoutSkeleton snapshot={back ?? snap} />)).not.toThrow();
});

it("布局预设都是合法快照", () => {
  for (const id of ["flow", "chat", "board", "custom", undefined]) {
    writeLayoutSnapshot("p1", presetLayoutSnapshot(id));
    expect(readLayoutSnapshot("p1")).toEqual(presetLayoutSnapshot(id));
  }
});

it("看板预设没有左栏，自定义预设不猜栏位", () => {
  const board = presetLayoutSnapshot("board");
  expect(board.left).toBeUndefined();
  expect(board.right?.tabs).toBe(2);
  expect(presetLayoutSnapshot("custom")).toEqual({ layout: "custom" });
});

it("写入时先夹到读入的上限：超长的版面写下后仍读得回来，不静默退回预设", () => {
  const { items, tabs, size } = LAYOUT_SNAPSHOT_LIMITS;
  writeLayoutSnapshot("p1", {
    layout: "flow",
    left: {
      items: Array.from({ length: items + 5 }, () => ({ shape: "list" as const })),
      footer: size + 300,
    },
    right: { tabs: tabs + 3, items: [{ shape: "list", stretch: true }], footer: 104.4 },
    top: size * 2,
  });
  const back = readLayoutSnapshot("p1");
  expect(back?.left?.items).toHaveLength(items);
  expect(back?.left?.footer).toBe(size);
  expect(back?.right).toEqual({ tabs, items: [{ shape: "list", stretch: true }], footer: 104 });
  expect(back?.top).toBe(size);
});
