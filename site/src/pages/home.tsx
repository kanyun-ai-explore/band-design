/**
 * 首页：先把 Band 的项目页拆开给人看（各块怎么拼、换布局和变窄时怎么让位），再给四条贯穿全站的原则、
 * 这套规范的规模，和三个部分的入口。颜色、字号、圆角、节拍、场景数从令牌文件与场景表里数出来；
 * 状态符号、布局、断点还没有可数的源头，先手写，改了要同步。
 */
import tokens from "virtual:token-values";
import { type CSSProperties, useRef } from "react";
import { LayoutMorph } from "../embeds/layout-morph";
import { SCENES } from "../embeds/layout-scenes";
import { useInView } from "../embeds/motion";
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
  { n: 8, unit: "种状态符号", note: "侧栏、意见卡、回合栏同一套" },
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
        <h2>四条贯穿全站的原则</h2>
        <div className="ds-hm-grid">
          <article>
            <div className="ds-hm-fig ds-hm-dots" aria-hidden="true">
              <i style={{ "--c": "var(--accent)" } as CSSProperties} />
              <i style={{ "--c": "var(--warn)" } as CSSProperties} />
              <i style={{ "--c": "var(--wait)" } as CSSProperties} />
              <i style={{ "--c": "var(--ok)" } as CSSProperties} />
              <i style={{ "--c": "var(--bad)" } as CSSProperties} />
            </div>
            <h3>一种颜色，一种含义</h3>
            <p>
              蓝是 Agent 与焦点，琥珀是「需要你」，紫、绿、红是待确认、完成、失败。颜色不拿来装饰，看颜色就知道状态。
            </p>
          </article>
          <article>
            <div className="ds-hm-fig ds-hm-ring" aria-hidden="true">
              <div className="ds-hm-bad">
                <div>
                  <div />
                </div>
              </div>
              <div className="ds-hm-good">
                <i />
                <i />
                <i />
              </div>
            </div>
            <h3>最多一圈</h3>
            <p>
              从页面背景往里看，最多穿过一圈闭合边框。只给能拿走或浮起的东西画圈，容器里的行靠间距分开。
            </p>
          </article>
          <article>
            <div className="ds-hm-fig ds-hm-beats" aria-hidden="true">
              <i style={{ "--w": "6.25%" } as CSSProperties} />
              <i style={{ "--w": "12.5%" } as CSSProperties} />
              <i style={{ "--w": "25%" } as CSSProperties} />
              <i style={{ "--w": "100%" } as CSSProperties} />
            </div>
            <h3>动效踩同一个节拍</h3>
            <p>
              ♩ = 120：按下 125ms，弹框 250ms，呼吸一拍 500ms，循环一小节
              2s。系统要求减少动态时全部停下。
            </p>
          </article>
          <article>
            <div className="ds-hm-fig ds-hm-slots" aria-hidden="true">
              <i />
              <i className="ds-hm-on" />
              <i />
              <i />
              <i />
              <i />
            </div>
            <h3>一切皆插件</h3>
            <p>
              项目页上每一块都是插件，平台自己的面板也只用公开接口。所以这份规范对平台和插件作者是同一份。
            </p>
          </article>
        </div>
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
