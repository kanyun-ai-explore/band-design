// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { AgentTrace } from "./index";
import { parityCases, parityNames } from "./parity-cases";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("撤下思考后重新提供元数据仍默认收起，不自动重开正文", async () => {
  const host = document.createElement("div");
  const root = createRoot(host);
  const props = parityCases.runningSteps;
  if (!props) throw new Error("missing fixture");
  const thinking = {
    segments: [{ seq: 0, state: "done" as const, ms: 1000, body: "synthetic sentinel" }],
  };
  let opens = 0;
  let closes = 0;
  const thinkingActions = {
    open: () => {
      opens++;
    },
    close: () => {
      closes++;
    },
  };
  try {
    await act(async () =>
      root.render(
        <AgentTrace
          {...props}
          {...parityNames}
          thinking={thinking}
          thinkingActions={thinkingActions}
        />,
      ),
    );
    await act(async () =>
      host.querySelector<HTMLButtonElement>(".band-plugin-react-trace-think")?.click(),
    );
    expect(host.textContent).toContain("synthetic sentinel");
    await act(async () => root.render(<AgentTrace {...props} {...parityNames} />));
    expect(host.textContent).not.toContain("synthetic sentinel");
    expect(closes).toBe(1);
    await act(async () =>
      root.render(
        <AgentTrace
          {...props}
          {...parityNames}
          thinking={thinking}
          thinkingActions={thinkingActions}
        />,
      ),
    );
    expect(host.querySelector(".band-plugin-react-trace-thought")).toBeNull();
    expect(opens).toBe(1);
  } finally {
    await act(async () => root.unmount());
  }
});
