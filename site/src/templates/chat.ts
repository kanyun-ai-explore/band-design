import type { LayoutTemplate } from "./types";

/** 取自几个 chat 布局的示例工坊（只写 layout，或再加产物配置与停靠区插件）。 */
export const chat: LayoutTemplate = {
  id: "chat",
  zh: "对话型",
  blurb: "左边是对话，主区放产物，几个阶段时顶上收成一条流程；边聊边改一份东西",
  layout: "chat",
  panels: null,
  views: `views:
  layout: chat
  # 用 chat 预设：左栏对话流和发送框，主区顶上是收成一条的流程，在灰底上、白纸上方（只有一个阶段时不画）；没有右栏。
  # 版本与出处在白纸里标题行的右端。
  # 产物要在主区里实时预览时，给产物类型写查看器与 live（下面是一种写法）。
  artifactTypes:
    site: { viewer: web, live: preview, edit: true }
  plugins:
    - ./views/example`,
  notes: [
    "左栏 372 宽，对话流在上、发送框跟在下面（锁定条目，不用写）。",
    "流程收成主区顶上的一条，只有一个阶段时不画；点其中一个阶段可在停靠区打开它的界面。",
    "最简的写法只写 layout: chat，其余全用默认。",
  ],
  pick: [
    "人和 Agent 一来一回地改同一份东西。",
    "阶段少，流程条够用，不需要常驻的流程与产物列表。",
    "产物要边改边看，主区给预览。",
  ],
  skip: [
    { text: "多份产物、多个阶段之间要来回评审：", to: "review" },
    { text: "流程分好几段，每段产物不同、各配查看器：", to: "staged" },
  ],
};
