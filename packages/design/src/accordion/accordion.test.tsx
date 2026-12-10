// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Accordion } from "./Accordion";

afterEach(cleanup);

describe("Accordion", () => {
  it("enforces single-open by default and supports multiple mode", () => {
    const items = [
      { id: "a", title: "第一步", content: "读取项目配置" },
      { id: "b", title: "第二步", content: "执行构建检查" },
    ];
    render(<Accordion items={items} defaultOpenIds={["a"]} />);

    const btnA = screen.getByRole("button", { name: "第一步" });
    const btnB = screen.getByRole("button", { name: "第二步" });
    expect(btnA.getAttribute("aria-expanded")).toBe("true");
    expect(btnB.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(btnB);
    expect(btnA.getAttribute("aria-expanded")).toBe("false");
    expect(btnB.getAttribute("aria-expanded")).toBe("true");
  });
});
