# 结构树

层级节点树，用于文件目录、模块结构或分节资源树；无外框、无行间分隔线，子层级以左侧淡细线标明缩进。

## 何时用 / 何时不用

- 用：侧栏或面板里需要展示两层以上的目录、资源树并允许逐层展开与选中。
- 不用：只需要展示结构化 JSON 键值对（用 [JSON 树](./json-tree.md)）；只有单层平级列表（用 [列表行](./rows.md)）；需要章节正文折叠（用 [手风琴](./accordion.md)）。

## 看一看

<ReactStage demo="trees" label="结构树：文件目录展开与选中" />
<ReactStage demo="trees" label="结构树（390）" narrow />

- 遵循 [边界与圆角](../foundations/shape.md)：不画外框与行间分隔线，悬停用中性 `--fill`，选中态用 `--accent-soft` + `--accent-text`。
- 传 `showFileIcon` 时按节点名称自动配对 `FileIcon`，目录节点自动显示文件夹图标。

## 零件

| 零件 | 说明 |
|---|---|
| 节点行 | 折叠箭头、可选图标、截断标签与右侧等宽 `meta` 附注 |
| 子级缩进组 | 左侧 `--hairline solid --rule` 导轨线标明层级嵌套 |

## 行为

| 状态 | 行为 |
|---|---|
| 展开与选中 | 点击目录节点同时切换展开态并触发 `onSelect`；支持受控 `expandedIds` 与非受控 `defaultExpandedIds` |
| 键盘导航 | `ArrowRight` 展开当前折叠节点，`ArrowLeft` 收起当前展开节点 |

## 响应式

窄屏下节点标签自动省略号截断，触屏下每行最小高度升至 36px。

## 代码

```tsx
import { Tree } from "band-design";

<Tree
  showFileIcon
  defaultExpandedIds={["src"]}
  selectedId="app"
  nodes={[
    {
      id: "src",
      label: "src",
      children: [
        { id: "app", label: "App.tsx", meta: "2.4 KB" },
        { id: "styles", label: "styles.css" },
      ],
    },
    { id: "readme", label: "README.md" },
  ]}
/>
```
