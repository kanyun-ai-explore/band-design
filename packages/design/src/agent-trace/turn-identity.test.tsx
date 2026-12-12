// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { AgentTrace } from "./index";
import { parityCases, parityNames } from "./parity-cases";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("跨回合相同段号不继承展开或显示全部，也不自动读取新段", async () => {
  const fixture = parityCases.runningSteps;
  if (!fixture?.turn.current) throw new Error("missing current fixture");
  const next = {
    ...fixture.turn,
    current: { ...fixture.turn.current, changeRequestId: "request-b", number: 3 },
  };
  const thinking = {
    segments: [
      {
        seq: 0,
        state: "done" as const,
        ms: 1000,
        body: Array.from({ length: 12 }, () => "虚构示例").join("\n"),
        chars: 100,
      },
    ],
  };
  let opened = 0;
  let closed = 0;
  const thinkingActions = {
    open: () => {
      opened++;
    },
    close: () => {
      closed++;
    },
  };
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () =>
      root.render(
        <AgentTrace
          {...fixture}
          {...parityNames}
          thinking={thinking}
          thinkingActions={thinkingActions}
        />,
      ),
    );
    await act(async () =>
      host.querySelector<HTMLButtonElement>(".band-plugin-react-trace-think")?.click(),
    );
    await act(async () =>
      host
        .querySelector<HTMLButtonElement>(".band-plugin-react-trace-thought-foot button")
        ?.click(),
    );
    expect(
      host.querySelector(".band-plugin-react-trace-thought-body")?.hasAttribute("data-clamp"),
    ).toBe(false);
    await act(async () =>
      root.render(
        <AgentTrace
          {...fixture}
          turn={next}
          {...parityNames}
          thinking={thinking}
          thinkingActions={thinkingActions}
        />,
      ),
    );
    expect(host.querySelector(".band-plugin-react-trace-thought")).toBeNull();
    expect(opened).toBe(1);
    expect(closed).toBe(1);
    await act(async () =>
      host.querySelector<HTMLButtonElement>(".band-plugin-react-trace-think")?.click(),
    );
    expect(opened).toBe(2);
    expect(
      host.querySelector(".band-plugin-react-trace-thought-body")?.hasAttribute("data-clamp"),
    ).toBe(true);
  } finally {
    await act(async () => root.unmount());
  }
});
