# band-design

Band Design 的 React 组件，包括面板、状态、设置表单、消息和 Markdown 展示。Band 插件在宿主里共享这些组件。独立 React 应用需要引入 Band Design 的令牌和基础样式。

```sh
npm install band-design @kanyun-ai-infra/band-tokens
```

```tsx
import "@kanyun-ai-infra/band-tokens/tokens.css";
import "@kanyun-ai-infra/band-tokens/components.css";
import { PaneHeader } from "band-design";

export function ReviewHeader() {
  return <PaneHeader title="意见" />;
}
```

### 流程进度

传入宿主 `ProjectSummary.flow`，无需再读取阶段或计算权限。`StageTrack` 的默认 `md` 档显示阶段名和当前状态，`sm` 档只画进度；窄栏可并列使用 `<StageWord flow={flow} statusOnly />`。进度图的可访问名称已包含完整步数和当前状态，`StageWord` 不重复朗读。没有 `flow` 时保留页面原有的状态展示。

- [Band Design 设计规范、组件与示例](https://kanyun-ai-explore.github.io/band-design/)
- [设计规范站源码](https://github.com/kanyun-ai-explore/band-design)

Apache-2.0
