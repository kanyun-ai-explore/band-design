# 纸卡与项目卡

用于资料库、产物总览、批次页与工作台「最近」的 5:6 纸面卡片族：`FileCard`（文件/产物纸卡）、`FolderCard`（文件夹卡）与 `ProjectCard`（项目卡），以内容缩影或题卡帮助用户快速辨识条目并进入查看。

<ReactStage demo="file-cards" label="FileCard、FolderCard 与 ProjectCard（含选中、运行中与失败态）" />

## 构成

- `FileCard`：固定 5:6 纸面。文档态在纸顶写标题并展示 `body` 行内正文缩影（未传 `body` 时渲染 30 格表格骨架）；图片态传入 `image` 满铺画面并在底部压暗带写标题。左上角可选类型签 `badge`、右上角可选状态签 `state`（`warn` 待评审 / `ok` 已批准），选中态 `picked` 绘制蓝圈并在 `aria-label` 追加「已选」。
- `FolderCard`：由文件夹背板、前片与最前一张纸（`frontTitle`、`frontBody`、`frontArt`）组成，下方显示文件夹名与元信息 `meta`。
- `ProjectCard`：沿用 5:6 纸面。画面按优先级呈现：`art`（最新缩略图）> `brief`（工坊题卡：首字段作标题与首字色块、`rows`、`link` 仅露域名）或 `prompt`（自由创作开场要求）> `note`（排队等短句）。纸底状态条显示 `live`（运行中带脉动点）或 `fail`（`phase="failed"` 失败红条）；纸下依次排布状态符号、项目名、[阶段进度条](./stage-track.md)（优先传 `flow`）、相对时间与卡外独立动作 `action`。项目色由 `projectTone(id)` 在 `--av1`–`--av5` 间稳定映射。

## 状态

| 状态 | 表现 |
|---|---|
| 链接 / 按钮 / 静态 | 传 `href` 渲染 `<a>`（仅无修饰键左键回调 `onOpen`）；仅传 `onOpen` 渲染 `<button>`（支持 `expanded` → `aria-expanded`）；两者皆无则渲染静态 `role="img"` |
| 选中（`picked`） | 纸外环绕强调色边圈，无障碍名称自动追加「已选」 |
| 运行中 / 失败 | `ProjectCard` 底部压出状态条；失败时可通过卡外 `action` 放「重试」按钮，不嵌套在链接内 |

## 键盘

| 键 | 作用 |
|---|---|
| Tab / Shift + Tab | 聚焦可点击卡片（链接或按钮）以及 `ProjectCard` 卡外的独立操作按钮 |
| Enter / 空格 | 触发卡片打开或选中；带 `href` 的卡片按住修饰键（⌘/Ctrl/Shift/Alt）点击时保留浏览器新标签页行为 |

## 何时用 / 何时不用

- 用：资料库、产物总览、工坊批次页与首页「最近」，以纸面缩影快速浏览文件、文件夹与项目。
- 不用：强调字段逐列对照的密集数据列表（用 [列表行](./rows.md) 或 [表格](./tbl.md)）；需要本人就地展开批准、回答或确认的待办事项（用 [事项卡](./item-card.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| `FileCard` 的 `body` 仅放行内元素（`<span>`、`<b>`、`<br>`）以保持链接语义合法 | 在卡片链接内部嵌套 `<button>` 或块级交互表单 |
| 为 `ProjectCard` 传入服务端投影 `flow` 以获得准确的阶段进度与读屏播报 | 将失败重试按钮放进卡片点击区域内部造成嵌套交互 |
| 跨工坊混排时传 `workshop` 角标，单工坊列表内省略 | 在同一工坊的所有卡片上重复展示相同工坊名 |

## 代码

```tsx
import { FileCard, FolderCard, ProjectCard } from "band-design";

<FileCard
  name="春季发布说明.md"
  meta="王敏 · 10 分钟前"
  badge="文档"
  state={{ label: "待评审", tone: "warn" }}
  href="/artifacts/doc-1"
  body={<span>主视觉海报定稿与活动落地页联调说明。</span>}
/>

<FolderCard
  name="分镜草稿"
  meta="4 份 · 分镜 · 待评审"
  frontTitle="第 04 镜 · 开场空镜"
  onOpen={() => openFolder("storyboard")}
/>

<ProjectCard
  id="proj-spring-01"
  name="春季招生页面"
  phase="running"
  where="运行中"
  when="3 分钟前"
  flow={projectFlow}
  live="正在生成首屏视觉"
  href="/projects/proj-spring-01"
/>
```
