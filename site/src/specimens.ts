// 组件页状态矩阵的内容：每个组件一组，行是变体，列是状态。HTML 只用 components.css 里的类名，
// Band Design 没管到、插件得自己补的样式写在 css 里（组件页的代码一节同样给出）；写法就是插件里该怎么写；状态由 Specimen 加到「量尺寸的元素」上（缺省是格子里第一个元素）。
export type State = "default" | "hover" | "active" | "focus" | "disabled" | "invalid";

export interface Specimen {
  states: State[];
  rows: { name: string; html: string }[];
  /** 加状态、量尺寸的元素在格子里的选择器，缺省是格子里第一个元素 */
  measure?: string;
  /** 复合控件量出来的数没有意义时不量 */
  noMeasure?: boolean;
  /** 定宽定高、内容居中的控件：尺寸写宽 × 高，不写内边距 */
  fixed?: boolean;
  /** 只有一种状态、横排时顶对齐（高矮不一的卡片）；缺省底对齐 */
  top?: boolean;
  /** 插件自己补的样式（Band Design 没管到的部分），和 Band Design 一样能被强制成悬停等状态 */
  css?: string;
}

const CHEVRON = `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 6l5 5 5-5"/></svg>`;
const NOTE_HEAD = `<svg viewBox="0 0 16 16" aria-hidden="true"><ellipse cx="8" cy="8.4" rx="5.6" ry="3.7" transform="rotate(-20 8 8.4)"/></svg>`;
/** lucide 图标，和 band-design 的 Icon 输出一致（16、描边 2.1）：示例里的按钮用真图标，不拿「↑」「+」「×」这类字符冒充。 */
const lucide = (paths: string, name: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-${name}" focusable="false" aria-hidden="true">${paths}</svg>`;
const ARROW_UP = lucide(`<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>`, "arrow-up");
const PLUS = lucide(`<path d="M5 12h14"/><path d="M12 5v14"/>`, "plus");
/** 发送框有字、能发、不在窄屏时，发送键是「回车」图标（回车就能发）；空着、禁用、窄屏用 ↑。照 band-design 的 Composer。 */
const ENTER = lucide(`<path d="M20 4v7a4 4 0 0 1-4 4H4"/><path d="m9 10-5 5 5 5"/>`, "corner-down-left");
const X = lucide(`<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`, "x");
const MORE = `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="8" r="1.4"/><circle cx="8" cy="8" r="1.4"/><circle cx="12.5" cy="8" r="1.4"/></svg>`;

/** 整行是按钮的事项行：Band Design 的 .ib 只管排版，按钮外观和右边的动作词由插件补 */
export const IB_CSS = `button.ib { border: 0; background: none; width: 100%; text-align: left; color: inherit; font: inherit; cursor: pointer; grid-template-columns: 16px minmax(0, 1fr) auto; }
.ib:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--accent); }
.ib .act { font-size: var(--fs-dense); background: var(--fill-2); border-radius: 7px; padding: 2px 10px; white-space: nowrap; transition: background var(--sixteenth) var(--ease); }
.ib:hover .act { background: var(--fill-3); }
.inbox.quiet .act { background: none; color: var(--muted); }
.inbox.quiet .ib:hover .act { background: none; color: var(--ink); }`;

/** 队列条目是按钮（点开意见）：去掉按钮外观，排版沿用 Band Design 的 .qt */
export const QUEUE_CSS =
  ".qt.entry { background: none; border: 0; padding: 0; text-align: left; color: inherit; font: inherit; cursor: pointer; }";

export const SPECIMENS = {
  button: {
    states: ["default", "hover", "active", "focus", "disabled"],
    rows: [
      {
        name: "主按钮 .primary",
        html: `<button type="button" class="btn primary">交给 Rondo</button>`,
      },
      { name: "普通", html: `<button type="button" class="btn">取消</button>` },
      { name: "幽灵 .ghost", html: `<button type="button" class="btn ghost">更多选项</button>` },
      { name: "小 .sm", html: `<button type="button" class="btn sm">重试</button>` },
      { name: "带图标", html: `<button type="button" class="btn">版本 ${CHEVRON}</button>` },
    ],
  },
  iconbtn: {
    fixed: true,
    states: ["default", "hover", "focus"],
    rows: [
      {
        name: ".iconbtn",
        html: `<button type="button" class="iconbtn" aria-label="更多">${MORE}</button>`,
      },
    ],
  },
  field: {
    states: ["default", "hover", "focus", "invalid", "disabled"],
    rows: [
      {
        name: "输入框",
        html: `<input class="field" placeholder="例如 spring-2026" aria-label="域名前缀">`,
      },
      { name: "有值", html: `<input class="field" value="spring-2026" aria-label="域名前缀">` },
      {
        name: "下拉 select.field",
        html: `<select class="field" aria-label="工坊类型"><option>流程式</option><option>对话式</option></select>`,
      },
    ],
  },
  select: {
    states: ["default", "hover", "focus", "disabled"],
    rows: [
      {
        name: ".select",
        html: `<select class="select" aria-label="版本"><option>v3 · 最新</option><option>v2</option></select>`,
      },
    ],
  },
  seg: {
    states: ["default", "hover", "focus", "disabled"],
    measure: "button:nth-child(2)",
    rows: [
      {
        name: ".seg",
        html: `<div class="seg" role="group" aria-label="范围"><button type="button" aria-pressed="true">全部</button><button type="button" aria-pressed="false">未关闭</button><button type="button" aria-pressed="false">我的</button></div>`,
      },
    ],
  },
  tabs: {
    states: ["default", "hover", "focus", "disabled"],
    measure: "button:nth-child(2)",
    rows: [
      {
        name: ".tabs",
        html: `<div class="tabs" role="tablist" aria-label="视图"><button type="button" role="tab" aria-selected="true" tabindex="0">预览</button><button type="button" role="tab" aria-selected="false" tabindex="-1">代码</button></div>`,
      },
      {
        name: ".tabs.plain",
        html: `<div class="tabs plain" role="tablist" aria-label="栏"><button type="button" role="tab" aria-selected="true" tabindex="0">意见</button><button type="button" role="tab" aria-selected="false" tabindex="-1">动态</button></div>`,
      },
    ],
  },
  checkbox: {
    fixed: true,
    states: ["default", "hover", "focus", "disabled", "invalid"],
    measure: "input",
    rows: [
      {
        name: "没勾",
        html: `<label class="choice"><input type="checkbox" class="checkbox"> 只看我的</label>`,
      },
      {
        name: "勾上 :checked",
        html: `<label class="choice"><input type="checkbox" class="checkbox" checked> 只看我的</label>`,
      },
      {
        name: "半选 :indeterminate",
        html: `<label class="choice"><input type="checkbox" class="checkbox" data-indeterminate> 全部意见</label>`,
      },
    ],
  },
  radio: {
    fixed: true,
    states: ["default", "hover", "focus", "disabled", "invalid"],
    measure: "input",
    rows: [
      {
        name: "没选",
        html: `<label class="choice"><input type="radio" class="radio" name="r"> 仅团队</label>`,
      },
      {
        name: "选中 :checked",
        html: `<label class="choice"><input type="radio" class="radio" name="r2" checked> 仅团队</label>`,
      },
    ],
  },
  switch: {
    fixed: true,
    states: ["default", "hover", "focus", "disabled"],
    measure: "input",
    rows: [
      {
        name: "关",
        html: `<label class="choice"><input type="checkbox" role="switch" class="switch"> 通知我</label>`,
      },
      {
        name: "开 :checked",
        html: `<label class="choice"><input type="checkbox" role="switch" class="switch" checked> 通知我</label>`,
      },
    ],
  },
  chip: {
    states: ["default"],
    rows: [
      { name: "运行中 .s-running", html: `<span class="chip s-running">回合进行中</span>` },
      { name: "排队 .s-queued", html: `<span class="chip s-queued">排队 2 条</span>` },
      { name: "通过 .s-approved", html: `<span class="chip s-approved">已通过</span>` },
      { name: "待确认 .s-awaiting", html: `<span class="chip s-awaiting">待确认</span>` },
      { name: "审阅中 .s-in_review", html: `<span class="chip s-in_review">审阅中</span>` },
      { name: "失败 .s-failed", html: `<span class="chip s-failed">构建失败</span>` },
      { name: "缺省（无状态）", html: `<span class="chip">草稿</span>` },
      { name: "不带点 .plain", html: `<span class="chip plain s-approved">已选</span>` },
    ],
  },
  tag: {
    states: ["default"],
    rows: [{ name: ".tag", html: `<span class="tag">网页</span>` }],
  },
  av: {
    fixed: true,
    states: ["default"],
    rows: [
      {
        name: "成员 · .av 24",
        html: `<span class="av" style="background:var(--av1)" role="img" aria-label="王敏">王</span>`,
      },
      {
        name: "成员 · .sm 20",
        html: `<span class="av sm" style="background:var(--av2)" role="img" aria-label="陈一">陈</span>`,
      },
      {
        name: "成员 · .xs 16",
        html: `<span class="av xs" style="background:var(--av3)" role="img" aria-label="Lin">L</span>`,
      },
      {
        name: "Agent · .bot",
        html: `<span class="av bot" role="img" aria-label="Rondo">${NOTE_HEAD}</span>`,
      },
    ],
  },
  pop: {
    noMeasure: true,
    states: ["default"],
    rows: [
      {
        name: ".pop",
        html: `<div class="pop" role="dialog" aria-label="新意见"><div class="pop-h"><span><b>新意见</b> · 标题</span><button type="button" class="x" aria-label="关闭">${X}</button></div><textarea aria-label="意见" placeholder="哪里不对、希望怎么改"></textarea><div class="qrow"><label class="choice sm"><input type="checkbox" class="checkbox" checked> 交给 Agent</label><button type="button" class="btn primary sm">发布</button></div></div>`,
      },
    ],
  },
  thread: {
    noMeasure: true,
    top: true,
    states: ["default"],
    rows: [
      {
        name: "待处理",
        html: `<article class="thread"><div class="th"><span class="num">#3</span><span class="chip s-open">待处理</span><span class="anchor-chip">标题 · v3</span></div><div style="font-size:var(--fs-row)">标题太长，手机上折成三行了</div></article>`,
      },
      {
        name: "排队",
        html: `<article class="thread"><div class="th"><span class="num">#4</span><span class="chip s-queued">排队 · 第 2 位</span><span class="anchor-chip">标题 · v3</span></div><div style="font-size:var(--fs-row)">按钮颜色换成主按钮的墨色</div></article>`,
      },
      {
        name: "处理中",
        html: `<article class="thread"><div class="th"><span class="num">#5</span><span class="chip s-running">Rondo 处理中</span><span class="anchor-chip">标题 · v3</span></div><div style="font-size:var(--fs-row)">价格那一栏对齐到右边</div></article>`,
      },
      {
        name: "待确认（带回执）",
        html: `<article class="thread"><div class="th"><span class="num">#3</span><span class="chip s-awaiting">待确认</span><span class="anchor-chip">标题 · v3</span></div><div style="font-size:var(--fs-row)">标题太长，手机上折成三行了</div><div class="receipt"><div class="rh" style="display:flex;align-items:center;gap:6px"><span class="av xs bot" aria-hidden="true">${NOTE_HEAD}</span>Rondo · 回合回执 · 改在 v4</div><div>标题改成「春季招生 · 早鸟价」，字号随屏宽缩放。</div><div class="files">src/Hero.tsx  src/styles.css</div></div></article>`,
      },
      {
        name: "已解决（插件把整张卡调淡）",
        html: `<article class="thread" style="opacity:.62"><div class="th"><span class="num">#2</span><span class="chip s-resolved">已解决</span><span class="anchor-chip">价格表 · v2</span></div><div style="font-size:var(--fs-row)">早鸟价写错了，应该是 699</div></article>`,
      },
    ],
  },
  pin: {
    fixed: true,
    states: ["default"],
    rows: [
      { name: "正在写 .draft", html: `<span class="pin draft" aria-hidden="true">+</span>` },
      { name: "待处理 .open", html: `<button type="button" class="pin open" aria-label="意见 #3">3</button>` },
      { name: "排队 · 处理中", html: `<button type="button" class="pin running" aria-label="意见 #4">4</button>` },
      { name: "待确认 .awaiting", html: `<button type="button" class="pin awaiting" aria-label="意见 #5">5</button>` },
      { name: "已解决 .resolved（只在角落列表里）", html: `<button type="button" class="pin resolved" aria-label="意见 #2">2</button>` },
      { name: "两位数", html: `<button type="button" class="pin open" aria-label="意见 #12">12</button>` },
    ],
  },
  composer: {
    noMeasure: true,
    states: ["default", "hover", "focus"],
    rows: [
      {
        name: "空：发送键禁用",
        html: `<div class="composer"><textarea rows="2" aria-label="需求" placeholder="说说要做什么，@ 成员，# 引用产物"></textarea><div class="composer-bar"><button type="button" class="iconbtn" aria-label="添加文件、来源、连接器">${PLUS}</button><button type="button" class="btn ghost">/ 能力</button><span class="grow"></span><span style="font-size:var(--fs-meta);color:var(--muted);margin-right:8px">Enter 发送，Shift+Enter 换行</span><button type="button" class="send" aria-label="发送" disabled>${ARROW_UP}</button></div></div>`,
      },
      {
        name: "有字",
        html: `<div class="composer"><textarea rows="2" aria-label="需求">做一个春季招生的活动页，参考去年那版</textarea><div class="composer-bar"><button type="button" class="iconbtn" aria-label="添加文件、来源、连接器">${PLUS}</button><button type="button" class="btn ghost">/ 能力</button><span class="grow"></span><span style="font-size:var(--fs-meta);color:var(--muted);margin-right:8px">Enter 发送，Shift+Enter 换行</span><button type="button" class="send" aria-label="发送" title="发送（回车，Shift+回车换行）">${ENTER}</button></div></div>`,
      },
    ],
  },
  mention: {
    noMeasure: true,
    states: ["default"],
    rows: [
      {
        name: "@ 候选 .mention",
        html: `<div class="mention" role="listbox" aria-label="提到成员"><div class="hint">提到成员</div><button type="button" role="option" aria-selected="true"><span class="av bot">${NOTE_HEAD}</span><span>Rondo</span><span class="d">Agent</span></button><button type="button" role="option" aria-selected="false"><span class="av" style="background:var(--av1)">王</span><span>王敏</span><span class="d">管理员</span></button><button type="button" role="option" aria-selected="false"><span class="av" style="background:var(--av2)">陈</span><span>陈一</span><span class="d">成员</span></button></div>`,
      },
      {
        name: "正文里的提及 .at",
        html: `<div style="font-size:var(--fs-row);line-height:1.8">请 <span class="at agent">@Rondo</span> 改一下，改完 <span class="at"><span class="av" style="background:var(--av1)">王</span>王敏</span> 看看</div>`,
      },
    ],
  },
  srow: {
    states: ["default", "hover"],
    measure: ".srow",
    rows: [
      {
        name: "项目行",
        html: `<div style="background:var(--side-solid);padding:6px;border-radius:12px;width:280px;max-width:100%"><button type="button" class="srow"><span class="nm">每日 AI 资讯</span><span class="tm">昨天</span><span class="glyph" aria-hidden="true"></span></button></div>`,
      },
      {
        name: "需要你 .unread",
        html: `<div style="background:var(--side-solid);padding:6px;border-radius:12px;width:280px;max-width:100%"><button type="button" class="srow unread"><span class="nm">分牛问题</span><span class="tm">2 分钟前</span><span class="glyph needs" aria-hidden="true"></span></button></div>`,
      },
      {
        name: "当前页 aria-current",
        html: `<div style="background:var(--side-solid);padding:6px;border-radius:12px;width:280px;max-width:100%"><button type="button" class="srow" aria-current="page"><span class="nm">2026 春招活动页</span><span class="tm">现在</span><span class="glyph working bgwork" aria-hidden="true"></span></button></div>`,
      },
      {
        name: "导航行 .side-nav",
        html: `<div style="background:var(--side-solid);padding:6px;border-radius:12px;width:280px;max-width:100%"><nav class="side-nav" aria-label="主导航"><button type="button" class="srow"><span class="ic" aria-hidden="true">◎</span><span class="nm">待我处理</span><span class="count">3</span></button></nav></div>`,
      },
    ],
  },
  ib: {
    states: ["default", "hover", "focus"],
    measure: ".ib",
    css: IB_CSS,
    rows: [
      {
        name: "需要你 .inbox",
        html: `<div class="inbox" style="width:420px;max-width:100%;margin:0"><button type="button" class="ib"><span class="glyph waiting" aria-hidden="true"></span><span class="ib-m"><span class="ib-t">Rondo 改好了你的意见 #3，确认是否解决</span><span class="ib-d">2026 春招活动页 · 10:42</span></span><span class="act">去确认</span></button></div>`,
      },
      {
        name: "正在进行 .inbox.quiet",
        html: `<div class="inbox quiet" style="width:420px;max-width:100%;margin:0"><button type="button" class="ib"><span class="glyph working" aria-hidden="true"></span><span class="ib-m"><span class="ib-t">新学期宣传片</span><span class="ib-d">Rondo · 制作</span></span><span class="act">去看</span></button></div>`,
      },
    ],
  },
  queue: {
    noMeasure: true,
    states: ["default"],
    css: QUEUE_CSS,
    rows: [
      {
        name: ".qlist",
        html: `<div class="qlist" role="list" aria-label="Agent 队列" style="width:360px;max-width:100%"><div class="qitem" role="listitem"><span class="qn">1</span><button type="button" class="qt entry">#4 按钮颜色换成主按钮的墨色 · 王敏 10:40 → Rondo</button><button type="button" class="btn ghost sm">撤回</button></div><div class="qitem" role="listitem"><span class="qn">2</span><button type="button" class="qt entry">#6 #7 · 陈一 10:41 → Rondo</button><span></span></div></div>`,
      },
    ],
  },
  rest: {
    noMeasure: true,
    states: ["default"],
    rows: [
      {
        name: "空状态 .rest",
        html: `<div class="rest" style="padding:12px 24px"><i></i>没有等你的事。</div>`,
      },
      {
        name: "加载 .tuning",
        html: `<span class="tuning"><svg viewBox="0 0 80 55" aria-hidden="true"><line x1="0" y1="12" x2="80" y2="12"/><line x1="0" y1="22" x2="80" y2="22"/><line x1="0" y1="32" x2="80" y2="32"/><line x1="0" y1="42" x2="80" y2="42"/><line x1="0" y1="52" x2="80" y2="52"/><circle cx="20" cy="37" r="4.6" fill="var(--ink)"/><circle cx="40" cy="27" r="4.6" fill="var(--accent)"/><circle cx="60" cy="17" r="4.6" fill="var(--ink)"/></svg><span>正在读取项目记忆</span></span>`,
      },
      {
        name: "第一版在做 .rehearsal",
        html: `<span style="display:inline-grid;justify-items:center;gap:10px;color:var(--muted);font-size:var(--fs-ui)"><svg class="rehearsal" viewBox="0 0 88 55" aria-hidden="true"><line x1="0" y1="12" x2="88" y2="12"/><line x1="0" y1="22" x2="88" y2="22"/><line x1="0" y1="32" x2="88" y2="32"/><line x1="0" y1="42" x2="88" y2="42"/><line x1="0" y1="52" x2="88" y2="52"/><ellipse class="note" cx="14" cy="32" rx="4.6" ry="3.1" transform="rotate(-20 14 32)"/><ellipse class="note" cx="34" cy="22" rx="4.6" ry="3.1" transform="rotate(-20 34 22)"/><ellipse class="note" cx="54" cy="27" rx="4.6" ry="3.1" transform="rotate(-20 54 27)"/><ellipse class="note" cx="74" cy="17" rx="4.6" ry="3.1" transform="rotate(-20 74 17)"/><g class="head"><ellipse cx="14" cy="32" rx="5.6" ry="3.7" transform="rotate(-20 14 32)"/></g></svg><span>Rondo 正在做第一版</span></span>`,
      },
    ],
  },
  badge: {
    states: ["default"],
    rows: [
      { name: "数字 .badge", html: `<span class="badge">3</span>` },
      { name: "Agent 蓝 .accent", html: `<span class="badge accent">12</span>` },
      { name: "需要你 .warn", html: `<span class="badge warn">2</span>` },
      { name: "通过 .ok", html: `<span class="badge ok">8</span>` },
      { name: "失败 .bad", html: `<span class="badge bad">1</span>` },
      { name: "99+", html: `<span class="badge">99+</span>` },
      {
        name: "圆点 .dot",
        html: `<span class="badge dot" role="img" aria-label="有新内容"></span>`,
      },
      {
        name: "需要你的圆点 .dot.warn",
        html: `<span class="badge dot warn" role="img" aria-label="需要你"></span>`,
      },
    ],
  },
  surface: {
    noMeasure: true,
    top: true,
    states: ["default", "hover", "focus"],
    rows: [
      {
        name: "默认 .surface",
        html: `<div class="surface" style="width:260px"><div class="surface-h"><span>春季招生页</span><span class="chip s-approved">已交付</span></div><p class="surface-p">3 个版本，最近一次改动在昨天</p><div class="surface-f">王敏 · 2 条意见</div></div>`,
      },
      {
        name: "描边 .flat",
        html: `<div class="surface flat" style="width:260px"><p class="surface-t">价格表</p><p class="surface-p">只有描边，没有投影</p></div>`,
      },
      {
        name: "可点 .interactive",
        html: `<a class="surface interactive" href="#" style="width:260px"><p class="surface-t">打开工坊</p><p class="surface-p">整张卡片是一个链接</p></a>`,
      },
    ],
  },
  divider: {
    noMeasure: true,
    states: ["default"],
    rows: [
      { name: "横线 .divider", html: `<div style="width:260px"><hr class="divider" /></div>` },
      {
        name: "加深 .strong",
        html: `<div style="width:260px"><hr class="divider strong" /></div>`,
      },
      {
        name: "带字 .label",
        html: `<div style="width:260px"><div class="divider label" role="separator">或者</div></div>`,
      },
      {
        name: "竖线 .v",
        html: `<span style="font-size:var(--fs-ui)">版本 3<span class="divider v" role="separator" aria-orientation="vertical"></span>已交付</span>`,
      },
    ],
  },
  kbd: {
    noMeasure: true,
    states: ["default"],
    rows: [
      { name: "单键", html: `<kbd class="kbd">Esc</kbd>` },
      { name: "符号键", html: `<kbd class="kbd">⌘</kbd>` },
      {
        name: "组合键",
        html: `<span style="display:inline-flex;gap:4px"><kbd class="kbd">⌘</kbd><kbd class="kbd">K</kbd></span>`,
      },
      {
        name: "句子里",
        html: `<span style="font-size:var(--fs-ui)">按 <kbd class="kbd">C</kbd> 进入标注模式</span>`,
      },
    ],
  },
  tbl: {
    noMeasure: true,
    top: true,
    states: ["default"],
    rows: [
      {
        name: "默认 .tbl",
        html: `<div class="tbl-wrap" style="width:420px"><table class="tbl"><thead><tr><th scope="col">产物</th><th scope="col">状态</th><th scope="col" class="num">版本</th></tr></thead><tbody><tr><td>价格表</td><td><span class="chip s-approved">已通过</span></td><td class="num">v3</td></tr><tr><td>活动页</td><td><span class="chip s-in_review">审阅中</span></td><td class="num">v12</td></tr></tbody></table></div>`,
      },
      {
        name: "紧凑 .dense",
        html: `<div class="tbl-wrap" style="width:420px"><table class="tbl dense"><thead><tr><th scope="col">成员</th><th scope="col" class="num">意见</th></tr></thead><tbody><tr><td>王敏</td><td class="num">4</td></tr><tr><td>陈一</td><td class="num">11</td></tr></tbody></table></div>`,
      },
    ],
  },
  ratio: {
    noMeasure: true,
    top: true,
    states: ["default"],
    rows: [
      {
        name: "16 : 9（缺省）",
        html: `<div class="ratio" style="width:240px"><div class="ratio-fill">16 : 9</div></div>`,
      },
      {
        name: "4 : 3 · --ratio",
        html: `<div class="ratio" style="width:240px;--ratio:4/3"><div class="ratio-fill">4 : 3</div></div>`,
      },
      {
        name: "1 : 1",
        html: `<div class="ratio" style="width:120px;--ratio:1"><div class="ratio-fill">1 : 1</div></div>`,
      },
    ],
  },
  progress: {
    noMeasure: true,
    states: ["default"],
    rows: [
      {
        name: "进行中 .progress",
        html: `<div class="progress" style="width:260px;--p:42%" role="progressbar" aria-label="导出进度" aria-valuenow="42" aria-valuemin="0" aria-valuemax="100"></div>`,
      },
      {
        name: "完成 .ok",
        html: `<div class="progress ok" style="width:260px;--p:100%" role="progressbar" aria-label="导出进度" aria-valuenow="100" aria-valuemin="0" aria-valuemax="100"></div>`,
      },
      {
        name: "要留意 .warn",
        html: `<div class="progress warn" style="width:260px;--p:78%" role="progressbar" aria-label="导出进度" aria-valuenow="78" aria-valuemin="0" aria-valuemax="100"></div>`,
      },
      {
        name: "失败 .bad",
        html: `<div class="progress bad" style="width:260px;--p:60%" role="progressbar" aria-label="导出进度" aria-valuenow="60" aria-valuemin="0" aria-valuemax="100"></div>`,
      },
      {
        name: "细 .thin",
        html: `<div class="progress thin" style="width:260px;--p:42%" role="progressbar" aria-label="导出进度" aria-valuenow="42" aria-valuemin="0" aria-valuemax="100"></div>`,
      },
      {
        name: "不知道多少 .busy",
        html: `<div class="progress busy" style="width:260px" role="progressbar" aria-label="正在导出"></div>`,
      },
    ],
  },
  usage: {
    noMeasure: true,
    top: true,
    states: ["default"],
    rows: [
      {
        name: "充裕 .usage",
        html: `<div class="usage" style="width:280px"><div class="usage-h"><span class="usage-n">本月用量</span><span class="usage-v">$12.40 / $50</span></div><div class="progress" style="--p:25%" role="progressbar" aria-label="本月用量" aria-valuenow="25" aria-valuemin="0" aria-valuemax="100"></div><p class="usage-f">还剩 $37.60，下月 1 日重置</p></div>`,
      },
      {
        name: "快满 .warn",
        html: `<div class="usage warn" style="width:280px"><div class="usage-h"><span class="usage-n">本月用量</span><span class="usage-v">$43.00 / $50</span></div><div class="progress" style="--p:86%" role="progressbar" aria-label="本月用量" aria-valuenow="86" aria-valuemin="0" aria-valuemax="100"></div><p class="usage-f">已用 86%，快到上限了</p></div>`,
      },
      {
        name: "超了 .bad",
        html: `<div class="usage bad" style="width:280px"><div class="usage-h"><span class="usage-n">本月用量</span><span class="usage-v">$50.00 / $50</span></div><div class="progress" style="--p:100%" role="progressbar" aria-label="本月用量" aria-valuenow="100" aria-valuemin="0" aria-valuemax="100"></div><p class="usage-f">已到上限，新的回合会被拒绝</p></div>`,
      },
    ],
  },
  link: {
    noMeasure: true,
    states: ["default", "hover", "focus"],
    rows: [
      { name: ".link", html: `<a class="link" href="#">查看全部版本</a>` },
      { name: "安静 .quiet", html: `<a class="link quiet" href="#">王敏</a>` },
      { name: "站外 .ext", html: `<a class="link ext" href="#">打开文档</a>` },
      { name: "不可用", html: `<a class="link" role="link" aria-disabled="true">已下线</a>` },
    ],
  },
  crumbs: {
    noMeasure: true,
    states: ["default"],
    rows: [
      {
        name: ".crumbs",
        html: `<nav class="crumbs" aria-label="面包屑"><ol><li><a href="#">工坊</a></li><li><a href="#">春季招生</a></li><li aria-current="page">价格表</li></ol></nav>`,
      },
      {
        name: "两层",
        html: `<nav class="crumbs" aria-label="面包屑"><ol><li><a href="#">设置</a></li><li aria-current="page">成员</li></ol></nav>`,
      },
    ],
  },
} satisfies Record<string, Specimen>;

export type SpecimenName = keyof typeof SPECIMENS;
