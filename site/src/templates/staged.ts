import type { LayoutTemplate } from "./types";

/** 取自分阶段示例工坊（另有 activity，这里写最小形）。 */
export const staged: LayoutTemplate = {
  id: "staged",
  zh: "流程分阶段型",
  blurb: "几个阶段，每段产出不同类型的产物，各配各的查看器",
  layout: "flow",
  panels: { left: ["stages", "artifacts"], right: ["threads"] },
  views: `views:
  layout: flow
  panels: { left: [stages, artifacts], right: [threads] }
  artifactTypes:
    brief: { viewer: text, anchors: [text-range] }
    notes: { viewer: text, anchors: [text-range] }
    doc: { viewer: external, anchors: [external-block] }
  plugins:
    - ./views/example`,
  notes: [
    "右栏只留意见（threads）：产物多、阶段多时，先把宽度让给查看器。",
    "每种产物类型各配查看器：文字用 text，外部文档用 external（锚点 external-block）。",
    "右栏可另加 activity；工具产物用 tool-pack 查看器、dom 与 entity 锚点。回合的进度在对话里 Rondo 的卡片上，不另占面板。",
  ],
  pick: [
    "流程分好几段，每一段产出不同类型的产物。",
    "产物需要不同的查看器：文字、外部文档、工具。",
    "评审意见要锚到具体的块或一段字。",
  ],
  skip: [
    { text: "只有稿子一种产物、重点是文字评审：", to: "review" },
    { text: "产物按镜头排开、要看媒体：", to: "storyboard" },
    { text: "只想边聊边改：", to: "chat" },
  ],
};
