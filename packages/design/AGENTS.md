# band-design

Band Design 组件包（npm 包名 `band-design`）。

## 规则

- 根入口提供全部基础组件、协作展示件与 Markdown 能力；`/components` 不加载 Markdown 解析，`/markdown` 提供显示、摘要、输入与预览，`/display` 只放不依赖 React 的纯函数与辅助工具。
- 行为（焦点、键盘、读屏、开合与选中状态）默认取自 `@ui-sdk/react`，在它的部件上包一层；样式与交互归 Band Design 自己，不用 UI SDK 的默认外观；UI SDK 没有的行为才自己写。
- 只放只认 props 的展示件：不读业务 ctx、不发网络请求、不依赖 Band 协议或运行时包。
- `react`、`react-dom`、`lucide-react` 与 `@kanyun-ai-infra/band-tokens` 声明在 `peerDependencies` 中，产物里外置 `react` / `react-dom`；SVG 图形资源在构建时以 dataurl 内联。
- 导出面只增不减：新增组件导出需同步登记到设计站 `site/src/registry.ts` 与对应 `components/<slug>.md`（或说明豁免原因），由根仓 `pnpm check` 校验。
- `ProjectCard`（`file-card/`）：一个项目一张卡，沿用 `FileCard` 的几何与选中圈，项目色按 id 取 `--av1`…`--av5`，只认 props。
- 由本仓 [Release Packages](../../.github/workflows/release.yml) 按依赖顺序发布（先 `@kanyun-ai-infra/band-tokens`，再 `band-design`）。
