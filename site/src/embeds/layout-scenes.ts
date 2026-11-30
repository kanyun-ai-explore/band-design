/**
 * 项目页示意图的场景：每个场景给出画框大小和每一块的位置（真实像素，取自 band-shell / band-layouts /
 * band-project 的样式），示意图按这些数缩放后画出来，块与块之间的移动就是界面在不同宽度、不同布局下
 * 真实的重排。数值改了要回头核对那几个插件的 CSS。
 * 项目页示意图的场景表，原件是旧 VitePress 站的 `scenes.ts`（已随站删除，这里是唯一一份）。
 */

/** 示意图里的一块。`kind` 决定块里画什么。 */
export type BlockId =
  | "side"
  | "mhead"
  | "head"
  | "seg"
  | "left"
  | "top"
  | "center"
  | "right"
  | "turn"
  | "scrim";

export type BlockKind =
  | "side"
  | "mhead"
  | "head"
  | "seg"
  | "flow"
  | "chat"
  | "strip"
  | "viewer"
  | "board"
  | "threads"
  | "turn"
  | "scrim";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Block extends Rect {
  kind: BlockKind;
  /** 标在块角上的尺寸，例如「260」「≥ 400」。 */
  dim?: string;
  /** 分段切换里选中的是第几个。 */
  pick?: number;
}

export interface Scene {
  id: string;
  /** 场景按钮上的短名。 */
  tab: string;
  /** 场景下面的一句说明。 */
  caption: string;
  /** 画框：设备的宽高（真实像素）。 */
  frame: { w: number; h: number; phone?: boolean };
  /** 这个场景里看得见的块；没列出的块收起。 */
  blocks: Partial<Record<BlockId, Block>>;
}

/** 图例：示意图上方那一排，顺序固定。 */
export const LEGEND: { id: BlockId; label: string }[] = [
  { id: "side", label: "侧栏" },
  { id: "head", label: "项目头" },
  { id: "left", label: "左栏" },
  { id: "top", label: "流程条" },
  { id: "center", label: "主区" },
  { id: "right", label: "右栏" },
  { id: "turn", label: "回合栏" },
  { id: "seg", label: "分段切换" },
];

// 桌面：外壳侧栏 248，主区是一张纸（上下 10、右 12 的边距，圆角 14），纸里项目头约 60 高，
// 下面三栏：左 260（含 8 间距）、中栏凹底卡片至少 400、右 352（含 8 间距），底部回合栏。
const W = 1440;
const H = 900;
const PAPER = { x: 248, y: 10, w: W - 248 - 12, h: H - 20 };
const IN = 16;
const BODY_Y = 76;
const TURN_H = 34;
const BODY_H = PAPER.y + PAPER.h - BODY_Y - TURN_H - 12;
const TURN_Y = BODY_Y + BODY_H + 6;

function desktop(collapsed: boolean, mode: "flow" | "chat" | "board" | "artifact") {
  const px = collapsed ? 12 : PAPER.x;
  const pw = W - px - 12;
  const x0 = px + IN;
  const x1 = px + pw - IN;
  const top = collapsed ? 54 : 0; // 侧栏收起后，纸顶上多一行「◧ 项目」
  const b: Partial<Record<BlockId, Block>> = {};
  if (!collapsed) b.side = { kind: "side", x: 0, y: 0, w: 248, h: H, dim: "248" };
  else b.mhead = { kind: "mhead", x: px + 8, y: PAPER.y + 6, w: 220, h: 40 };
  b.head = { kind: "head", x: x0, y: PAPER.y + 10 + top, w: x1 - x0, h: 50 };
  const by = BODY_Y + top;
  const bh = BODY_H - top;
  const leftW = mode === "chat" ? 372 : mode === "flow" ? 260 : 0;
  const rightW = mode === "chat" ? 0 : 352;
  const cx = x0 + leftW;
  const cw = x1 - rightW - cx;
  if (leftW) {
    b.left = {
      kind: mode === "chat" ? "chat" : "flow",
      x: x0,
      y: by,
      w: leftW - 8,
      h: bh,
      dim: String(leftW),
    };
  }
  const strip = mode === "chat" || mode === "board";
  if (strip) b.top = { kind: "strip", x: cx + 14, y: by + 10, w: Math.min(360, cw - 28), h: 30 };
  b.center = {
    kind: mode === "board" ? "board" : "viewer",
    x: cx,
    y: by,
    w: cw,
    h: bh,
    dim: mode === "artifact" ? "1fr" : "≥ 400",
  };
  if (rightW)
    b.right = { kind: "threads", x: x1 - rightW + 8, y: by, w: rightW - 8, h: bh, dim: "352" };
  if (mode !== "artifact") b.turn = { kind: "turn", x: x0, y: TURN_Y, w: x1 - x0, h: TURN_H - 6 };
  return b;
}

// 手机（≤ 860）：侧栏变抽屉，纸铺满、不留边；项目头折行，下面一条分段切换「流程 / 产物 / 意见」，一次只显示一栏。
const PW = 390;
const PH = 844;
function phone(pick: 0 | 1 | 2, drawer = false): Partial<Record<BlockId, Block>> {
  const b: Partial<Record<BlockId, Block>> = {
    mhead: { kind: "mhead", x: 10, y: 50, w: 160, h: 40 },
    head: { kind: "head", x: 14, y: 96, w: PW - 28, h: 92 },
    seg: { kind: "seg", x: 16, y: 196, w: PW - 32, h: 34, pick },
  };
  const pane = { x: 0, y: 240, w: PW, h: PH - 240 - 30, dim: "100%" };
  if (pick === 0) b.left = { kind: "flow", ...pane };
  if (pick === 1) b.center = { kind: "viewer", ...pane };
  if (pick === 2) b.right = { kind: "threads", ...pane };
  if (drawer) {
    b.scrim = { kind: "scrim", x: 0, y: 0, w: PW, h: PH };
    b.side = { kind: "side", x: 0, y: 0, w: 300, h: PH, dim: "300" };
  }
  return b;
}

export const SCENES: Scene[] = [
  {
    id: "flow-1440",
    tab: "flow · 1440",
    caption:
      "flow 布局：侧栏、左栏（流程与产物）、主区（查看器）、右栏（意见与动态）并排，底部一条回合栏。",
    frame: { w: W, h: H },
    blocks: desktop(false, "flow"),
  },
  {
    id: "flow-1200",
    tab: "1280 以下",
    caption: "屏宽不到 1280 时，进项目页自动收起侧栏，三栏拿回 248px；左上角一个按钮随时展开。",
    frame: { w: 1200, h: H },
    blocks: (() => {
      const b = desktop(true, "flow");
      // 1200 宽：整体左移，右栏贴右边
      const shift = W - 1200;
      for (const k of ["right"] as const) if (b[k]) b[k] = { ...b[k], x: b[k].x - shift };
      if (b.center) b.center = { ...b.center, w: b.center.w - shift };
      for (const k of ["head", "turn"] as const) if (b[k]) b[k] = { ...b[k], w: b[k].w - shift };
      return b;
    })(),
  },
  {
    id: "phone-viewer",
    tab: "860 以下",
    caption:
      "手机上一次只看一栏：项目头折成两行，下面换成「流程 / 产物 / 意见」分段切换，默认停在产物。",
    frame: { w: PW, h: PH, phone: true },
    blocks: phone(1),
  },
  {
    id: "phone-threads",
    tab: "切到意见",
    caption: "切到「意见」，右栏铺满全宽。没显示的两栏只是藏起来，草稿、滚动位置、勾选都还在。",
    frame: { w: PW, h: PH, phone: true },
    blocks: phone(2),
  },
  {
    id: "phone-drawer",
    tab: "侧栏抽屉",
    caption: "侧栏变成从左边滑出的抽屉，宽 300（不超过屏宽的 86%），背后压一层遮罩，点遮罩收回。",
    frame: { w: PW, h: PH, phone: true },
    blocks: phone(1, true),
  },
  {
    id: "chat-1440",
    tab: "chat",
    caption:
      "chat 布局（建站、自由创作）：左栏换成 372 宽的对话流和发送框，流程收成主区顶上的一条。",
    frame: { w: W, h: H },
    blocks: desktop(false, "chat"),
  },
  {
    id: "board-1440",
    tab: "board",
    caption: "board 布局：主区换成按扇出键或实体排的看板，流程条在上，右栏照旧是意见与动态。",
    frame: { w: W, h: H },
    blocks: desktop(false, "board"),
  },
  {
    id: "artifact-1440",
    tab: "产物页",
    caption: "产物页：只有一份产物，查看器占满左边，右边是这份产物上的意见。分享链接打开的也是它。",
    frame: { w: W, h: H },
    blocks: desktop(false, "artifact"),
  },
];
