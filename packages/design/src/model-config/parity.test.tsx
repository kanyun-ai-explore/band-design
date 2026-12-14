// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ModelConfig } from "./ModelConfig";
import { parityCases } from "./parity-cases";

// 基线由未修改源仓提交采集，不由当前组件重算；用于证明未传新可选 props 时 DOM 逐字节相同。
const baseline = JSON.parse(readFileSync("src/model-config/parity-base.json", "utf8")) as {
  base: string;
  html: Record<string, string>;
};

describe("未提供思考强度 props 的逐字节兼容性", () => {
  for (const [key, props] of Object.entries(parityCases)) {
    it(`${key}：与未修改源仓的 DOM 逐字节相同`, () => {
      expect(baseline.base).toBe("39943fe90156af540630e12587c7b81a4f9f0d59");
      const expected = baseline.html[key];
      if (expected === undefined) throw new Error(`missing baseline for ${key}`);
      const current = renderToStaticMarkup(<ModelConfig {...props} />);
      expect(current).toBe(expected);
      expect(current).not.toContain("band-mc-effort");
      expect(current).not.toContain("思考强度");
    });
  }

  it("阳性对照：第一层传 chatThinking 后确实改变 DOM", () => {
    const props = parityCases.page1Full;
    if (!props) throw new Error("missing fixture");
    const html = renderToStaticMarkup(<ModelConfig {...props} chatThinking="低" />);
    expect(html).not.toBe(baseline.html.page1Full);
    expect(html).toContain("思考强度：低");
  });

  it("阳性对照：第二层传 chatEffort 后确实改变 DOM", () => {
    const props = parityCases.page2Chat;
    if (!props) throw new Error("missing fixture");
    const html = renderToStaticMarkup(
      <ModelConfig
        {...props}
        chatEffort={{
          modelName: "MiniMax-M2",
          configName: "MiniMax",
          value: "low",
          onChange: () => {},
        }}
      />,
    );
    expect(html).not.toBe(baseline.html.page2Chat);
    expect(html).toContain("band-mc-effort");
    expect(html).toContain("只对 MiniMax-M2 生效");
    expect(html).toContain("不设置");
    expect(html).toContain("最高");
  });
});
