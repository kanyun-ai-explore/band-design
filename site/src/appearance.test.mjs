import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  REACT_KEY,
  VP_KEY,
  chooseAppearance,
  mirrorFromVitePress,
  resolveReactTheme,
} from "./appearance.mjs";

function memory(init = {}) {
  const m = new Map(Object.entries(init).filter(([, v]) => v != null));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

/** VitePress 页显示的外观：键是 light / dark 就是它，auto / 没写过跟系统（VitePress 自己的规则） */
const vpShows = (vp, systemDark) =>
  vp === "dark" || vp === "light" ? vp : systemDark ? "dark" : "light";

describe("跨站外观同步（appearance.mjs 头注释的真值表）", () => {
  const VP = ["light", "dark", "auto", null];
  const REACT = ["light", "dark", null];
  for (const vp of VP)
    for (const react of REACT)
      for (const systemDark of [false, true])
        it(`VitePress=${vp ?? "没写过"} React=${react ?? "没有"} 系统=${systemDark ? "深" : "浅"}：进过 VitePress 页后两半一样`, () => {
          const s = memory({ [VP_KEY]: vp, [REACT_KEY]: react });
          mirrorFromVitePress(s);
          assert.equal(resolveReactTheme(s, systemDark), vpShows(vp, systemDark));
        });

  it("VitePress 是 auto / 没写过时删掉 React 站的键（跟系统，不存快照）", () => {
    for (const vp of ["auto", null]) {
      const s = memory({ [VP_KEY]: vp, [REACT_KEY]: "dark" });
      mirrorFromVitePress(s);
      assert.equal(s.getItem(REACT_KEY), null);
    }
  });

  it("评审复现过的情形：VitePress 以 auto 进过站、系统之后换成深色，组件站跟着深", () => {
    const s = memory({ [VP_KEY]: "auto" });
    mirrorFromVitePress(s); // S1：系统浅色时进过 VitePress 页
    assert.equal(resolveReactTheme(s, true), "dark"); // S2：系统改深色后开组件页
  });

  for (const t of ["light", "dark"])
    for (const systemDark of [false, true])
      it(`在 React 站选 ${t}（系统=${systemDark ? "深" : "浅"}）：两半都是 ${t}，再进 VitePress 页也不变`, () => {
        const s = memory({ [VP_KEY]: "auto" });
        chooseAppearance(s, t);
        assert.equal(vpShows(s.getItem(VP_KEY), systemDark), t);
        mirrorFromVitePress(s);
        assert.equal(resolveReactTheme(s, systemDark), t);
      });
});
