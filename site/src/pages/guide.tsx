/** 指南 · 开始：插件里怎么用 Band Design 的组件（不用装包、不用引样式），以及怎么交给 agent。 */
import { href } from "../routes";

export function GuidePage() {
  return (
    <article className="ds-article">
      <h1>开始</h1>
      <p className="ds-lede">
        Band Design 是 Band
        的界面体系：令牌、组件和整页模板。写插件或工坊视图时照这里用，画出来和产品里一模一样。
      </p>
      <h2>不用安装</h2>
      <p>插件运行在 Band 里，宿主已经带着组件包和样式。插件代码里直接引，打包时不会再带一份：</p>
      <pre className="ds-code">
        <code>{`import { Combobox, SettingsLayout, toast } from "band-design";`}</code>
      </pre>
      <h2>样式只用令牌</h2>
      <p>
        颜色、字号、圆角、阴影、动效都用 <a href={href("/theme/tokens")}>令牌</a>
        ，不写死值。类名组件（按钮、输入框、分段……）直接写类名，React 组件自己带样式。
      </p>
      <h2>交给 agent</h2>
      <p>每个组件页右上角有「复制给 agent」：引入、用法和规则拼成一段，贴给 agent 照着写。</p>
      <h2>接着看</h2>
      <ul>
        <li>
          <a href={href("/components")}>组件</a>：按用途分组，每个都有示例、代码、API 和行为表。
        </li>
        <li>
          <a href={href("/pages")}>页面</a>：项目页的构成、工坊整页与设置页的拼法、写插件的规矩。
        </li>
        <li>
          <a href={href("/theme/tokens")}>主题</a>
          ：浅色与深色的主要令牌（颜色、圆角、字号、阴影、动效与层级）。
        </li>
      </ul>
    </article>
  );
}
