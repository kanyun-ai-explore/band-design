import type { LayoutTemplate } from "./types";

/** 取自网页应用走查工坊。 */
export const appWalk: LayoutTemplate = {
  id: "app-walk",
  zh: "Web 应用走查型",
  blurb: "中间是被测的 Web 应用，点选页面元素提意见",
  layout: "flow",
  panels: { left: ["stages", "artifacts"], right: [{ chat: { filterBy: "entity" } }, "activity"] },
  views: `views:
  layout: flow
  panels:
    left: [stages, artifacts]
    # 意见并进对话，按页面上点中的元素筛
    right: [{ chat: { filterBy: entity } }, activity]
  artifactTypes:
    app: { viewer: web-app, anchors: [dom] }
    interim: { viewer: text }
    summary: { viewer: text, anchors: [text-range] }
    tracker: { viewer: text, anchors: [text-range] }
  plugins:
    - ./views/example`,
  notes: [
    "app 产物用 web-app 查看器：iframe 打开被测地址，经走查 SDK 点选，意见是 dom 锚点。",
    "中途汇总、总结与跟踪表是文字产物，用 text 查看器。",
    "摆法与评审型相同，差别在产物类型与查看器。",
  ],
  pick: ["要在一个真实运行的 Web 应用上点选页面元素提意见。", "被测应用能加一段走查 SDK。"],
  skip: [
    { text: "被评的是文字稿：", to: "review" },
    { text: "被评的是视频或分镜：", to: "storyboard" },
  ],
};
