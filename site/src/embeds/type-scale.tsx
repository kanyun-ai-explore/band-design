import tokens from "virtual:token-values";
// 字号样张：档位与像素值来自构建时解析的 tokens.css，每档配一句真实界面里会出现的文字，按该档字号画出来。
// 用途一列是文档，跟着 components.css 与插件里的实际用法写。
// React 版，原件是旧 VitePress 站的 TypeScale.vue。
import type { ReactNode } from "react";
import "./type-scale.css";

const ROLES: { name: string; use: string; sample: string; mono?: boolean }[] = [
  { name: "display", use: "工作台、工坊首页的问候", sample: "下午好，今天做点什么" },
  { name: "h1", use: "整页的标题：产物库、设置、插件", sample: "产物库" },
  { name: "h2", use: "文档里的一级标题、设置页手机版标题", sample: "第一节 分牛问题" },
  { name: "title", use: "项目名", sample: "牛的分配 · 课堂教具" },
  { name: "lead", use: "主区标题、对话输入框、弹窗标题", sample: "试用与评审" },
  { name: "body", use: "侧栏导航行、评论框正文", sample: "按钮颜色改成课堂主题色" },
  { name: "row", use: "按钮、输入框、列表的主行", sample: "交给 Rondo" },
  { name: "ui", use: "下拉、分段、标签页、流水与回执", sample: "预览 · 代码" },
  { name: "dense", use: "分组标题、行里的时间、队列、小按钮", sample: "排队 · 第 2 位" },
  { name: "meta", use: "状态 chip、说明文字、意见卡抬头", sample: "待确认 · 2 分钟前" },
  { name: "caption", use: "标签、文件路径、提示", sample: "src/pages/index.html", mono: true },
  { name: "badge", use: "意见编号、计数", sample: "12" },
  { name: "doc-h1", use: "文档阅读的一级标题（只在正文里）", sample: "春季读书会海报" },
  { name: "doc-h2", use: "文档阅读的二级标题", sample: "想要的感觉" },
  { name: "doc-h3", use: "文档阅读的三级标题", sample: "三段文案" },
  { name: "doc", use: "文档阅读的正文：Markdown、长说明", sample: "安静、不催促，像周末午后路过阅览室。" },
];

// tokens.css 与这张表必须一一对应：多一档、少一档、改了名都报错，不让首页的档数和表对不上。
// 旧站在构建时报；本站在模块加载时报（virtual:token-values 是构建期生成的，dev 与构建产物里都会跑到）。
const fsTokens = tokens.filter((t) => t.name.startsWith("--fs-"));
const missing = ROLES.filter((r) => !fsTokens.some((t) => t.name === `--fs-${r.name}`)).map(
  (r) => r.name,
);
const extra = fsTokens
  .filter((t) => !ROLES.some((r) => t.name === `--fs-${r.name}`))
  .map((t) => t.name);
if (missing.length || extra.length) {
  throw new Error(
    `TypeScale 与 tokens.css 的 --fs-* 不一致：缺 ${missing.join(", ") || "无"}，多 ${extra.join(", ") || "无"}`,
  );
}

const ROWS = ROLES.map((r) => ({
  ...r,
  value: fsTokens.find((t) => t.name === `--fs-${r.name}`)?.light,
}));

export function TypeScale(): ReactNode {
  return (
    <div className="ds-ts">
      {ROWS.map((r) => (
        <div key={r.name} className="ds-ts-row">
          <div className="ds-ts-meta">
            <code>--fs-{r.name}</code>
            <span>{r.value}</span>
          </div>
          <p
            className={r.mono ? "ds-ts-sample ds-ts-mono" : "ds-ts-sample"}
            style={{ fontSize: `var(--fs-${r.name})` }}
          >
            {r.sample}
          </p>
          <p className="ds-ts-use">{r.use}</p>
        </div>
      ))}
    </div>
  );
}
