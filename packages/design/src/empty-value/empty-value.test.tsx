// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EmptyValue } from "./EmptyValue";

afterEach(cleanup);

describe("EmptyValue", () => {
  it("renders visual em-dash and screen-reader label", () => {
    render(<EmptyValue label="未设置" />);
    expect(screen.getByText("—")).toBeTruthy();
    expect(screen.getByText("未设置")).toBeTruthy();
  });
});
