# Band Design 常驻规则

> 整段贴进你仓库的 `AGENTS.md`（或 `CLAUDE.md`）。写 Band 界面、写工坊插件的 agent 每次开工前都会读到。链接相对本文件的地址（`rules.md`）。

## 写界面之前

- 先找现成的。组件清单是 `components.json`（名字、用途、页面、引法、props），每个组件的规则在它的页面（`components/<名>.md`）。没有合适的才自己写。
- 选组件看每页的「何时用 / 何时不用」：「不用」那一条会指到该用的邻近组件，照着换，不要硬用。
- 新页面先说清是哪一种骨架：集合页（页头 → 工具栏 → 网格或列表，用 `CollectionPage`）、阅读页（分区导航 + 阅读列）、工作台（项目页头 → 栏）。三种都是主区一张白纸，见 `pages/skeletons` 与 `pages/principles`。
- 整个工坊的布局先看模板：`templates/review/`（审阅）、`templates/chat/`（对话）、`templates/staged/`（分阶段）、`templates/storyboard/`（分镜）、`templates/app-walk/`（应用走查）、`templates/settings/`（设置）。
- 同一种交互出现第二处就抽成组件，不复制粘贴。

## 写的时候

- 颜色、字、间距、圆角、动效一律用 Band Design token（`var(--…)`），不写死色值和数值；琥珀色只表示「需要你」。
- 组件、函数、类型一律 `import { … } from "band-design"`，不写子路径，不自己拼发送框、下拉搜索、标签输入、提示条。
- 设置分区和设置里的表单只用 `Settings*` 组件，不另画骨架。
- 一页只有一个墨色主按钮（`.btn.primary`）；其余动作用普通、幽灵按钮。「提意见」是透明按钮，不是主按钮。
- 控件三档：sm 28 · md 32 · lg 40（触屏 30 · 36 · 44，命中区补到 44）。同一行只用一档，页面工具栏缺省 md。
- 输入框只用描边一种（`.field`），不画填充底的输入框。
- 页面左右留白只读 `--page-gutter`，不手写左右内边距；它跟着主区宽度换档（40 / 32 / 24 / 20）。
- 版式按**主区宽度**分档（容器查询），不按屏幕宽度。`NARROW_QUERY` / `isNarrow` 只用来判粗指针与手机手感（控件放大、悬停动作常显），不用来改版式；输入法按键判定只用 `imeOwns`。不手抄字面量。
- 组合输入（发送框、评论框）的容器挂 `.field-host`，里面的输入框不再画自己的圈。
- 界面文字直白：按钮写动作本身（「交给 Rondo」），不写「确定」「提交」；乐队意象只进视觉，不进功能名和界面文字。

## 收尾自检

改了界面，提交前在仓库根目录跑：

```bash
pnpm check:tokens        # var(--x) 都有定义
pnpm check:settings-kit  # 设置与表单只用 Settings* 组件
pnpm check:contrast      # token 前景 / 背景对比度（浅色、深色）
pnpm check:rings         # 焦点圈：组合输入挂 .field-host
pnpm check:ime           # 输入法按键判定
pnpm check:narrow        # 窄屏判据
```

另在 390 宽和浅色、深色两种主题下各看一遍界面。
