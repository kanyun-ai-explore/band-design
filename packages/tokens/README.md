# @kanyun-ai-infra/band-tokens

Band Design 的样式包：设计 token（颜色、字、间距、圆角、阴影、动效、层级）、基础组件与表单控件的类名样式、Band 标志，以及工坊曲风 icon 与 Agent 乐器头像。

`band-design` 里的展示组件靠这里的类名出样式，用它们时要一起引这两份 CSS。

```css
@import "@kanyun-ai-infra/band-tokens/tokens.css";
@import "@kanyun-ai-infra/band-tokens/components.css";
```

| 子路径 | 内容 |
|---|---|
| `tokens.css` | `:root` 上的 CSS 变量，浅色与深色两套（`prefers-color-scheme` 与 `data-theme`） |
| `components.css` | 基础组件与表单控件的类名样式，只读 `tokens.css` 里的变量 |
| `assets/logo/*` | 标志：完整、紧凑、横排，浅深各一份 SVG |
| `assets/genres/*` | 工坊曲风 icon，`index.json` 是清单 |
| `assets/instruments/*` | Agent 乐器头像，`index.json` 是清单 |

规范与每个组件的用法见 Band Design 站。
