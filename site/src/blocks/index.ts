/**
 * 区块：几个组件合成一块能直接用的协作功能。每块列出状态，每个状态一张截图（浅色、深色、390 各一张）。
 *
 * 截图拍的是 Band 仓里锁定插件导出的真组件（回合栏、队列、参数表单、版本栏）和按同结构重画的意见卡，数据是虚构夹具；
 * 拆仓前这一页直接渲染这些组件。锁定插件和内核没有发到 npm，本仓只用已发布的包，所以先放截图。
 * 插件改了外观，在 Band 仓重拍、替换 `shots/` 里同名文件。2026-11-17 起舞台是实底加细边框（band-design#12 的做法），36 张图在 Band 仓的截图流程（blocks 页）里用固定镜像重拍；拍摄时只临时改了 Band 仓里的 `.ds-stage` 样式，没提交。
 */
const SHOTS = import.meta.glob<string>("./shots/*.png", { eager: true, query: "?url", import: "default" });

export interface BlockShots {
  light: string;
  dark: string;
  narrow: string;
}

export interface BlockState {
  /** 台子的名字：截图文件名 `<区块>-<状态>-<light|dark|narrow>.png` 用它。 */
  id: string;
  zh: string;
  note: string;
}

export interface Block {
  id: "comment" | "turn" | "params" | "version";
  zh: string;
  blurb: string;
  /** 用了哪些插件与组件，一行一条。 */
  parts: readonly string[];
  /** 截图里是插件导出的真组件，还是按同结构重画（意见卡要挂在评论插件自己的挂载面里）。 */
  mode: "live" | "recreated";
  states: readonly BlockState[];
  code: string;
}

/** 某个状态的三张截图；缺一张就抛错，构建时就红。 */
export function shotsOf(block: Block["id"], state: string): BlockShots {
  const pick = (v: keyof BlockShots) => {
    const url = SHOTS[`./shots/${block}-${state}-${v}.png`];
    if (!url) throw new Error(`区块截图缺 ${block}-${state}-${v}.png`);
    return url;
  };
  return { light: pick("light"), dark: pick("dark"), narrow: pick("narrow") };
}

export const BLOCKS: readonly Block[] = [
  {
    "id": "comment",
    "zh": "意见卡加回执",
    "blurb": "一条意见从提出、交给 Agent，到收到回执、确认解决的整张卡。",
    "parts": [
      "锁定插件 comment 的意见卡",
      "Message、AgentAvatar",
      "statusText 与 STATUS_CHIP"
    ],
    "mode": "recreated",
    "code": "<div className=\"thread\">\n  <div className=\"th\">\n    <span className=\"num\">#3</span>\n    <span className={`chip ${STATUS_CHIP[t.status]}`}>{statusText(t.status, { position, agent })}</span>\n  </div>\n  <Message ctx={ctx} threadId={t.id} comment={first} members={members} label=\"王敏的意见\">…</Message>\n  <div className=\"receipt\">\n    <div className=\"rh\"><AgentAvatar id=\"rondo\" members={members} decorative /> Rondo · 回合回执 · 改在 v4</div>\n    <div>标题改成「春季招生 · 早鸟价」。</div>\n    <div className=\"files\">Hero.tsx  styles.css</div>\n  </div>\n</div>",
    "states": [
      {
        "id": "open",
        "zh": "未处理",
        "note": "刚提出，还没交给 Agent。"
      },
      {
        "id": "queued",
        "zh": "已交给 Agent",
        "note": "排在队里，写第几位，还能撤回。"
      },
      {
        "id": "receipt",
        "zh": "有回执",
        "note": "Agent 改完交了回执，等提意见的人确认。"
      },
      {
        "id": "resolved",
        "zh": "已解决",
        "note": "提意见的人确认了，卡变淡留着。"
      }
    ]
  },
  {
    "id": "turn",
    "zh": "回合栏加队列",
    "blurb": "Agent 在做什么、后面还排着谁、怎么停；回合结束后留一行上一回合的结果。",
    "parts": [
      "锁定插件 turn-bar 的回合栏",
      "锁定插件 queue 的队列按钮与列表",
      "Chip、Menu"
    ],
    "mode": "live",
    "code": "import { TurnBar } from \"@kanyun-ai-infra/band-turn-bar\";\nimport { Queue } from \"@kanyun-ai-infra/band-queue\";\n\n// 锁定插件，不在自己的插件里再画一份；要读回合状态用公开的 ctx.turns\nconst turn = await ctx.turns.state(); // { current, last, queue }",
    "states": [
      {
        "id": "idle",
        "zh": "空闲",
        "note": "没有回合在跑，留一行上一回合的结果。"
      },
      {
        "id": "running",
        "zh": "进行中，后面排着队",
        "note": "一个项目同时只跑一个回合，其余先到先排。"
      },
      {
        "id": "stopping",
        "zh": "正在停下",
        "note": "有人点了停止，等 Agent 收尾。"
      }
    ]
  },
  {
    "id": "params",
    "zh": "参数表单",
    "blurb": "阶段声明了参数，就按 schema 画表单：必填、可选值、要二次确认的值。",
    "parts": [
      "插件 params-form",
      "SettingsField 一类的表单组件",
      "ConfirmDialog"
    ],
    "mode": "live",
    "code": "# workshop.yaml 的阶段\nstages:\n  render:\n    params:\n      type: object\n      required: [title, ratio]\n      properties:\n        title: { type: string, title: 片名 }\n        ratio: { type: string, enum: [\"16:9\", \"9:16\"], default: \"16:9\" }\n        public: { type: boolean, title: 外网可看, confirm: 外网访问开启后不能关闭，确定打开吗？ }",
    "states": [
      {
        "id": "default",
        "zh": "按默认值起",
        "note": "字段取 schema 的默认值，必填没填的不让提交。"
      },
      {
        "id": "ready",
        "zh": "填好了，可以开始",
        "note": "必填都齐了，按钮亮起；打开「外网可看」这类值会先二次确认。"
      },
      {
        "id": "readonly",
        "zh": "没有提交权限",
        "note": "按钮置灰，悬停写原因；服务端照旧逐动作判。"
      }
    ]
  },
  {
    "id": "version",
    "zh": "版本切换",
    "blurb": "看哪一版：最新版能改能提意见，切到旧版本只读，回到最新才恢复。",
    "parts": [
      "锁定插件 version-switch 的版本栏",
      "Select、Chip"
    ],
    "mode": "live",
    "code": "// 锁定插件，由项目页挂在查看器上方；自己的查看器只收宿主传来的版本\nctx.version.current();            // 正看着的版本，null 表示最新\nctx.version.subscribe(setCurrent); // 切换时通知",
    "states": [
      {
        "id": "latest",
        "zh": "最新版",
        "note": "正看着最新一版，可以编辑、提意见。"
      },
      {
        "id": "old",
        "zh": "旧版本只读",
        "note": "切到 v1：只读查看，要改先回到最新版。"
      }
    ]
  }
];
