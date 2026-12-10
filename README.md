<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/hero-dark.svg">
    <img alt="Band Design" src=".github/assets/hero-light.svg" width="100%">
  </picture>
</p>

<h1 align="center">Band Design</h1>

<p align="center">
  人和 Agent 共用的界面，怎么设计、怎么运作。<br>
  Band 的令牌、组件与页面规范：每一条都写清用在哪、为什么，在各种状态和宽度下长什么样。
</p>

<p align="center">
  <a href="https://kanyun-ai-explore.github.io/band-design/"><img alt="site" src="https://img.shields.io/badge/site-Band%20Design-3462e6"></a>
  <a href="https://www.npmjs.com/package/band-design"><img alt="band-design" src="https://img.shields.io/npm/v/band-design?label=band-design"></a>
  <a href="https://www.npmjs.com/package/@kanyun-ai-infra/band-tokens"><img alt="band-tokens" src="https://img.shields.io/npm/v/@kanyun-ai-infra/band-tokens?label=band-tokens"></a>
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-Apache--2.0-blue"></a>
</p>

<p align="center">
  <a href="https://kanyun-ai-explore.github.io/band-design/"><b>在线站点</b></a> ·
  <a href="https://kanyun-ai-explore.github.io/band-design/theme">基础</a> ·
  <a href="https://kanyun-ai-explore.github.io/band-design/components">组件</a> ·
  <a href="https://kanyun-ai-explore.github.io/band-design/pages">页面</a> ·
  <a href="#在插件里使用">在插件里使用</a> ·
  <a href="#交给-agent">交给 Agent</a>
</p>

> **English.** Band Design is the design system behind [Band](https://kanyun-ai-explore.github.io/band/), a platform where teams review, comment on and ship what AI produces. This repository contains its design tokens (`packages/tokens`), React component library (`packages/design`), and public documentation site (60 documented component pages with live previews and page-level rules for building Band plugins). Components ship on npm as [`band-design`](https://www.npmjs.com/package/band-design); tokens as [`@kanyun-ai-infra/band-tokens`](https://www.npmjs.com/package/@kanyun-ai-infra/band-tokens). The site and docs are written in Chinese. This repository does not accept external pull requests — please submit feedback or bug reports via [Band Community Issues](https://github.com/kanyun-ai-explore/band-community/issues/new/choose).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/shot-wall-dark.png">
  <img alt="Band Design 组件墙：意见卡的几种状态、发送框、按钮、队列、带附件的消息与 Agent 执行过程，均为站点上的真实渲染" src=".github/assets/shot-wall-light.png" width="100%">
</picture>

## 这是什么

Band 是在 AI 产出的交付物上做团队协作的平台。项目页上的每一块界面都由插件拼成，Band Design 让平台自带的插件和你写的插件看起来、用起来是同一个产品。

本仓是 Band Design 令牌、组件库与文档站点的单仓源码。站点分三部分：

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="https://kanyun-ai-explore.github.io/band-design/theme">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset=".github/assets/shot-theme-dark.png">
          <img alt="基础：颜色、字号、间距、动效的样张" src=".github/assets/shot-theme-light.png">
        </picture>
      </a>
      <p><b><a href="https://kanyun-ai-explore.github.io/band-design/theme">基础</a></b><br>颜色、字、间距、边界与圆角、动效、状态符号、文案、主题，以及标志、工坊图标、头像。每个值都来自同一份令牌文件。</p>
    </td>
    <td width="33%" valign="top">
      <a href="https://kanyun-ai-explore.github.io/band-design/components">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset=".github/assets/shot-components-dark.png">
          <img alt="组件：意见卡的几种状态" src=".github/assets/shot-components-light.png">
        </picture>
      </a>
      <p><b><a href="https://kanyun-ai-explore.github.io/band-design/components">组件</a></b><br>60 个组件页，每页都有活的预览台（浅色、深色、390 宽）、变体与状态、API、代码、何时用与何时不用、键盘与读屏行为。</p>
    </td>
    <td width="33%" valign="top">
      <a href="https://kanyun-ai-explore.github.io/band-design/pages">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset=".github/assets/shot-pages-dark.png">
          <img alt="页面：待确认的意见卡（带回执与确认按钮）与回合行" src=".github/assets/shot-pages-light.png">
        </picture>
      </a>
      <p><b><a href="https://kanyun-ai-explore.github.io/band-design/pages">页面</a></b><br>项目页的构成、四种布局与屏幕适配，五种工坊整页与设置页的拼法，以及写面板、查看器、浮层时要守的规矩。</p>
    </td>
  </tr>
</table>

## 四条原则

| 原则 | 含义 |
|---|---|
| **一种颜色，一种含义** | 蓝是 Agent 与焦点，琥珀是「需要你」，紫、绿、红是待确认、完成、失败。颜色不拿来装饰，看颜色就知道状态。 |
| **最多一圈** | 从页面背景往里看，最多穿过一圈闭合边框。只给能拿走或浮起的东西画圈，容器里的行靠间距分开。 |
| **动效踩同一个节拍** | ♩ = 120：按下 125ms，弹框 250ms，呼吸一拍 500ms，循环一小节 2s。系统要求减少动态时全部停下。 |
| **一切皆插件** | 平台自带的界面和你写的插件用同一套组件与令牌，没有只给官方用的样式。 |

## 在插件里使用

插件运行在 Band 里时，宿主已经带着组件包与样式，插件代码直接引用即可，打包时不会再带一份：

```ts
import { Avatar, Combobox, toast } from "band-design";
```

本地开发需要类型与编辑器提示时，把组件包装成开发依赖：

```bash
npm install -D band-design
```

类名组件（按钮、输入框、分段等）直接写类名，例如 `<button type="button" class="btn primary">交给 Rondo</button>`；颜色、字号、圆角、阴影、动效一律用令牌 `var(--…)`，不写死数值。从零开始写插件，见 [Band 官方插件](https://github.com/kanyun-ai-explore/band-official-plugins)。

## 交给 Agent

站点为写界面的 coding agent 准备了三份机器可读的入口：

| 文件 | 用途 |
|---|---|
| [`rules.md`](https://kanyun-ai-explore.github.io/band-design/rules.md) | 常驻规则，整段贴进你仓库的 `AGENTS.md` 或 `CLAUDE.md` |
| [`components.json`](https://kanyun-ai-explore.github.io/band-design/components.json) | 组件清单：名字、用途、页面、引法、props |
| [`llms.txt`](https://kanyun-ai-explore.github.io/band-design/llms.txt) | 全站索引；`llms-full.txt` 为全文，每页另有 `.md` 原文 |

每个组件页右上角有「复制给 agent」，把引入、用法和规则拼成一段，贴给 agent 照着写。

## 仓库结构

```text
packages/tokens/  设计令牌与基础样式（发布为 @kanyun-ai-infra/band-tokens）
packages/design/  React 展示件与交互组件库（发布为 band-design）
foundations/      基础各页的正文（Markdown）
components/       组件各页的正文（60 个组件页）
views/            「页面」一节的规则正文
site/             文档站点源码（React + Vite），直接消费本地 workspace 包
scripts/          本地预览、覆盖校验与发布自检
```

维护者本地运行与检查流程见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 反馈与参与

- 本仓暂不接收外部 Pull Request（自动关闭外部 PR）。
- 文档有误、示例异常、需要新的组件或规范：请到 Band Community [选择反馈模板](https://github.com/kanyun-ai-explore/band-community/issues/new/choose)提交 Issue。
- 安全问题请勿公开提交，请按[私密漏洞报告](https://github.com/kanyun-ai-explore/band-community/security/advisories/new)流程报告。

## 许可

[Apache-2.0](LICENSE)
