# 文件图标

按文件名扩展名或显式类型返回统一的 Band 线性文件图标，确保列表、附件、文件引用与卡片中的文件语义一致。

## 何时用 / 何时不用

- 用：在文件列表行、附件项、树节点或标题旁标识文件类别（代码、配置、文档、表格、图片、音视频、压缩包或文件夹）。
- 不用：要展示完整的文件卡片与元信息（用 [纸卡与项目卡](./file-card.md)）；要在正文句中行内引用某文件与行号（用 [文件引用](./file-reference.md)）。

## 看一看

<ReactStage demo="file-icons" label="文件图标：按扩展名自动识别与浅底托盘变体" />
<ReactStage demo="file-icons" label="文件图标（390）" narrow />

- 仅使用 Band 标准图标尺寸档位（`16` / `20` / `24`）；`tile` 模式垫一层中性 `--fill` 底与 `--r-sm` 圆角，无边框。
- 纯函数 `resolveFileIconKind(name)` 同入口导出，采用线性扩展名查找，可在外部复用。

## 零件

| 零件 | 说明 |
|---|---|
| 图标本体 | 映射到 `lucide-react` 线性文件图标，默认 `aria-hidden="true"`（文件名由相邻文本提供） |
| 浅底托盘 | 开启 `tile` 时在图标外垫 `28px`（24px 图标时为 `36px`）的 `--fill` 圆角底 |

## 行为

| 状态 | 行为 |
|---|---|
| 自动推断 | 根据文件名扩展名或末尾 `/` 自动推断 10 类图标，无法识别时回退通用文件图标 |
| 显式覆盖 | 传 `kind` 时优先使用指定类别，忽略扩展名 |

## 响应式

固定尺寸行内元素，不随宽度变形。

## 代码

```tsx
import { FileIcon } from "band-design";

<FileIcon name="Citation.tsx" />
<FileIcon name="季度统计.csv" tile size={20} />
<FileIcon kind="folder" tile />
```
