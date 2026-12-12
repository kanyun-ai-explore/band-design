import { expect, it } from "vitest";
import type { ThinkingView } from "./thinking";
import { trailOf } from "./trail";

it("已结束回合只展示已收口的段，未封存live段不画也不伪造成done", () => {
  const thinking: ThinkingView = {
    segments: [
      { seq: 0, state: "live", startedAt: "2026-01-01T00:00:00Z" },
      { seq: 1, state: "truncated", ms: 1000 },
      { seq: 2, state: "withheld", ms: 1000 },
    ],
  };
  const trail = trailOf(
    {
      current: null,
      last: { number: 1, summary: "已结束", at: "2026-01-01T00:00:03Z", outcome: "delivered" },
      queue: [],
    },
    {
      elapsed: null,
      name: (id) => id,
      stageName: (id) => id,
      subsOpen: true,
      allLog: false,
      thinking,
    },
  );
  const rows = trail?.items.flatMap((item) => item.thinkingGroup?.rows ?? []);
  expect(rows?.map((row) => row.segment.state)).toEqual(["truncated", "withheld"]);
  expect(thinking.segments[0]?.state).toBe("live");
});
