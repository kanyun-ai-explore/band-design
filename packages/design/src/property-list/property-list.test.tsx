// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PropertyList } from "./PropertyList";

afterEach(cleanup);

describe("PropertyList", () => {
  it("renders definition list rows with fallback for empty values", () => {
    render(
      <PropertyList
        items={[
          { id: "owner", label: "负责人", value: "阿禾" },
          { id: "ver", label: "版本", value: "v0.1.5", mono: true },
          { id: "note", label: "备注", value: "" },
        ]}
        emptyText="未填写"
      />,
    );
    expect(screen.getByText("负责人")).toBeTruthy();
    expect(screen.getByText("阿禾")).toBeTruthy();
    expect(screen.getByText("v0.1.5")).toBeTruthy();
    expect(screen.getByText("未填写")).toBeTruthy();
  });
});
