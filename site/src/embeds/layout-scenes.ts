/**
 * 项目页示意图的场景：每个场景给出画框大小和每一块的位置（真实像素，取自 band-shell / band-layouts /
 * band-project 的样式），示意图按这些数缩放后画出来，块与块之间的移动就是界面在不同宽度、不同指针、
 * 不同状态下真实的重排。数值改了要回头核对那几个插件的 CSS。
 *
 * 骨架照「页面模式 · 工作台」：外壳侧栏 248；主区一张白纸（上下 10、右 12，圆角 14）；纸里项目页头一行 48，
 * 分身份、当前产物、项目三区，「提意见」固定在当前产物区；下面是工坊布局的栏：流程栏、主区、对话。
 * 这一回合的进度在对话里 Rondo 的卡片上，停止在发送键上；看不到流程栏时输入框上方多一行项目进度入口。
 */

/** 示意图里的一块。`kind` 决定块里画什么。 */
export type BlockId = "side" | "head" | "left" | "top" | "center" | "right" | "sheet" | "scrim";

export type BlockKind =
  | "side"
  | "head"
  | "phead"
  | "flow"
  | "rail"
  | "strip"
  | "viewer"
  | "chat"
  | "sheet"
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
  /** 页头：侧栏收起，左端多一个展开键。 */
  collapsed?: boolean;
  /** 对话：Rondo 在做（卡片上是这一回合的清单，发送键变停止，下面有排队的）。 */
  working?: boolean;
  /** 对话：输入框上方的项目进度入口（看不到流程栏时才有）。 */
  progress?: boolean;
  /** 主区：在看旧版本（版本切换停在旧版，底部浮一条「发起新版」）。 */
  old?: boolean;
  /** 主区：这一阶段交出多份产物，标题行是文件夹页签。 */
  multi?: boolean;
  /** 主区：chat 布局，灰底顶上一行阶段标签（「工作 · 已完成」）。 */
  stageChip?: boolean;
  /** 对话：独占一栏时的页头「对话」加「全部 / 未解决」分段（chat 布局、手机）。 */
  lead?: boolean;
}

/** 场景里的一处标注：图上画一个编号，说明里同号的一条写这里是什么。坐标是画框坐标。 */
export interface Mark {
  x: number;
  y: number;
  text: string;
  /** 箭头朝向：标注在目标的哪一边。 */
  side?: "left" | "right" | "up" | "down";
}

/** 场景按画框分组：同一组里画框大小不变，只换状态；换组时画框才变。 */
export type GroupId = "wide" | "narrow" | "phone";

export const GROUPS: { id: GroupId; label: string }[] = [
  { id: "wide", label: "宽屏 1440" },
  { id: "narrow", label: "1280 以下" },
  { id: "phone", label: "手机 390" },
];

export interface Scene {
  id: string;
  group: GroupId;
  /** 场景按钮上的短名（组内）。 */
  tab: string;
  /** 场景下面的一句说明。 */
  caption: string;
  /** 画框：设备的宽高（真实像素）。 */
  frame: { w: number; h: number; phone?: boolean };
  /** 粗指针（触屏）：控件按触屏档画，命中区补到 44。 */
  touch?: boolean;
  /** 这个场景里看得见的块；没列出的块收起。 */
  blocks: Partial<Record<BlockId, Block>>;
  marks?: Mark[];
}

/** 块的名字，顺序固定：图上的块名与窄屏下「这一屏」一行都用它。 */
export const LEGEND: { id: BlockId; label: string }[] = [
  { id: "side", label: "侧栏" },
  { id: "head", label: "项目页头" },
  { id: "left", label: "流程栏" },
  { id: "center", label: "主区" },
  { id: "right", label: "对话" },
  { id: "sheet", label: "进度和产物" },
];

const W = 1440;
const H = 900;
const NARROW = 1200;
const HEAD_H = 48;
const IN = 16;
const CHAT_W = 352;
const FLOW_W = 260;
const RAIL_W = 44;

interface DeskOpts {
  w?: number;
  collapsed?: boolean;
  flow?: "open" | "rail" | "none";
  chat?: "right" | "left";
  working?: boolean;
  old?: boolean;
  multi?: boolean;
}

function desktop(o: DeskOpts = {}): Partial<Record<BlockId, Block>> {
  const fw = o.w ?? W;
  const px = o.collapsed ? 12 : 248;
  const x0 = px + IN;
  const x1 = fw - 12 - IN;
  // 页头一行 48，离纸的上沿 4：按钮（32 高，在行里居中）到纸上沿看起来是 12
  const HEAD_Y = 14;
  const by = HEAD_Y + HEAD_H + 4;
  const bh = H - 10 - by - 12;
  const b: Partial<Record<BlockId, Block>> = {};
  if (!o.collapsed) b.side = { kind: "side", x: 0, y: 0, w: 248, h: H, dim: "248" };
  b.head = { kind: "head", x: x0, y: HEAD_Y, w: x1 - x0, h: HEAD_H, dim: "48", collapsed: o.collapsed };
  const flow = o.flow ?? "open";
  const chatLeft = o.chat === "left";
  let cx = x0;
  if (chatLeft) {
    b.left = {
      kind: "chat",
      x: x0,
      y: by,
      w: 372 - 12,
      h: bh,
      dim: "372",
      working: o.working,
      lead: true,
    };
    cx = x0 + 372;
  } else if (flow === "open") {
    b.left = { kind: "flow", x: x0, y: by, w: FLOW_W - 12, h: bh, dim: String(FLOW_W) };
    cx = x0 + FLOW_W;
  } else if (flow === "rail") {
    b.left = { kind: "rail", x: x0, y: by, w: RAIL_W - 8, h: bh };
    cx = x0 + RAIL_W;
  }
  const rightW = chatLeft ? 0 : CHAT_W;
  // chat 布局：主区灰底上、白纸上方一行流程条，流程看得见，所以输入框上方不画进度入口
  b.center = {
    kind: "viewer",
    x: cx,
    y: by,
    w: x1 - rightW - cx,
    h: bh,
    dim: "≥ 400",
    old: o.old,
    multi: o.multi,
    stageChip: chatLeft,
  };
  if (!chatLeft)
    b.right = {
      kind: "chat",
      x: x1 - CHAT_W + 12,
      y: by,
      w: CHAT_W - 12,
      h: bh,
      dim: String(CHAT_W),
      working: o.working,
      progress: flow !== "open",
    };
  return b;
}

// 手机（≤ 860 侧栏变抽屉；< 600 进手机档）：纸铺满；页头一行「☰ 状态 项目名 ⌄ ⋯」，对话先出来，
// 输入框上方常驻项目进度入口，点开是「进度和产物」抽屉。
const PW = 390;
const PH = 844;
function phone(o: { sheet?: boolean; drawer?: boolean; working?: boolean } = {}) {
  const b: Partial<Record<BlockId, Block>> = {
    head: { kind: "phead", x: 0, y: 46, w: PW, h: 52, dim: "52" },
    right: {
      kind: "chat",
      x: 0,
      y: 100,
      w: PW,
      h: PH - 100 - 22,
      dim: "100%",
      progress: true,
      working: o.working,
      lead: true,
    },
  };
  if (o.sheet || o.drawer) b.scrim = { kind: "scrim", x: 0, y: 0, w: PW, h: PH };
  if (o.sheet) b.sheet = { kind: "sheet", x: 0, y: 330, w: PW, h: PH - 330 };
  if (o.drawer) b.side = { kind: "side", x: 0, y: 0, w: 320, h: PH, dim: "320" };
  return b;
}

const CHAT_X = W - 12 - IN - CHAT_W + 12;

export const SCENES: Scene[] = [
  {
    id: "wide",
    group: "wide",
    tab: "默认",
    caption:
      "宽档：侧栏、项目页头、流程栏、主区、对话并排，主区一张白纸。页头只有一行 48，分身份、当前产物、项目三区，「提意见」固定在当前产物区。",
    frame: { w: W, h: H },
    blocks: desktop(),
    marks: [{ x: 1068, y: 38, text: "提意见：任何宽度都在这里", side: "right" }],
  },
  {
    id: "working",
    group: "wide",
    tab: "Rondo 在做",
    caption:
      "这一回合做到哪了，写在对话里 Rondo 的卡片上：一张简单清单，加「执行过程」。框空着时发送键变成停止，全页只有这一个停止；后来排队的整组排在卡片下面。",
    frame: { w: W, h: H },
    blocks: desktop({ working: true }),
    marks: [
      { x: CHAT_X - 14, y: 548, text: "这一回合的进度", side: "right" },
      { x: 1352, y: 842, text: "停止在发送键上", side: "right" },
    ],
  },
  {
    id: "old",
    group: "wide",
    tab: "看旧版",
    caption:
      "版本在主区标题行右端一步一版地翻。看旧版时正文不变成只读提示，内容区底部浮一条「发起新版」；意见照样能提，钉在正在看的这一版上。",
    frame: { w: W, h: H },
    blocks: desktop({ old: true }),
    marks: [
      { x: 958, y: 116, text: "版本切换", side: "up" },
      { x: 784, y: 800, text: "底部悬浮条「发起新版」", side: "down" },
    ],
  },
  {
    id: "multi",
    group: "wide",
    tab: "多份产物",
    caption:
      "一个阶段交出几份产物时，主区标题行变成文件夹页签：选中的那一页和下面的纸连成一张，名字就写在页签上；版本、出处、时间仍在这一行右端。",
    frame: { w: W, h: H },
    blocks: desktop({ multi: true }),
    marks: [{ x: 792, y: 94, text: "文件夹页签：一份产物一页", side: "left" }],
  },
  {
    id: "chat-layout",
    group: "wide",
    tab: "对话在左",
    caption:
      "chat 布局：对话组件全站只有一种，工坊只决定它放在哪一栏。建站、自由创作把对话放在左边 372，页头写「对话」，右边是「全部 / 未解决」，意见就在对话里；流程条在主区灰底上、白纸上方。",
    frame: { w: W, h: H },
    blocks: desktop({ chat: "left", flow: "none" }),
  },
  {
    id: "below-1280",
    group: "narrow",
    tab: "收起侧栏",
    caption:
      "窗口不到 1280，进项目页自动收起侧栏，页头左端多一个展开键；各栏拿回 248，位置不变。",
    frame: { w: NARROW, h: H },
    blocks: desktop({ w: NARROW, collapsed: true }),
  },
  {
    id: "rail",
    group: "narrow",
    tab: "收起流程栏",
    caption:
      "流程栏收成一条窄轨。看不到流程栏时，输入框上方多一行项目进度入口：走到哪个阶段、产物在哪，点开就是流程。看得见流程栏时这一行不画。",
    frame: { w: NARROW, h: H },
    blocks: desktop({ w: NARROW, collapsed: true, flow: "rail" }),
    marks: [{ x: 862, y: 720, text: "项目进度入口", side: "right" }],
  },
  {
    id: "touch",
    group: "narrow",
    tab: "触屏",
    caption:
      "宽度定版式，指针定尺寸：同样 1200 宽，换成手指操作时版式不动，控件按触屏档放大（sm 30 · md 36 · lg 44），点击区靠透明命中区补到 44；悬停才出的动作一直显示。",
    frame: { w: NARROW, h: H },
    touch: true,
    blocks: desktop({ w: NARROW, collapsed: true, flow: "rail" }),
    marks: [{ x: 1040, y: 100, text: "控件 36，命中区 44", side: "up" }],
  },
  {
    id: "phone",
    group: "phone",
    tab: "对话",
    caption:
      "手机先给对话：页头一行「☰ 项目名 ⌄ 第 N 版 ⋯」，下面是对话，右上角「全部 / 未解决」，意见就在对话里；输入框上方常驻项目进度入口。",
    frame: { w: PW, h: PH, phone: true },
    touch: true,
    blocks: phone(),
  },
  {
    id: "phone-sheet",
    group: "phone",
    tab: "进度和产物",
    caption:
      "点进度入口，从底部拉起「进度和产物」：按阶段列出每份产物，点一份就打开它。拉满时不带边框，铺满整屏。",
    frame: { w: PW, h: PH, phone: true },
    touch: true,
    blocks: phone({ sheet: true }),
  },
  {
    id: "phone-drawer",
    group: "phone",
    tab: "侧栏抽屉",
    caption:
      "侧栏变成从左边滑出的抽屉，宽 min(320, 86%)，背后压一层遮罩，点遮罩收回。",
    frame: { w: PW, h: PH, phone: true },
    touch: true,
    blocks: phone({ drawer: true }),
  },
];
