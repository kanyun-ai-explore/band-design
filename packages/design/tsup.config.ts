import { defineConfig } from "tsup";
import { injectCss } from "../../scripts/tsup-inject-css";
import { CSS_ENTRIES } from "./tsup.entries";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    components: "src/components.ts",
    markdown: "src/markdown/index.ts",
    display: "src/display.ts",
  },
  format: ["esm"],
  dts: true,
  clean: true,
  external: ["react", "react-dom"],
  // `@kanyun-ai-infra/band-tokens` 声明在 peerDependencies 中（供宿主加载 CSS token），但 SVG 图形需按 dataurl 内联进产物，
  // 避免在纯 ESM / 无资源 loader 的消费环境中残留裸 `.svg` 导入。
  noExternal: [/^@kanyun-ai-infra\/band-tokens\/assets\//],
  loader: { ".svg": "dataurl" },
  // CSS 按入口随 JS 注入；若构建器今后产出共享 CSS chunk，injectCss 保持报错，不静默漏样式。
  onSuccess: async () => injectCss("dist", CSS_ENTRIES),
});
