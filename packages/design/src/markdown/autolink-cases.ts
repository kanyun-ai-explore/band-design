/**
 * GFM autolink literal 的中文标点边界：同一套用例钉住「裸网址在中文标点前终止、半角行为不变」。
 * 四份扩展拷贝（design / plugin-react / server / viewer-text）行为必须一致，这张表是行为定义；
 * viewer-text 的 document.test.ts 断言锚点偏移，plugin-react / server 各自的测试在本包内断言
 * 解析结构（不跨包引这份文件——跨包引会让测试编译依赖另一个 workspace 包的测试产物）。
 *
 * 表里每行：原文 → 链接节点的 url 与其后正文（段内 inline 节点按顺序拍平）。
 */
export interface AutolinkCase {
  src: string;
  /** 段内拍平后的节点：`link:<url>` 与 `text:<字>` 交替。 */
  inline: string[];
}

/** 中文标点处终止（M-13 主现象与全档标点）。 */
export const cjkBoundaryCases: AutolinkCase[] = [
  {
    // 真实回归场景：网址后的句号与整句中文曾被吞进链接
    src: "https://example.com。假设不对的地方，直接在那一处提意见交给我就行。",
    inline: ["link:https://example.com", "text:。假设不对的地方，直接在那一处提意见交给我就行。"],
  },
  {
    src: "看 www.example.com，后面还有字",
    inline: ["text:看 ", "link:http://www.example.com", "text:，后面还有字"],
  },
  {
    src: "先看 https://e.com/a（注释）后面",
    inline: ["text:先看 ", "link:https://e.com/a", "text:（注释）后面"],
  },
  { src: "结尾 https://e.com/x。", inline: ["text:结尾 ", "link:https://e.com/x", "text:。"] },
  {
    src: "结尾 https://e.com/x。第二句",
    inline: ["text:结尾 ", "link:https://e.com/x", "text:。第二句"],
  },
  {
    src: "带路径 https://e.com/a?b=1，逗号处断",
    inline: ["text:带路径 ", "link:https://e.com/a?b=1", "text:，逗号处断"],
  },
  { src: "https://e.com/x…省略号", inline: ["link:https://e.com/x", "text:…省略号"] },
  { src: "https://e.com/x「引号」后面", inline: ["link:https://e.com/x", "text:「引号」后面"] },
  { src: "https://e.com/x；分号", inline: ["link:https://e.com/x", "text:；分号"] },
  { src: "https://e.com/x、顿号", inline: ["link:https://e.com/x", "text:、顿号"] },
  { src: "https://e.com/x）半角后半全角", inline: ["link:https://e.com/x", "text:）半角后半全角"] },
];

/** 半角行为不变（GFM 规范的尾随标点与括号配对，逐例对上游）。 */
export const asciiBehaviorCases: AutolinkCase[] = [
  {
    // `)` 后终止的现有行为（尾随标点 + trail 判定）保留
    src: "中文后紧跟半角标点 https://e.com/x).",
    inline: ["text:中文后紧跟半角标点 ", "link:https://e.com/x", "text:)."],
  },
  {
    src: "正常 https://example.com/a?b=c#d 结尾",
    inline: ["text:正常 ", "link:https://example.com/a?b=c#d", "text: 结尾"],
  },
  {
    src: "无路径 https://example.com 结尾",
    inline: ["text:无路径 ", "link:https://example.com", "text: 结尾"],
  },
  {
    // 括号配对：多余的 `)` 是尾随标点
    src: "嵌套括号 https://e.com/a(b)c) 后面",
    inline: ["text:嵌套括号 ", "link:https://e.com/a(b)c", "text:) 后面"],
  },
  {
    // 引号在路径中间：仍是 URL 的一部分（上游行为）
    src: '中文后 https://e.com/a"b 引号在中间',
    inline: ["text:中文后 ", 'link:https://e.com/a"b', "text: 引号在中间"],
  },
  {
    src: "邮件 contact@example.org。",
    inline: ["text:邮件 ", "link:mailto:contact@example.org", "text:。"],
  },
];

/** 不受影响的边界：IDN 域名、emoji、全角空格（unicodeWhitespace，不是标点）、真实 URL 里的非中文排版符号。 */
export const unaffectedCases: AutolinkCase[] = [
  {
    src: "IDN 域名 https://點看.com/ueff/路径",
    inline: ["text:IDN 域名 ", "link:https://點看.com/ueff/路径"],
  },
  {
    src: "emoji 混排 https://e.com/a😀b 后面",
    inline: ["text:emoji 混排 ", "link:https://e.com/a😀b", "text: 后面"],
  },
  {
    src: "全角空格 https://e.com/a　b",
    inline: ["text:全角空格 ", "link:https://e.com/a", "text:　b"],
  },
  {
    // en-dash 在英文维基标题 URL 里常见，不在终止集
    src: "英文维基 https://en.wikipedia.org/wiki/2011–12_NBA_season",
    inline: ["text:英文维基 ", "link:https://en.wikipedia.org/wiki/2011–12_NBA_season"],
  },
  {
    // 片假名间隔号 U+30FB（日文维基标题）与中文间隔号 U+00B7（中文维基人名条目）都不在终止集
    src: "日文维基 https://ja.wikipedia.org/wiki/数学・物理",
    inline: ["text:日文维基 ", "link:https://ja.wikipedia.org/wiki/数学・物理"],
  },
  {
    // `©`、`«»` 这类符号不在终止集
    src: "符号 https://e.com/a©b 后面",
    inline: ["text:符号 ", "link:https://e.com/a©b", "text: 后面"],
  },
  {
    // 间隔号 U+00B7 不在终止集：中文维基人名条目 URL 的最常见字符
    src: "中文维基 https://zh.wikipedia.org/wiki/迈克尔·乔丹",
    inline: ["text:中文维基 ", "link:https://zh.wikipedia.org/wiki/迈克尔·乔丹"],
  },
  {
    // 全角波浪线 U+FF5E 不在终止集（日文维基标题 `2011～12` 用它）
    src: "日文标题 https://ja.wikipedia.org/wiki/2011～12",
    inline: ["text:日文标题 ", "link:https://ja.wikipedia.org/wiki/2011～12"],
  },
  {
    // ￥ U+FFE5 不在终止集（价格路径）
    src: "价格路径 https://e.com/￥100/详情",
    inline: ["text:价格路径 ", "link:https://e.com/￥100/详情"],
  },
];

/** 已知留白与取舍：URL 后直接紧跟汉字（无标点）仍按上游吞进链接（IDN 需要）；全角括号标题的维基 URL 会在 `（` 处截断（取舍见 PR 正文）。 */
export const knownGapCases: AutolinkCase[] = [
  {
    src: "链接前是中文https://e.com/x后面",
    inline: ["text:链接前是中文", "link:https://e.com/x后面"],
  },
  {
    // 取舍：全角括号不做 ASCII 那种配对——`（` 是中文行文标点，中文正文里几乎总是行文不是标题
    src: "全角括号标题 https://zh.wikipedia.org/wiki/北京（消歧义）",
    inline: ["text:全角括号标题 ", "link:https://zh.wikipedia.org/wiki/北京", "text:（消歧义）"],
  },
];

export const allCases = [
  ...cjkBoundaryCases,
  ...asciiBehaviorCases,
  ...unaffectedCases,
  ...knownGapCases,
];
