/**
 * Band 自画图标：lucide 没有、或有但意思不对的才画在这里。
 * 标准照 lucide：24 网格、四边留 2、线宽不写进图形（交给 `Icon` 包装）、圆头圆角、只用 currentColor。
 * 实心只在三处：终态（已完成、失败）、品牌符头（新结果的点）、乐谱记号（电平条、延长记号）。
 *
 * 每个都是 `LucideIcon`，用法与 lucide 一样：`<Icon icon={Fermata} />`。
 * 状态符号 `.glyph.*` 在 tokens 的 components.css 里用同一组路径做遮罩，`band-icons.test.ts` 核对两边一致。
 */
import { type IconNode, createLucideIcon } from "lucide-react";

const FILL = { fill: "currentColor", stroke: "none" } as const;
/** 实心上的镂空：用面板色画在实心上（遮罩版改成真镂空）。 */
const ON = { style: { stroke: "var(--panel)" } } as const;

/** 路径原文：tokens 的 `.glyph` 遮罩与乐器 SVG 用同一组数值。 */
export const BAND_ICON_PATHS = {
  meter: { bars: [2, 9.7, 17.4], width: 4.6, top: 2, height: 20, rx: 1.2 },
  fermata:
    "M1.5 16.5C1.5 9.6 6.2 4.5 12 4.5s10.5 5.1 10.5 12c-1.4-4.6-5.4-8.6-10.5-8.6S2.9 11.9 1.5 16.5Z",
  fermataDot: { cx: 12, cy: 15.6, r: 2.7 },
  newDot: { cx: 12, cy: 12, r: 5 },
  doneCheck: "m7.8 12.4 2.9 2.9 5.6-6",
  waitingDot: { cx: 12, cy: 12, r: 3.6 },
  failedMark: "M12 7v6.2M12 17h.01",
  saxophone: [
    "M7 4.5V15a6.5 6.5 0 0 0 13 0v-2l1.5-3.5h-7L16 13v2a2.5 2.5 0 0 1-5 0V4.5Z",
    "M9 4.5C9 3 8 2 5 2",
  ],
  trumpet: [
    "M2.5 12H13",
    "M13 9.5c3.2 0 5.8-1.8 8.5-4.5v14c-2.7-2.7-5.3-4.5-8.5-4.5Z",
    "M6 7.5V12M9.5 7.5V12",
    "M5 12v4a1.5 1.5 0 0 0 1.5 1.5H11a1.5 1.5 0 0 0 1.5-1.5v-2",
  ],
  violinTransform: "translate(.5 -.6) rotate(42 12 12)",
  violin: [
    "M12 9.4c-2.8 0-4 1.5-4 3.2 0 1.1.8 1.6.8 2.4S6.9 16.6 6.9 18.4c0 2.6 2.1 3.6 5.1 3.6s5.1-1 5.1-3.6c0-1.8-1.9-2.6-1.9-3.4s.8-1.3.8-2.4c0-1.7-1.2-3.2-4-3.2Z",
    "M12 9.4V3.2",
    "M10.4 17.8h3.2",
  ],
} as const;

const P = BAND_ICON_PATHS;
const paths = (ds: readonly string[], prefix: string): IconNode =>
  ds.map((d, i) => ["path", { d, key: `${prefix}${i}` }] as const);

/** 工作中：电平条，三根实心条。动画只在 `.glyph.working` 上。 */
export const Meter = createLucideIcon(
  "band-meter",
  P.meter.bars.map((x, i) => [
    "rect",
    {
      x,
      y: P.meter.top,
      width: P.meter.width,
      height: P.meter.height,
      rx: P.meter.rx,
      ...FILL,
      key: `b${i}`,
    },
  ]),
);

/** 需要你：延长记号，弧中间粗两头尖，下面一个点。 */
export const Fermata = createLucideIcon("band-fermata", [
  ["path", { d: P.fermata, ...FILL, key: "arc" }],
  ["circle", { ...P.fermataDot, ...FILL, key: "dot" }],
]);

/** 有新结果：实心小圆点。 */
export const NewDot = createLucideIcon("band-new-dot", [
  ["circle", { ...P.newDot, ...FILL, key: "dot" }],
]);

/** 已完成：实心圆 + 勾（终态）。 */
export const DoneDisc = createLucideIcon("band-done-disc", [
  ["circle", { cx: 12, cy: 12, r: 10, ...FILL, key: "disc" }],
  ["path", { d: P.doneCheck, ...ON, key: "check" }],
]);

/** 待确认：圆环 + 圆心。 */
export const WaitingRing = createLucideIcon("band-waiting-ring", [
  ["circle", { cx: 12, cy: 12, r: 10, key: "ring" }],
  ["circle", { ...P.waitingDot, ...FILL, key: "dot" }],
]);

/** 失败：实心圆 + 叹号（终态）。 */
export const FailedDisc = createLucideIcon("band-failed-disc", [
  ["circle", { cx: 12, cy: 12, r: 10, ...FILL, key: "disc" }],
  ["path", { d: P.failedMark, ...ON, key: "mark" }],
]);

/** 萨克斯（Agent 乐器）。 */
export const Saxophone = createLucideIcon("band-saxophone", paths(P.saxophone, "s"));

/** 小号（Agent 乐器）。 */
export const Trumpet = createLucideIcon("band-trumpet", paths(P.trumpet, "t"));

/** 小提琴（Agent 乐器），斜放，和 lucide 的吉他同一个方向。 */
export const Violin = createLucideIcon(
  "band-violin",
  P.violin.map((d, i) => ["path", { d, transform: P.violinTransform, key: `v${i}` }] as const),
);

/**
 * 批次：和弦（音簇写法，符头分在符干两侧），几个音同时响。符干走描边，符头实心，属「乐谱记号」那一类实心例外
 * （电平条、延长记号同类）。和延长记号一样只有名字，没有 `.glyph` 遮罩版：它是图标，不是状态符号。
 */
const HEAD = { rx: 3.8, ry: 2.7, ...FILL } as const;
export const Chord = createLucideIcon("band-chord", [
  ["path", { d: "M12 2.5v16", key: "stem" }],
  ["ellipse", { cx: 8.4, cy: 18.6, ...HEAD, transform: "rotate(-22 8.4 18.6)", key: "h1" }],
  ["ellipse", { cx: 15.6, cy: 13.6, ...HEAD, transform: "rotate(-22 15.6 13.6)", key: "h2" }],
  ["ellipse", { cx: 8.4, cy: 8.6, ...HEAD, transform: "rotate(-22 8.4 8.6)", key: "h3" }],
]);

/**
 * 新能力：实心倾斜符头 + 符干，风格对齐 `Chord`（乐谱记号实心例外），用于更新页「新能力」标记。
 */
export const Notehead = createLucideIcon("band-notehead", [
  ["path", { d: "M15 17V3.2", key: "stem" }],
  [
    "ellipse",
    { cx: 11, cy: 17.6, rx: 4.6, ry: 3.2, ...FILL, transform: "rotate(-22 11 17.6)", key: "head" },
  ],
]);
