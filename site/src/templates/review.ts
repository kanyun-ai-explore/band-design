import type { LayoutTemplate } from "./types";

/** 取自文档写作工坊。 */
export const review: LayoutTemplate = {
  id: "review",
  zh: "评审型",
  blurb: "稿子在中间，对话与意见、动态在右边；写文档、出方案的多人评审",
  layout: "flow",
  panels: { left: ["stages", "artifacts"], right: ["activity"] },
  views: `views:
  layout: flow
  panels:
    left: [stages, artifacts]
    # 意见并进对话：右栏的「对话」带「全部 / 未解决 N」，不再单开意见栏
    right: [activity]
  artifactTypes:
    brief: { viewer: text }
    draft: { viewer: text, anchors: [text-range], edit: true }
    final: { viewer: text, anchors: [text-range] }
  plugins:
    - ./views/example`,
  notes: [
    "左栏是流程，每个阶段下面挂它交出的产物；中间是查看器；右栏是「对话 · 动态」两个标签，意见在对话里，行尾「未解决 N」只看没关闭的。",
    "文字产物用 text 查看器，意见锚在选中的一段字上（text-range）。",
    "输入产物（brief）只读，不挂锚点；稿子与终稿挂锚点。",
  ],
  pick: [
    "人主要在多份产物、多个阶段之间来回评审。",
    "产物是文字，评审意见要落到具体一段上。",
    "有「谁来批准」的环节，需要流程栏与批准面板常驻。",
  ],
  skip: [
    { text: "人只是和 Agent 一来一回改同一份东西，不需要流程栏占位：", to: "chat" },
    { text: "产物按镜头排开、要看媒体：", to: "storyboard" },
    { text: "被评的是一个能点的 Web 应用而不是文字：", to: "app-walk" },
  ],
};
