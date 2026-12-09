import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const modelConfigCss = readFileSync(new URL("./model-config.css", import.meta.url), "utf8");
const promptCss = readFileSync(new URL("../prompt/prompt.css", import.meta.url), "utf8");

describe("model-config.css 与 prompt.css 层叠特异度", () => {
  it("handoff 让位与收起规则带 .choice，特异度 (0,3,0) 高于 prompt.css 的 .choice (0,2,0)，不依赖 CSS 打包顺序", () => {
    expect(promptCss).toContain(".band-plugin-react-prompt-handoff.choice {");
    expect(modelConfigCss).toMatch(
      /\.band-plugin-react-prompt-handoff\.choice:has\(~\s*\.band-mc-ctl\)\s*\{[^}]*flex-shrink:\s*1000;[^}]*padding-inline-end:\s*0;/s,
    );
    expect(modelConfigCss).toMatch(
      /\.band-plugin-react-prompt-handoff\.choice\[data-collapsed\]\s*\{[^}]*min-width:\s*0;[^}]*flex-shrink:\s*0;/s,
    );
  });
});
