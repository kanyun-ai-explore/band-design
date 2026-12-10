// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Blockquote } from "./Blockquote";

afterEach(cleanup);

describe("Blockquote", () => {
  it("renders quoted text and optional source attribution", () => {
    render(
      <Blockquote source="界面边界规范" tone="accent">
        从页面背景往里数，最多出现一圈闭合边框。
      </Blockquote>,
    );
    expect(screen.getByText("从页面背景往里数，最多出现一圈闭合边框。")).toBeTruthy();
    expect(screen.getByText("界面边界规范")).toBeTruthy();
  });
});
