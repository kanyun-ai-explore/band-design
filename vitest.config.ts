import { defineConfig } from "vitest/config";

// 类名组件的 DOM 行为测试：渲染组件页上的示例 HTML（`site/src/specimens.ts`），用 user-event 按键、点击。
// 与 `pnpm test`（node --test）分开跑：`pnpm test:behavior`。
export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["site/src/behavior/**/*.test.tsx"],
    setupFiles: ["site/src/behavior/setup.ts"],
  },
});
