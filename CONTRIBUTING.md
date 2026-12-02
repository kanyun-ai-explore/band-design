# 参与 Band Design

感谢你愿意改进 Band Design。本仓是 Band Design 站点的源码；令牌与组件本身在 npm 上的 `band-design`、`@kanyun-ai-infra/band-tokens` 包里发布，本仓只消费已发布的版本。

## 报问题

文档有误、示例跑不通、想要新的组件或规则，请到 Band Community [选择反馈模板](https://github.com/kanyun-ai-explore/band-community/issues/new/choose)提交，写清页面地址、看到了什么、本来以为会看到什么，附浅色或深色下的截图更好。

安全问题请勿公开提交，按[私密漏洞报告](https://github.com/kanyun-ai-explore/band-community/security/advisories/new)流程报告。

## 本地运行

需要 Node 22.19 及以上与 pnpm 10。

```bash
pnpm install
pnpm dev       # http://localhost:5183/band-design/，改完即时刷新
pnpm build     # 构建到 dist/，并核对每个路由、旧地址、llms 与 .md 原文都在
pnpm start     # 预览 dist，http://localhost:8080/band-design/
```

升级 `band-design` 或 `@kanyun-ai-infra/band-tokens` 后重启 dev；升级 `band-design` 后跑 `pnpm site:props` 重新生成 props 表。

## 改什么、改哪里

| 想改 | 改这里 |
|---|---|
| 基础各页的规则 | `foundations/*.md` |
| 某个组件的说明、何时用、行为表 | `components/<组件>.md` |
| 项目页、工坊整页、写插件的规则 | `views/*.md` |
| 首页、预览台、站点外框 | `site/src/` |

改规则只改 Markdown；颜色、圆角、阴影、动效等取值从令牌解析，不手抄。加组件页的要求、站点的内部约定见 [AGENTS.md](AGENTS.md)。

## 提交前

```bash
pnpm check     # 类型检查、props 表不过期、import 只从 band-design 根入口引、仓内泄露门禁、样式字面值不增
pnpm test      # 单元测试
pnpm test:behavior  # 类名组件的键盘与读屏行为测试
```

样式里写死的颜色、字号、间距、圆角只许减不许增：新样式用令牌；把字面值换成令牌后跑 `node scripts/check-style-literals.mjs --update`，把降下来的基线一起提交。

改界面的 PR 请附三张截图：浅色、深色、390 宽。390 宽下页面不能横向滚动，控制台不能有报错。

本仓会公开：不要写入内部域名、内部仓库地址、真实项目或真实人名；演示数据一律虚构。

## 许可

提交的改动按本仓的 [Apache-2.0](LICENSE) 许可。
