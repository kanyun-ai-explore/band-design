import type { LayoutTemplate } from "./types";

/** 取自视频示例工坊。 */
export const storyboard: LayoutTemplate = {
  id: "storyboard",
  zh: "视频分镜型",
  blurb: "脚本、分镜、成片三种产物，意见按镜头与时间码落",
  layout: "flow",
  panels: { right: [{ threads: { filterBy: "entity" } }, "activity", "turn-trace"] },
  views: `views:
  layout: flow
  panels:
    right: [{ threads: { filterBy: entity } }, activity, turn-trace]
  artifactTypes:
    script: { viewer: text, anchors: [text-range] }
    storyboard: { viewer: shots, anchors: [timecode, shot] }
    cut: { viewer: media, anchors: [timecode] }
  plugins:
    - ./views/example`,
  notes: [
    "只改右栏，左栏沿用 flow 默认的流程与产物列表。",
    "意见面板按实体过滤（filterBy: entity）：看哪个镜头就只列那个镜头的意见。",
    "脚本用 text、分镜用 shots、成片用 media；锚点含时间码（timecode）与镜头（shot）。",
  ],
  pick: [
    "产物是脚本、分镜、成片这条线，要在时间轴或镜头上落意见。",
    "同一份产物下有很多实体（镜头）要逐个看。",
    "需要媒体播放与逐镜头的预览。",
  ],
  skip: [
    { text: "产物全是文字：", to: "review" },
    { text: "被评的是一个 Web 应用：", to: "app-walk" },
  ],
};
