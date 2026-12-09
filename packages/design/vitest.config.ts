import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    exclude: ["**/node_modules/**", "**/dist/**"],
    environment: "node",
    setupFiles: ["./vitest.setup.ts"],
    hookTimeout: 30_000,
    testTimeout: 30_000,
  },
});
