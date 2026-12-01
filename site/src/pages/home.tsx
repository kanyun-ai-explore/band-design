/**
 * 首页：先把 Band 的项目页拆开给人看（各块怎么拼、换布局和变窄时怎么让位），再给四条贯穿全站的原则、
 * 这套规范的规模，和三个部分的入口。颜色、字号、圆角、节拍、场景数从令牌文件与场景表里数出来；
 * 状态符号、布局、断点还没有可数的源头，先手写，改了要同步。
 */
import tokens from "virtual:token-values";
import { Icon } from "band-design";
import { ArrowRight } from "lucide-react";
import { useRef } from "react";
import { LayoutMorph } from "../embeds/layout-morph";
import { useInView } from "../embeds/motion";
import { href } from "../routes";
import "./home.css";

const colorTokens = tokens.filter((t) => t.dark !== undefined && /^(#|rgba)/.test(t.light)).length;
const count = (re: RegExp) => tokens.filter((t) => re.test(t.name)).length;
const px = (re: RegExp) =>
  tokens.filter((t) => re.test(t.name)).map((t) => Number.parseFloat(t.light));
const radii = px(/^--r(-|$)/).sort((a, b) => a - b);
const sizes = px(/^--fs-/).sort((a, b) => b - a);

const controls = px(/^--control-h-(sm|md|lg)$/).sort((a, b) => a - b);

const SCALE = [
  { n: colorTokens, unit: "个颜色令牌", note: "浅色、深色各一套值" },
  { n: sizes.length, unit: "档字号", note: `${sizes.at(-1)} 到 ${sizes[0]}，密处半像素一档` },
  { n: radii.length, unit: "档圆角", note: radii.join(" / ") },
  { n: count(/^--(sixteenth|eighth|beat|bar)$/), unit: "个节拍时长", note: "125 到 2000ms，每分钟 120 拍" },
  { n: controls.length, unit: "档控件高", note: `${controls.join(" / ")}，触屏 30 / 36 / 44` },
  { n: 4, unit: "档主区宽度", note: "宽 · 中 · 窄 · 手机，按主区不按屏幕" },
  { n: 3, unit: "种页面骨架", note: "集合页 · 阅读页 · 工作台" },
  { n: 8, unit: "种状态符号", note: "侧栏、意见卡、对话同一套" },
];

/** 七条原则：骨架是 Band 的叙事，一支乐队围着同一份乐谱排练。全文在「页面 · 原则」。 */
const PRINCIPLES = [
  { t: "作品是主角", d: "产物拿最大的面积和最高的对比，页头、工具栏、侧栏往后退。主区是一张白纸。" },
  { t: "提意见永远在同一个地方", d: "意见写在作品上；「提意见」固定在项目页头，任何宽度都不收、不挪。" },
  { t: "一种颜色，一种含义", d: "蓝是 Agent 与焦点，琥珀是「需要你」，紫、绿、红是待确认、完成、失败。" },
  { t: "最多一圈，远近分层", d: "桌、纸、浮、罩四层各一种阴影，从背景往里最多穿过一圈边框。" },
  { t: "踩同一个节拍", d: "每分钟 120 拍：按下 125ms，弹框 250ms，呼吸一拍 500ms，循环一小节 2s。" },
  { t: "一切皆插件，只用已有的件", d: "平台的面板也只用公开接口和 Band Design，缺的先补进 Band Design。" },
  { t: "人人都能上台", d: "对比度过 WCAG AA；键盘、触屏、读屏同等；能撤的不确认，不可撤的先确认。" },
];

const PARTS = [
  {
    to: "/theme",
    t: "基础",
    d: "颜色、字、间距、边界与圆角、动效，状态符号、文案、主题三条约定，以及标志、工坊 icon、头像和背后的乐队叙事。每个值从令牌文件生成，浅色深色并排。",
  },
  {
    to: "/components",
    t: "组件",
    d: "按钮与三档控件、表单、集合页、版本切换、对话与回合卡片、头像。每种状态、鼠标与触屏两档都画出来。",
  },
  {
    to: "/pages",
    t: "页面",
    d: "七条原则，集合页、阅读页、工作台三种骨架，项目页的构成与屏幕适配，五种工坊整页与设置页，写插件时守的规矩。",
  },
];

export function HomePage() {
  const principles = useRef<HTMLElement>(null);
  const { seen } = useInView(principles, 0.2);
  return (
    <div className="ds-home">
      <section className="ds-hm-hero">
        <p className="ds-hm-eyebrow">Band Design</p>
        <h1>
          人和 Agent 共用的界面，
          <br className="ds-hm-br" />
          怎么设计、怎么运作
        </h1>
        <p className="ds-hm-lead">
          Band
          的颜色、字、组件和视图规范。每一条都写清楚用在哪、为什么，在各种状态和宽度下长什么样。插件照着做，看起来、用起来就和平台本身一样。
        </p>
        <div className="ds-hm-cta">
          <a className="ds-hm-btn ds-hm-primary" href={href("/pages/project")}>
            看项目页怎么构成
          </a>
          <a className="ds-hm-btn" href={href("/theme")}>
            从基础开始
          </a>
          <a className="ds-hm-btn" href={href("/start")}>
            怎么用
          </a>
        </div>
      </section>

      <section className="ds-hm-anatomy" aria-label="Band 项目页示意图">
        <LayoutMorph />
      </section>

      <section ref={principles} className={seen ? "ds-hm-principles ds-hm-seen" : "ds-hm-principles"}>
        <h2>七条原则</h2>
        <ol className="ds-hm-seven">
          {PRINCIPLES.map((p, i) => (
            <li key={p.t}>
              <span className="ds-hm-n">{i + 1}</span>
              <h3>{p.t}</h3>
              <p>{p.d}</p>
            </li>
          ))}
        </ol>
        <a className="ds-hm-more" href={href("/pages/principles")}>
          每条怎么看、怎么用、怎么自查
          <Icon icon={ArrowRight} />
        </a>
      </section>

      <section className="ds-hm-scale">
        <h2>这套规范有多大</h2>
        <dl>
          {SCALE.map((s) => (
            <div key={s.unit}>
              <dt>
                <b>{s.n}</b> {s.unit}
              </dt>
              <dd>{s.note}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="ds-hm-parts">
        <h2>三个部分</h2>
        <div className="ds-hm-cards">
          {PARTS.map((p) => (
            <a key={p.to} href={href(p.to)}>
              <b>{p.t}</b>
              <span>{p.d}</span>
              <i aria-hidden="true">
                <Icon icon={ArrowRight} />
              </i>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
