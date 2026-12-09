# @kanyun-ai-infra/band-tokens

Band Design token（`src/tokens.css`）、基础组件与表单控件样式（`src/components.css`）、标志文件（`assets/logo/`）、工坊曲风 icon（`assets/genres/`）与 Agent 乐器头像（`assets/instruments/`）。

- 由本仓 `scripts/release-packages.mjs` 与 `band-design` 同批打包发布：`src/*.css` 打包时去掉注释、`assets/*/README.md` 与 `assets/*/preview-*.png` 不随包发布，其余原样打包。
- 改令牌值时同步检查设计站规范文档，并运行根仓 `pnpm check`（含对比度、字体与动效门禁）。
- 本仓是公开仓库，所有源码与注释不写内部流程编号、评审记录或内网地址。
