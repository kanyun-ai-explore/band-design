import { Check, GitBranch } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Icon } from "./icon";

describe("Icon", () => {
  it("默认 16px、2.1 线宽与 currentColor，装饰图不重复读出", () => {
    const html = renderToStaticMarkup(<Icon icon={Check} />);
    expect(html).toContain('width="16"');
    expect(html).toContain('height="16"');
    expect(html).toContain('stroke-width="2.1"');
    expect(html).toContain('stroke="currentColor"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('role="img"');
    expect(html).toContain("<path");
  });

  it.each([
    [16, "2.1"],
    [20, "2.1"],
    [24, "1.75"],
  ] as const)("支持 %ipx 档，默认线宽 %s，viewBox 不变", (size, stroke) => {
    const html = renderToStaticMarkup(<Icon icon={GitBranch} size={size} />);
    expect(html).toContain(`width="${size}"`);
    expect(html).toContain(`height="${size}"`);
    expect(html).toContain('viewBox="0 0 24 24"');
    expect(html).toContain(`stroke-width="${stroke}"`);
  });

  it("24px 档显式传线宽时以显式为准", () => {
    const html = renderToStaticMarkup(<Icon icon={GitBranch} size={24} strokeWidth={2} />);
    expect(html).toContain('stroke-width="2"');
  });

  it("有可访问名时作为图片读出，不再隐藏", () => {
    const html = renderToStaticMarkup(<Icon icon={Check} label="已完成" />);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="已完成"');
    expect(html).not.toContain("aria-hidden");
  });

  it.each(["", "   "])("空名字仍按装饰图处理（%j）", (label) => {
    const html = renderToStaticMarkup(<Icon icon={Check} label={label} />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("aria-label");
  });

  it("允许密图标调整线宽，并把 SVG 展示属性传给真实图标", () => {
    const html = renderToStaticMarkup(
      <Icon icon={Check} strokeWidth={1.75} className="example" style={{ color: "red" }} />,
    );
    expect(html).toContain('stroke-width="1.75"');
    expect(html).toContain("example");
    expect(html).toContain("color:red");
    expect(html).toContain('focusable="false"');
  });
});
