# 工坊曲风 icon

工坊不上传 icon 时用的八种内置曲风，`workshop.yaml` 里写 `icon: genre:<id>`。规则见设计站「工坊 icon」一节，id 清单在 `band-design` 的 `WORKSHOP_GENRES`。

每个曲风 icon 是**招牌乐器 + 英文流派名**。乐器本身也会出现在 Agent 头像上（[`../instruments/`](../instruments/README.md)），带字的方块才是曲风：工坊 icon 有英文名、线稿、放在方底板上；Agent 头像没有字、实心剪影、放在圆里。

| id | 画面上的名字 | 中文名 | 画的是 | 适合的工坊 |
|---|---|---|---|---|
| `classical` | CLASSICAL | 古典 | 小提琴，琴弓是蓝的 | 有规范、要严谨：课程与教研内容、教具、考试题 |
| `jazz` | JAZZ | 爵士 | 萨克斯，按键是蓝的 | 即兴、多轮来回：创意策划、文案、方案打磨 |
| `pop` | POP | 流行 | 手持麦克风，网罩是蓝的 | 面向大众、要传播：活动页与站点、海报、运营与社媒内容 |
| `rock` | ROCK | 摇滚 | 电吉他，拾音器是蓝的 | 硬核、要能跑起来：工具、软件与工程开发 |
| `electronic` | ELECTRONIC | 电子 | 合成器，波形是蓝的 | 合成、批量、自动化：视频、音频与 AI 批量生成 |
| `folk` | FOLK | 民谣 | 木吉他，音孔是蓝的 | 讲一个故事：文档、长文、手册与讲稿 |
| `hiphop` | HIP-HOP | 嘻哈 | 唱机，唱片标签是蓝的 | 节奏、采样、混剪：短视频、剪辑与素材拼接 |
| `guoyue` | GUOYUE | 国乐 | 琵琶，覆手是蓝的 | 传统与中文：国学、语文、传统文化内容 |

- 每个曲风两个文件：`<id>.svg` 带英文名，icon 画到 48px 及以上时用（PWA 图标、以后的工坊目录大卡与新建工坊选曲风）；`<id>-compact.svg` 只有乐器，其余尺寸都用。宿主里的工坊 icon 现在都在 32px 以内，`WorkshopIcon` 只打包简版。
- 名字只写英文，不写汉字。位置跟着乐器走：斜放的乐器把名字放进空出来的角，长名字放底下一整行。
- `viewBox="0 0 48 48"`，墨色线稿 1.75 描边、圆头，只有一处 Agent 蓝；颜色写在 SVG 自带的 `<style>` 里，跟随 `prefers-color-scheme` 切深色。不带底板，宿主画底板（`--r-xl` 圆角 + `--shadow-card`），icon 占底板的 75% 左右。
- 英文名是 Inter SemiBold 转成的轮廓（SIL OFL 1.1，允许嵌进图形），页面不加载字体。
- SVG 由 [`scripts/build-genres.py`](../../scripts/build-genres.py) 生成（乐器线稿、英文名、排版、含义都在里面），改完重跑，产物一起提交。`index.json` 是有序数组（以前是按 id 的对象，读它的代码要按数组读）：id、英文名、中文名、画的是什么、适合的工坊。
- `preview-light.png`、`preview-dark.png` 是 120 / 64px 完整版与 32 / 24px 简版的预览，手工截图（Playwright 打开一张排了四档尺寸的页面）。
- 新增曲风：先在 `WORKSHOP_GENRES` 加 id，再在生成脚本里加一项，重跑，更新预览图。
