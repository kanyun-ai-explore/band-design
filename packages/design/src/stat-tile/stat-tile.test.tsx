// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StatGrid, StatTile } from "./StatTile";

afterEach(cleanup);

describe("StatTile", () => {
  it("renders label, value, unit, delta badge, and note", () => {
    render(
      <StatGrid>
        <StatTile
          label="首字节延迟"
          value={420}
          unit="ms"
          delta="-18%"
          deltaTone="ok"
          note="较上周均值"
        />
      </StatGrid>,
    );
    expect(screen.getByText("首字节延迟")).toBeTruthy();
    expect(screen.getByText("420")).toBeTruthy();
    expect(screen.getByText("ms")).toBeTruthy();
    expect(screen.getByText("-18%").getAttribute("data-tone")).toBe("ok");
    expect(screen.getByText("较上周均值")).toBeTruthy();
  });
});
