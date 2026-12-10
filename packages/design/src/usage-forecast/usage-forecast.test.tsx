// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { UsageForecast } from "./UsageForecast";

afterEach(cleanup);

describe("UsageForecast", () => {
  it("renders meter semantics and flags over-limit totals", () => {
    const { container } = render(
      <UsageForecast
        label="本月额度"
        used={80}
        projected={30}
        limit={100}
        formatValue={(v) => `${v} 次`}
        note="预计超出限额"
      />,
    );

    const meter = screen.getByRole("meter", { name: "本月额度" });
    expect(meter.getAttribute("aria-valuemax")).toBe("100");
    expect(container.querySelector(".band-ufore")?.hasAttribute("data-over")).toBe(true);
    expect(screen.getByText("110 次 / 100 次")).toBeTruthy();
  });
});
