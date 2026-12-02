# band-design — 对外的 Band Design 站点

> owner: Band 团队

公开的设计规范站点，给两类读者：想看这套设计做得多细的人，和要按规范写视图插件的人。首页用一段动画拆开 Band 的项目页（各块怎么拼、宽度变了怎么重排），然后是基础、组件、页面三部分：基础含身份四页（标志、工坊 icon、头像、叙事，音乐叙事只留在这里）；页面是项目页的构成、工坊整页与设置页模板、写插件的规范（面板、查看器、浮层、选中、一条意见的来回、插件设计清单）。整站是 `site/` 里的一个 React 站（2026-11-16 起 VitePress 已删）：首页 `/band-design/`、基础 `/band-design/theme/**`、组件 `/band-design/components/**`、页面 `/band-design/pages/**`；基础与页面里规则页的正文写在仓根的 `foundations/`、`views/`，`components/` 是组件页正文，改规则只改 md。旧地址都发同一份页，客户端把地址栏换成新路由：VitePress 的 `/band-design/foundations/color.html`、`/band-design/views/`、`/band-design/components/<slug>.html`，以及 2026-11-17 改名前的 `/band-design/guide/**`、`/band-design/templates/**`、`/band-design/blocks`、`/band-design/identity`（表在 `site/src/content-pages.ts` 的 `legacyRoutes`）。`build` = `vite build`（产物直接在 `dist/`）+ `site/scripts/verify-dist.mjs`（核契约：每个路由与旧地址、llms、`.md` 原文、`components.json`、`rules.md`、`assets/`）；`llms.txt`、`llms-full.txt`、每页 `.md` 原文由构建里的 `site/llms/` 生成，`components.json` 由 `vite.config.ts` 生成，`rules.md`（常驻规则，源在 `site/public/rules.md`，给 agent 整段贴进 `AGENTS.md`）随 `public/` 拷进 `dist`。本仓只依赖 npm 上已发布的 `@kanyun-ai-infra/band-*` 包。用 GitHub Pages 发布，公开站点挂载点是 `/band-design/`。本地预览见 [CONTRIBUTING.md](CONTRIBUTING.md)，发布见下文「发布（维护者）」。README 只写给访客，不放开发与发布流程。

| 路径 | 内容 |
|---|---|
| `site/` | 整站（`/band-design` 的唯一来源；`vite.config.ts` 直接构建进仓根 `dist/` 并发每个路由、旧地址的 HTML、`components.json`、llms；`scripts/verify-dist.mjs` 构建后核契约，测试同目录）：`src/registry.ts` 组件注册表（分组、英文名、类名、React 导出；路由、总览卡片墙、侧栏、⌘K、`components.json` 都读它）、`doc-plugin.ts` 构建期把 `components/*.md` 切成页面数据（各节、示例、高亮代码），渲染器在 `markdown.ts`（markdown-it + shiki 双主题，标题锚点；从 VitePress 移来，输出逐字节同旧）并给预览台出浅深两套 token、`src/blocks/` 锁定区块（意见卡加回执、回合栏加队列、参数表单、版本切换）的数据与截图，画在用到它们的工坊整页里「这一页里的锁定区块」一节（每个状态一张截图；截图拍的是 Band 仓里锁定插件导出的真组件，浅色、深色、390 各一张，放在 `src/blocks/shots/`。锁定插件和内核没发到 npm，本仓不渲染活组件，见「只用已发布的包」）、`src/pages/component.tsx` 详情页模板（预览台 → 变体与构成 → 状态 → API → 代码 → 什么时候用 / 不用 → 键盘与无障碍，md 各节按节名归槽）、`src/stage.tsx` 预览台（示例列表、浅深、自适应 / 390 iframe、代码）、`src/live.tsx` 活示例（类名组件 HTML 原样放进页面，能点能输入）、`src/palette.tsx` ⌘K、`scripts/gen-props.mjs` 从 npm 上 band-design 根入口的 `.d.ts` 生成 props 表（`src/props.generated.json`，升级 band-design 就重跑 `site:props`）。外框类名 `ds-` 前缀；React 示例在 `src/demos/demos.tsx`（`demos.css` 只管示例），类名控件的示例 HTML 在 `src/specimens.ts` |
| `site/src/content-pages.ts`、`site/src/pages/content.tsx`、`site/src/embeds/` | 基础与「页面」里规则页的内容页：`content-pages.ts` 是页面表（md → `/theme/**`、`/pages/**` 路由、侧栏分组，构建时与磁盘上的 md 对账）与改名地址表 `legacyRoutes`；`doc-plugin.ts` 的 `virtual:content-pages` 构建期把 md 切成块（文字、React 示例、组件标签、`<DesignStage>` 演示），旧相对链接换成新路由；md 里的 Vue 组件标签必须登记在 `doc-plugin.ts` 的 `EMBED_TAGS` 并在 `embeds/index.tsx` 有同名 React 组件，否则构建报错，不会悄悄丢掉；`embeds/*.css` 类名一律 `ds-` 前缀 |
| `site/src/pages/home.tsx` | 首页（`/band-design/`）：标题、项目页拆解动画（`embeds/layout-morph.tsx`，场景表 `embeds/layout-scenes.ts`，按真实布局尺寸写）、四条原则、规模数字（颜色、字号、圆角、节拍数从 `tokens.css` 数出）、三个部分入口；`pages/guide.tsx` 是 `/band-design/start`（怎么用） |
| `site/src/pages/templates.tsx`、`template-sketch.tsx`、`rule-thumbs.tsx` | 「页面」一节（`/band-design/pages`）：总览卡片墙（项目页、工坊整页、常用页面、写插件四组）、侧栏 `TemplatesNav`、工坊整页（整页示意 `template-sketch` 同首页画法，锁定区块一节）、设置页（示例在模板页，规则正文取 `views/settings.md`）、规则页卡片的缩略样张 `rule-thumbs` |
| `site/src/page-system.css` | 页面系统：各页型共用的正文列（1080 居中、段落 760）、页头、样张台与说明图两种面、内容卡片、筛选胶囊、表格、代码块；加页面只用这几样 |
| `site/llms/` | `llms.txt`、`llms-full.txt`、每页 `.md` 原文的生成器（`llms-gen.ts`，拆仓时从 Band 用户文档站拷来，之后独立维护）；`sidebar.ts` 是 llms 的分节与页面顺序（基础含身份、组件、页面），加页面要同时改它和 `site/src/content-pages.ts` / `registry.ts`（手写 TSX 的 `/demo`、`/patterns` 没有 `.md` 原文，不进 llms；页面模式的规则正文在站点的「页面」部分）；`llms.ts` 只给标题、挂载点、读者分节与索引开头的说明 |
| `site/src/embeds/motion.ts`、`site/src/shell.tsx` 的 `MotionToggle` | 节拍（♩ = 120，一拍 500ms）、全站暂停（顶栏「暂停动效」）、减少动态、进入视口 |
| `site/src/appearance.mjs` | 浅深色的存取规则；还读一次旧 VitePress 站写下的外观键，让老访客的选择延续 |
| `foundations/` | 基础：颜色、字、间距、边界与圆角、动效、状态符号、文案、主题，身份四页（标志 `logo`、工坊 icon `genres`、头像 `avatars`、叙事 `narrative`），一节一页；总览 `index.md` 是样张卡片墙（`embeds/foundations-wall.tsx`） |
| `components/` | 组件：一个组件一页 md，是组件页内容的唯一来源：React 站构建期读它（`site/doc-plugin.ts`），`llms.txt` 与每页 `.md` 原文也读它。md 里的 `<Specimen set>`（数据在 `site/src/specimens.ts`，每行一个变体）与 `<ReactStage demo>` 变成详情页的活示例 |
| `views/` | 「页面」一节的规则页正文（路由 `/pages/**`，`index.md` → `/pages/project`）：项目页的构成、四种布局、屏幕适配、设置（并进设置页）、面板、查看器、浮层与层级、选中与焦点、一条意见的来回、插件设计清单 |
| `scripts/serve.mjs` | 本地预览构建产物：零依赖，`/band-design/x` 与 `/x` 都能发 |
| `scripts/check-design-dist.mjs` | 产物内部字样扫描（CI 与发布前都跑） |
| `scripts/check-style-literals.mjs` | 样式字面值棘轮：`site/src` 下 css 里写死的颜色、字号、间距、圆角按文件计数，基线在 `scripts/style-literals-baseline.json`，多了判红，少了也判红并提示 `--update`（`pnpm check` 与 CI 都跑） |
| `scripts/check-leaks.mjs` | 仓内泄露门禁：扫 git 跟踪的全部文本文件，拦内部域名、内部 GitLab 组、流程编号、内部文档出处（`pnpm check` 与 CI 都跑） |

## 规则

- **只放能公开的东西。** CI 跑 `scripts/check-design-dist.mjs` 扫产物、`scripts/check-leaks.mjs` 扫仓内全部跟踪文件，扫不到的靠评审。不写内部域名、Band 主仓的仓库路径、真实项目、真实人名、路线图、卡号与评审轮次、内部文档出处；演示数据全部虚构。注释只写「为什么」，不写谁在哪天拍的板。
- **值不手抄。** 颜色、圆角、阴影、动效从 `tokens.css` 解析；组件直接渲染 `components.css`；曲风与乐器从 `assets/*/index.json` 读。改 token 的 PR 里本站自动跟着变，截图一起评审。
- **动效踩同一个节拍。** 时长只用 `--sixteenth` / `--eighth` / `--beat` / `--bar`（顶层设计新增的 `--thirtysecond` 悬停出现、`--sixtyfourth` 依次出现的间隔，发包前只在演示与页面模式页的草案 token 里用）；每个动画都要能被「暂停动效」和系统「减少动态」停住，停住时显示完整的最后一帧，不是空白。
- **Band Design 类名在页面里原生用。** 全局引 `components.css`，组件在页面里原生渲染，站点外框自己的类名一律 `ds-` 前缀，不用 `.shell` `.side` `.main` `.pop` 这些已被 Band Design 占用的名字。
- 样式守本站的设计规范页：只用 token，琥珀只表示「需要你」。改界面的 PR 贴浅色、深色、390px 截图。
- **视图页的尺寸跟着 Band 走。** `site/src/embeds/layout-scenes.ts` 和 `views/*.md` 里的宽度、断点、布局预设取自 Band 外壳和项目页插件的样式与布局预设；拆仓后没有自动核对，Band 那边改了要在这里跟一颗 PR（见下「与 Band 对不上的风险」）。
- **React 示例只演示展示件。** import 一律写 `from "band-design"`（根入口），不写 `band-design/components`、`band-design/markdown` 这类子路径，也不写旧包 `@kanyun-ai-infra/band-plugin-react`（免得用户引错包）；`scripts/check-imports.mjs` 在 `pnpm check`（源码）和 CI 的产物扫描（`dist`）里守着。props 表与「复制给 agent」的 import 行都按 registry 的 `exports` 从根入口取；读 ctx 的组件（输入框、状态消息、审核中心、用量页）不在这里演示，它们演的是与宿主的状态机。加一个组件：写 `components/<slug>.md`（要有「## 何时用 / 何时不用」一节，其中「不用：」那条用相对链接指向具体的邻近组件，缺了构建报错；至少一个 `<Specimen>` 或 `<ReactStage>`，没有活示例构建报错），在 `site/src/registry.ts` 加一行（两边对不上构建报错），React 组件先等它发到 npm、升级依赖，再跑 `pnpm site:props`。
- 390 的预览走 iframe（`/band-design/preview/**`），媒体查询按 iframe 宽度生效，不用改写样式。
- **类名控件的「行为」节要有测试。** 页面「行为」表每行对应 `site/src/behavior/<页>.test.tsx` 里一条用例（表里写用例名，可写标题的一段；`site/src/behavior/docs-sync.test.mjs` 守着一一对应），用例渲染 `site/src/specimens.ts` 里的示例 HTML。改示例结构时同步改用例；变异自测：`BEHAVIOR_MUTANT=div pnpm test:behavior` 把原生控件换成 `<div>`，用例必须变红。 读 ctx 之外、只认 props 的 React 组件页（发送框、错误提示、工坊 icon 完整版）同样有「行为」节：用例渲染 `band-design` 里的真组件（`site/src/behavior/react.ts` 的 `render`），表里的用例名同样由 `docs-sync.test.mjs` 守着；这些用例不受 `BEHAVIOR_MUTANT` 影响（它只改示例 HTML）。纯文字、没有原生控件的页（状态标签、意见卡）变异也不会红，靠用例断言本身。

## 合并门

- CI 绿（构建、类型检查、仓内泄露门禁、样式字面值不增、单测、props 表不过期、产物内部字样扫描）+ 一条轻审，即可合入。本仓的审查力度比 Band 主仓轻，不走主仓的深审流程。
- Band 仓里本站在用的包（band-design、band-tokens 等）的改动仍走 Band 仓自己的分档；本站只消费它们发布出来的版本。
- 合入 main 后，Pages 工作流构建并扫描源树与产物；仓库公开后同一次运行接着部署到公开站点。私有预览按下文「发布（维护者）」手动触发。

## 只用已发布的包

- 依赖只写 npm 上有的版本。缺包、缺导出、类型不够用，回 Band 仓按外部开发者的路径补（发包、加导出、补 JSDoc），不在本仓里拷源码或放 tarball 绕过。开发期可以用本地 `pnpm pack` 出的 tarball 验证（`pnpm.overrides` 指过去），但别提交。

## 与 Band 对不上的风险

拆仓前有三项由测试逐字对着 Band 仓核，拆仓后没有守卫：工坊布局模板（`site/src/templates/`）对示例工坊的 `views`、插件骨架（`templates/skeleton.ts`）对 `band-plugin` skill 的模板、`FLOW_DEFAULT` 对布局插件的 `PRESETS.flow`。另有视图页尺寸（上条规则）、组件页「行为」表引的测试用例名。Band 改了这些，需要在本仓跟一颗 PR。将来可以改成从 npm 上的 band-cli 包（它带示例工坊与 skill）取来核。

## 命令

```bash
pnpm dev          # http://localhost:5183/band-design/（同 pnpm site:dev）
pnpm build        # vite build 直接输出 dist/（每个路由与旧地址一份 HTML、llms、.md 原文），再跑 verify-dist 核契约
pnpm site:props   # 升级 band-design 后重新生成 props 表
pnpm check        # tsc + props 表不过期 + import 只从 band-design 根入口引 + 泄露门禁（check:leaks）
pnpm check:leaks  # 仓内泄露门禁单跑
pnpm check:style  # 样式字面值（颜色、字号、间距、圆角）按文件只许减；减了跑 node scripts/check-style-literals.mjs --update 一起提交
pnpm test
pnpm test:behavior  # 类名控件的 DOM 行为测试（vitest + jsdom，site/src/behavior/）
pnpm check:dist   # 产物内部字样扫描（先 build）
pnpm start        # 本地预览 dist（PORT 缺省 8080）
```

## 发布（维护者）

推送到 main 后，Pages 工作流构建并扫描源树与 `dist/`。需要私有预览时，先将 Pages 的来源设成 GitHub Actions、可见性设成 Private，再从 main 手动运行 Pages，打开 `private_preview`。工作流发布前复核站点可见性，并按私有预览地址的路径构建。

公开前删除仓库变量 `PRIVATE_CI_RUNS_ON`，复核仓库没有组织 runner 组访问，并确认工作流已使用 GitHub 托管 runner。仓库与 Pages 都设成 Public 后，推送到 main 会构建、扫描并部署到公开站点，部署前复核站点可见性为 Public；切换后从 main 手动运行一次 Pages（不勾 `private_preview`），按公开地址重新构建产物。

发布扫描使用导出门禁提供的词表与扫描器快照，由维护者在仓库的 Actions secret `PAGES_SCAN_BUNDLE` 中配置。它仅包含扫描工具和词表。更换快照后复跑 Pages 检查。源树扫描带白名单 `.github/pages-scan-allowlist.json`，只对 README.md、CONTRIBUTING.md 放行 `x-internal-repo-link` 与 `x-internal-repo-path`（指向已公开的 Band Community 的反馈入口）；导出词表不再把 band-community 当内部仓后删掉这份白名单。

快照的打法（在 band 仓根目录、最新 main 上执行；band 改了导出门禁或词表后照此重打）：secret 上限 48KB，只打 `scan` 用得到的文件，排除测试、README 模板、图片、公开仓 CI 文件、文本、类型声明、出口基线和 `official-check.mjs`，压缩用 brotli quality 11（低了会超上限），打出来约 46KB。值经管道直接写进 secret，不落盘、不进日志。

```bash
pnpm --filter @kanyun-ai-infra/band-leak-scan build
tar -c \
  --exclude='*.test.mjs' --exclude='scripts/open-source-export/readme' --exclude='*.png' \
  --exclude='scripts/open-source-export/public-ci' --exclude='*.txt' --exclude='*.d.ts' \
  --exclude='exported-baseline.json' --exclude='official-check.mjs' \
  scripts/open-source-export.mjs scripts/git-paths.mjs scripts/open-source-export \
  packages/leak-scan/dist packages/leak-scan/package.json |
  node -e 'const z=require("node:zlib");process.stdin.pipe(z.createBrotliCompress({params:{[z.constants.BROTLI_PARAM_QUALITY]:11}})).pipe(process.stdout)' |
  base64 | tr -d '\n' |
  gh secret set PAGES_SCAN_BUNDLE -R kanyun-ai-explore/band-design
```

写回后从 main 手动运行一次 Pages（不勾 `private_preview`），读回 run 为绿。

## 现状与路线（维护者笔记，2026-10-26 起）

| 部分 | 页面 | 状态 |
|---|---|---|
| 首页 | `site/src/pages/home.tsx` | 项目页拆解动画（8 个场景）、四条原则、规模数字、三个部分入口。完成 |
| 页面 | `views/` 10 页 + `site/src/pages/templates.tsx` | 2026-11-17 视图、模板、区块并成「页面」（`/pages`）：项目页（构成、四种布局、屏幕适配）、工坊整页 5 种（整页示意 + 锁定区块）、设置页（并进视图 · 设置）、写插件（面板、查看器、浮层与层级、选中与焦点、一条意见的来回、插件设计清单） |
| 基础 | `foundations/` 13 页 | 总览（样张卡片墙）、颜色、字、间距、边界与圆角、动效、状态符号、文案、主题，身份四页（标志、工坊 icon、头像、叙事，2026-11-17 从身份页并入）。每项写了用在哪、为什么、要与不要 |
| 组件 | `components/*.md` → React 站（`site/`） | 2026-11-15 起由 React 站出：卡片墙总览、⌘K、每个组件一页统一详情模板（活的预览台、变体与构成、状态、API、代码、什么时候用 / 不用、键盘）。内容仍写在 `components/*.md` |

手工截图检查用 Playwright（容器与 Mac 上都能跑）：每页浅色、深色、390 宽各一张，390 宽下 `document.documentElement.scrollWidth` 必须等于 390，且没有页面报错。

本仓暂时没有截图门禁：拆仓前 Band 仓的截图门禁截过本站的演示块，那套留在 Band 仓（2026-11-16 起也已暂停）。改界面的 PR 照上面手工截三张贴进 PR。

### 接着做

基础和组件两部分已完成（2026-10-26，组件分四批做完）。下一批按顺序做，每项一个 PR，带浅色、深色、390 宽截图。验收标准不变：每一项都写清**用在哪、为什么这样、要和不要**，并有活的演示。

#### 已定的做法（改页面前先看）

- **字号**是 12 档 `--fs-*` 令牌；**间距**有六档令牌 `--space-1`…`--space-6`（4/8/12/16/24/32），更密、更疏的值仍取间距页的固定值；事实以代码为准，令牌值由 `tokens.data.ts` 读出。
- **组件页**由 React 站的统一模板画（`site/src/pages/component.tsx`）：预览台 → 变体与构成 → 状态 → API → 代码 → 什么时候用 / 不用 → 键盘与无障碍。md 的 `##` 各节按节名归到这些槽位；`<Specimen set="…">`（数据在 `theme/specimens.ts`，每行一个变体）与 `<ReactStage demo="…">` 变成活示例。Band Design 没管、插件得自己补的样式（按钮重置等）写在 specimen 的 `css` 里，示例的「代码」一栏给出同样的写法。
- 写组件页前，先对照真实插件的代码核对每一条说法：插件怎么用、什么时候出现、键盘行为。review 抓到的错多半出在这里。
- 以后 `components.css` 加了新组件，在同一个 PR 里加它的一页 md、一组 specimen，并在 `site/src/registry.ts` 登记一行。

#### 下一批

1. **补焦点环**：Band Design 给 `.srow`、`.ib` 加键盘焦点环（现在要插件自己加），同时改列表行页的状态表。顺手修队列插件：`div.qlist` 上的 `aria-label` 没有 `role="list"`，读屏不念。
2. **圆角令牌**：4.5/5/7/9/10/14/20px 这类字面值收成有名字的档位，做改前后像素对比，再改「边界与圆角」页。同一批里把示例工坊插件的字面字号换成 `--fs-*`，并处理 `GlyphKind` 里多余的 `new`。
3. **DESIGN.md 搬家**：设计规则搬进站点页面，DESIGN.md 只留开发者约定和索引。
4. **插件一致性**：`band new plugin` 模板与 `band-plugin` skill 默认用 Band Design 组件类并链到组件页；`band check` 加样式警告（写死颜色、工坊 views 装进来的插件用 `--warn*`、类名不带包名前缀）。
5. **作品页**：界面截图、夹具版演示、概念视频。视频成片待交付。对外宣传前还要做一次公开内容审查、字标转轮廓、曲风与乐器设计评审。
6. **Agent 流水**（`.stream` `.ev`）：等有官方插件用到时再写这一页。
7. **根依赖对齐**：`package.json` 里的 `@kanyun-ai-infra/band-plugin-sdk` 还是 `^2.26.0`，而 `band-design` 0.0.7 起依赖 3.x，依赖树里有两份 plugin-sdk、两份 `band-contracts`。把根依赖升到与 `band-design` 同一大版本时要一起看：⌘K 面板 `site/src/palette.tsx` 是站点唯一在运行时用 plugin-sdk 的地方（`/keys` 的 `withImeGuard`，3.41.0 仍导出），升完核一次输入法下的键盘行为；`site/src/templates/skeleton.ts` 给读者看的插件模板里 `peerDependencies` 写的是 `^2.0.0`，跟着改成 3.x——这份模板拆仓后没有测试守着，改完要人工对一遍 Band 侧 `band-plugin` skill 的模板。顺手删掉 `site/src/demos/demos.tsx` 里只剩注释提到的 `TurnState` 类型导入（不影响版本）。类型检查、构建、`check:dist` 都过后合。

### 踩过的坑

- 站点外框自己的类名一律 `ds-` 前缀，不用 `.shell` `.side` `.main` `.pop` 这些已被 Band Design 占用的名字。
- 用 Playwright 截全页时，靠进入视口才显示的块（首页原则卡片等）不会出现，要滚到那里再单独截。
- markdown 里的相对链接写 `.md` 后缀：渲染器把它换成站内路由，llms 的每页 `.md` 原文里链接照原样。
