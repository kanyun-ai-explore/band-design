# 参与与维护指南

> **暂不接收外部 PR**：本仓由维护团队直接维护，当前不接收外部 Pull Request（外部提交的 PR 会被工作流自动关闭）。如需反馈问题、建议新组件或报告文档错误，请前往 [Band Community](https://github.com/kanyun-ai-explore/band-community/issues/new/choose) 提交 Issue。
>
> **No External PRs**: This repository does not accept external pull requests. Please submit bug reports or suggestions via [Band Community Issues](https://github.com/kanyun-ai-explore/band-community/issues/new/choose).

## 反馈问题

文档有误、示例异常、需要新的组件或规范，请到 Band Community [选择反馈模板](https://github.com/kanyun-ai-explore/band-community/issues/new/choose)提交，写清页面地址、实际表现与预期表现，附浅色或深色下的截图更有帮助。

安全问题请勿公开提交，请按[私密漏洞报告](https://github.com/kanyun-ai-explore/band-community/security/advisories/new)流程报告。

## 维护者本地开发

本仓是 pnpm monorepo，同时承载设计令牌（`packages/tokens`）、React 组件库（`packages/design`）与文档站点（根目录 `site/`，含 60 个组件页）。需要 Node 22.19 及以上与 pnpm 10。

```bash
pnpm install
pnpm build:packages  # 构建 packages/design（输出到 packages/design/dist）
pnpm dev             # http://localhost:5183/band-design/，改完即时刷新
pnpm build           # 构建站点到 dist/，并核对路由、旧地址、llms 与 .md 原文
pnpm start           # 预览 dist，http://localhost:8080/band-design/
```

修改 `packages/design` 的公开导出或 Props 类型后，运行 `pnpm build:packages && pnpm site:props` 更新 `props.generated.json`。

## 目录对应

| 修改内容 | 目录位置 |
|---|---|
| 设计令牌、颜色与基础类名样式 | `packages/tokens/` |
| React 展示件与交互组件源码 | `packages/design/` |
| 基础规范各页正文 | `foundations/*.md` |
| 组件说明、用法、状态与行为表 | `components/<slug>.md` |
| 页面与插件规范正文 | `views/*.md` |
| 站点外框、预览台与演示夹具 | `site/src/` |

颜色、字号、圆角、阴影与动效一律引用令牌，不写死字面值。新增组件页与站点约定见 [AGENTS.md](AGENTS.md)。

## 提交前检查（维护者）

```bash
pnpm build:packages  # 构建组件包
pnpm test:packages   # 组件包单元测试
pnpm check           # 类型检查、props 一致性、导出覆盖率、根入口 import、泄露扫描与样式字面值门禁
pnpm test            # 站点与脚本单元测试
pnpm test:behavior   # 类名组件键盘与读屏行为测试
pnpm build && pnpm check:dist  # 站点构建与产物扫描
```

样式里写死的颜色、字号、间距、圆角只减不增：新样式使用令牌；清理字面值后运行 `node scripts/check-style-literals.mjs --update` 同步更新基线。

本仓公开可见：不要写入内部域名、内部仓库地址、真实项目名或真实人名；演示数据一律虚构。

## 许可

本仓代码与文档遵循 [Apache-2.0](LICENSE) 许可。
