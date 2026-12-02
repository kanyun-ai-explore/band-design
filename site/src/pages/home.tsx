/**
 * 首页：先把 Band 的项目页拆开给人看（各块怎么拼、换布局和变窄时怎么让位），再给七条原则（配图同原则页）、
 * 这套规范的规模，和三个部分的入口。颜色、字号、圆角、节拍、场景数从令牌文件与场景表里数出来；
 * 状态符号、布局、断点还没有可数的源头，先手写，改了要同步。
 */
import tokens from "virtual:token-values";
import { useRef } from "react";
import { LayoutMorph } from "../embeds/layout-morph";
import { SCENES } from "../embeds/layout-scenes";
import { useInView } from "../embeds/motion";
import { PrincipleFigure } from "../embeds/principle-figs";
import { RULES } from "../patterns/patterns";
import { href } from "../routes";
import "./home.css";

const colorTokens = tokens.filter((t) => t.dark !== undefined && /^(#|rgba)/.test(t.light)).length;
const count = (re: RegExp) => tokens.filter((t) => re.test(t.name)).length;
const px = (re: RegExp) =>
  tokens.filter((t) => re.test(t.name)).map((t) => Number.parseFloat(t.light));
const radii = px(/^--r(-|$)/).sort((a, b) => a - b);
const sizes = px(/^--fs-/).sort((a, b) => b - a);

const SCALE = [
  { n: colorTokens, unit: "个颜色令牌", note: "浅色、深色各一套值" },
  { n: sizes.length, unit: "档字号", note: `${sizes.at(-1)} 到 ${sizes[0]}，密处半像素一档` },
  { n: radii.length, unit: "档圆角", note: radii.join(" / ") },
  { n: count(/^--(sixteenth|eighth|beat|bar)$/), unit: "个节拍时长", note: "125 到 2000ms，♩ = 120" },
  { n: 8, unit: "种状态符号", note: "侧栏、意见卡、对话里的回合卡片同一套" },
  { n: 4, unit: "种布局", note: "flow · chat · board · custom" },
  { n: 2, unit: "个断点", note: "1280 收侧栏，860 换单栏" },
  { n: SCENES.length, unit: "个界面场景", note: "首屏示意图逐个演示" },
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
    d: "按钮、表单控件、标签页、头像、意见卡、状态符号。每种状态都画出来。",
  },
  {
    to: "/pages",
    t: "页面",
    d: "项目页由哪几块组成、四种布局与宽度，五种工坊整页与设置页拿来当起点，写插件时守的规矩与设计清单。",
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
          <a className="btn primary lg" href={href("/pages/project")}>
            看项目页怎么构成
          </a>
          <a className="btn lg" href={href("/theme")}>
            从基础开始
          </a>
          <a className="btn lg" href={href("/start")}>
            怎么用
          </a>
        </div>
      </section>

      <section className="ds-hm-anatomy" aria-label="Band 项目页示意图">
        <LayoutMorph />
      </section>

      <section ref={principles} className={seen ? "ds-hm-principles ds-hm-seen" : "ds-hm-principles"}>
        <h2>七条原则</h2>
        <div className="ds-hm-grid">
          {RULES.map((r) => (
            <article key={r.t}>
              <PrincipleFigure kind={r.fig} />
              <h3>{r.t}</h3>
              <p>{r.look}</p>
            </article>
          ))}
        </div>
        <a className="ds-hm-more" href={href("/patterns")}>
          每条怎么看、怎么用、怎么自查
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
              <i aria-hidden="true">→</i>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
