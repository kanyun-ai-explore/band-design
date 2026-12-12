// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AgentTrace } from "./index";
import { parityCases, parityNames } from "./parity-cases";

// 基线来自未修改的源仓提交，不由当前组件重算；字节变化须独立核对。
const baseline = JSON.parse(readFileSync("src/agent-trace/parity-base.json", "utf8")) as {
  base: string;
  html: Record<string, string>;
};

describe("未提供思考的兼容性", () => {
  for (const [key, props] of Object.entries(parityCases)) {
    it(`${key}：与未修改源仓的 DOM 逐字节相同`, () => {
      expect(baseline.base).toBe("7ed0bcfb55f1b7c4bb9e8b81a3da6e4293338284");
      const original = document.createElement("div");
      original.innerHTML = baseline.html[key] ?? "missing baseline";
      const current = document.createElement("div");
      current.innerHTML = renderToStaticMarkup(<AgentTrace {...props} {...parityNames} />);
      expect(current.innerHTML).toBe(original.innerHTML);
      expect(current.querySelector(".band-plugin-react-trace-think")).toBeNull();
    });
  }
  it("阳性对照：提供思考后确实不再与旧宿主 DOM 相同", () => {
    const props = parityCases.runningSteps;
    if (!props) throw new Error("missing fixture");
    const html = renderToStaticMarkup(
      <AgentTrace
        {...props}
        {...parityNames}
        thinking={{ segments: [{ seq: 1, state: "done", ms: 1000 }] }}
      />,
    );
    expect(html).not.toBe(baseline.html.runningSteps);
    expect(html).toContain("band-plugin-react-trace-think");
  });
});
