/**
 * 区块：几个组件合成一块能直接用的协作功能。每块列出状态，每个状态一张截图（浅色、深色、390 各一张）。
 *
 * 意见卡与参数表单是截图：拍的是 Band 仓锁定插件（comment、params-form）的真组件，数据是虚构夹具。锁定插件和内核
 * 没有发到 npm，本仓只用已发布的包，所以放截图；插件改了外观，在 Band 仓重拍、替换 `shots/` 里同名文件。
 * 版本切换用已发布的 band-design `VersionPager` 直接渲染（`mode: "render"`），不放截图。
 * 产品里已经没有单独的回合栏（进度在对话里 Rondo 的卡片上，停止在发送键上），回合块删掉了。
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
  id: "comment" | "params" | "version";
  zh: string;
  blurb: string;
  /** 用了哪些插件与组件，一行一条。 */
  parts: readonly string[];
  /** 截图里是插件导出的真组件（live），还是本站用已发布的组件直接渲染（render，不放截图）。 */
  mode: "live" | "render";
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
    "mode": "live",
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
        "note": "Agent 改完交了回执（改了什么、用时、改了几个文件），等提意见的人确认；也能直接关闭意见。"
      },
      {
        "id": "resolved",
        "zh": "已解决",
        "note": "提意见的人确认了，卡变淡留着。"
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
        "note": "按钮置灰，悬停才写原因；服务端照旧逐动作判。"
      }
    ]
  },
  {
    "id": "version",
    "zh": "版本切换",
    "blurb": "看哪一版：查看器那一行右端「‹ vN / N ›」一步一版地翻；看旧版时版本号前面写「最新版本 vN」，点了回到最新。旧版照样能提意见，内容区底部浮一条「发起新版」。",
    "parts": [
      "band-design 的 VersionPager",
      "锁定插件 project 把它放进查看器那一行，接 ctx.version"
    ],
    "mode": "render",
    "code": "import { VersionPager } from \"band-design\";\n\n<VersionPager\n  count={versions.length}\n  index={current}\n  label={`v${current}`}\n  onChange={setCurrent}\n  latest={current < versions.length ? { label: `v${versions.length}`, onSelect: () => setCurrent(versions.length) } : undefined}\n/>",
    "states": [
      {
        "id": "latest",
        "zh": "最新版",
        "note": "正看着最新一版：「‹ v3 / 3 ›」，往后的箭头不能点。"
      },
      {
        "id": "old",
        "zh": "看旧版本",
        "note": "翻到 v1：左边出「最新版本 v3」，点了回到最新；意见照样能提，钉在这一版上。"
      }
    ]
  }
];
