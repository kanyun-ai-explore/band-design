# Band Design 站点

Band 设计规范站部署到 GitHub Pages，公开地址使用 `/band-design/`。它有两个用途：

1. 让人一眼看出这套设计是成套、精细的；
2. 把组件和视图怎么设计、怎么运作、怎么交互讲清楚，写 View 插件的人照着做。

本仓的地图与规则在 [AGENTS.md](AGENTS.md)。

## 本地跑

```bash
pnpm install
pnpm dev       # http://localhost:5183/band-design/，改完即时刷新
pnpm build     # vite build 直接输出 dist/，再核契约（每个路由与旧地址、llms、.md 原文都在）
pnpm start     # 预览 dist，http://localhost:8080/band-design/
```

令牌、组件都来自 npm 上的 `@kanyun-ai-infra/band-tokens`、`band-design`，升级依赖后重启 dev。

## 发布

推送到 main 后，Pages 工作流构建并扫描源树与 `dist/`。需要私有预览时，先将 Pages 的来源设成 GitHub Actions、可见性设成 Private，再从 main 手动运行 Pages，打开 `private_preview`。工作流发布前复核站点可见性，并按私有预览地址的路径构建。

公开前删除仓库变量 `PRIVATE_CI_RUNS_ON`，复核仓库没有组织 runner 组访问，并确认工作流已使用 GitHub 托管 runner。仓库与 Pages 都设成 Public 后，推送到 main 会构建、扫描并部署到公开站点，部署前复核站点可见性为 Public；切换后从 main 手动运行一次 Pages（不勾 `private_preview`），按公开地址重新构建产物。

发布扫描使用导出门禁提供的词表与扫描器快照，由维护者在仓库的 Actions secret `PAGES_SCAN_BUNDLE` 中配置。它仅包含扫描工具和词表。更换快照后复跑 Pages 检查。

## 现在有什么（2026-10-26）

| 部分 | 页面 | 状态 |
|---|---|---|
| 首页 | `site/src/pages/home.tsx` | 项目页拆解动画（8 个场景）、四条原则、规模数字、三个部分入口。完成 |
| 页面 | `views/` 10 页 + `site/src/pages/templates.tsx` | 2026-11-17 视图、模板、区块并成「页面」（`/pages`）：项目页（构成、四种布局、屏幕适配）、工坊整页 5 种（整页示意 + 锁定区块）、设置页（并进视图 · 设置）、写插件（面板、查看器、浮层与层级、选中与焦点、一条意见的来回、插件设计清单） |
| 基础 | `foundations/` 13 页 | 总览（样张卡片墙）、颜色、字、间距、边界与圆角、动效、状态符号、文案、主题，身份四页（标志、工坊 icon、头像、叙事，2026-11-17 从身份页并入）。每项写了用在哪、为什么、要与不要 |
| 组件 | `components/*.md` → React 站（`site/`） | 2026-11-15 起由 React 站出：卡片墙总览、⌘K、每个组件一页统一详情模板（活的预览台、变体与构成、状态、API、代码、什么时候用 / 不用、键盘）。内容仍写在 `components/*.md` |

手工截图检查用 Playwright（容器与 Mac 上都能跑）：每页浅色、深色、390 宽各一张，390 宽下 `document.documentElement.scrollWidth` 必须等于 390，且没有页面报错。

本仓暂时没有截图门禁：拆仓前 Band 仓的截图门禁截过本站的演示块，那套留在 Band 仓（2026-11-16 起也已暂停）。改界面的 PR 照上面手工截三张贴进 PR。

## 接着做

基础和组件两部分已完成（2026-10-26，组件分四批做完）。下一批按顺序做，每项一个 PR，带浅色、深色、390 宽截图。验收标准不变：每一项都写清**用在哪、为什么这样、要和不要**，并有活的演示。

### 已定的做法（改页面前先看）

- **字号**是 12 档 `--fs-*` 令牌；**间距**有六档令牌 `--space-1`…`--space-6`（4/8/12/16/24/32），更密、更疏的值仍取间距页的固定值；事实以代码为准，令牌值由 `tokens.data.ts` 读出。
- **组件页**由 React 站的统一模板画（`site/src/pages/component.tsx`）：预览台 → 变体与构成 → 状态 → API → 代码 → 什么时候用 / 不用 → 键盘与无障碍。md 的 `##` 各节按节名归到这些槽位；`<Specimen set="…">`（数据在 `theme/specimens.ts`，每行一个变体）与 `<ReactStage demo="…">` 变成活示例。Band Design 没管、插件得自己补的样式（按钮重置等）写在 specimen 的 `css` 里，示例的「代码」一栏给出同样的写法。
- 写组件页前，先对照真实插件的代码核对每一条说法：插件怎么用、什么时候出现、键盘行为。review 抓到的错多半出在这里。
- 以后 `components.css` 加了新组件，在同一个 PR 里加它的一页 md、一组 specimen，并在 `site/src/registry.ts` 登记一行。

### 下一批

1. **补焦点环**：Band Design 给 `.srow`、`.ib` 加键盘焦点环（现在要插件自己加），同时改列表行页的状态表。顺手修队列插件：`div.qlist` 上的 `aria-label` 没有 `role="list"`，读屏不念。
2. **圆角令牌**：4.5/5/7/9/10/14/20px 这类字面值收成有名字的档位，做改前后像素对比，再改「边界与圆角」页。同一批里把示例工坊插件的字面字号换成 `--fs-*`，并处理 `GlyphKind` 里多余的 `new`。
3. **DESIGN.md 搬家**：设计规则搬进站点页面，DESIGN.md 只留开发者约定和索引。
4. **插件一致性**：`band new plugin` 模板与 `band-plugin` skill 默认用 Band Design 组件类并链到组件页；`band check` 加样式警告（写死颜色、工坊 views 装进来的插件用 `--warn*`、类名不带包名前缀）。
5. **作品页**：界面截图、夹具版演示、概念视频。视频成片待交付。对外宣传前还要做一次公开内容审查、字标转轮廓、曲风与乐器设计评审。
6. **Agent 流水**（`.stream` `.ev`）：等有官方插件用到时再写这一页。
7. **根依赖对齐**：`package.json` 里的 `@kanyun-ai-infra/band-plugin-sdk` 还是 `^2.26.0`，而 `band-design` 0.0.7 起依赖 3.x，依赖树里有两份 plugin-sdk、两份 `band-contracts`。把根依赖升到与 `band-design` 同一大版本时要一起看：⌘K 面板 `site/src/palette.tsx` 是站点唯一在运行时用 plugin-sdk 的地方（`/keys` 的 `withImeGuard`，3.41.0 仍导出），升完核一次输入法下的键盘行为；`site/src/templates/skeleton.ts` 给读者看的插件模板里 `peerDependencies` 写的是 `^2.0.0`，跟着改成 3.x——这份模板拆仓后没有测试守着，改完要人工对一遍 Band 侧 `band-plugin` skill 的模板。顺手删掉 `site/src/demos/demos.tsx` 里只剩注释提到的 `TurnState` 类型导入（不影响版本）。类型检查、构建、`check:dist` 都过后合。

## 踩过的坑

- 站点外框自己的类名一律 `ds-` 前缀，不用 `.shell` `.side` `.main` `.pop` 这些已被 Band Design 占用的名字。
- 用 Playwright 截全页时，靠进入视口才显示的块（首页原则卡片等）不会出现，要滚到那里再单独截。
- markdown 里的相对链接写 `.md` 后缀：渲染器把它换成站内路由，llms 的每页 `.md` 原文里链接照原样。
