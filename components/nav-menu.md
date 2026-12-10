# 分级导航菜单

带下拉导航面板的顶栏站点导航，适用于将主入口与分组子页面收敛在页头一行。

## 何时用 / 何时不用

- 用：文档站、产品首页或工作区顶栏需要按主题归类若干导航链接并附带简短描述。
- 不用：围绕按钮弹出的操作命令列表（用 [菜单](./menu.md)）；同页内的平级视图切换（用 [标签页](./tabs.md)）；页内章节定位（用 [目录大纲](./outline.md)）。

## 看一看

<ReactStage demo="nav-menus" label="分级导航菜单：下拉面板与直达链接" />
<ReactStage demo="nav-menus" label="分级导航菜单（390）" narrow />

- 悬停延迟切换、键盘方向键漫游与 Esc 关闭由 `@ui-sdk/react/navigation-menu` 提供。
- 顶栏触发项保持透明底 + `--fill` 悬停，下拉面板仅外围一圈 `--rule` 细边与 `--shadow-pop`，零内嵌套框。

## 零件

| 零件 | 说明 |
|---|---|
| 顶栏项 | 无 `links` 时渲染为直达链接，含 `links` 时渲染为带旋转箭头的面板触发器 |
| 下拉面板 | 单列链接列表，每项包含标题与弱化说明 `description` |

## 行为

| 状态 | 行为 |
|---|---|
| 展开与切换 | 点击或悬停触发项展开对应面板，按 Esc 或点击外部自动收起 |
| 回调拦截 | 链接提供 `onSelect` 时拦截默认跳转，便于接入前端路由 |

## 响应式

面板宽度自适应 `min(440px, 100vw - 24px)`，触屏下顶栏触发项最小高度升至 36px。

## 代码

```tsx
import { NavMenu } from "band-design";

<NavMenu
  items={[
    {
      id: "docs",
      label: "规范",
      links: [
        { label: "基础令牌", href: "#tokens", description: "颜色、字号与节拍" },
        { label: "组件库", href: "#components", description: "共享展示与表单件" },
      ],
    },
    { id: "changelog", label: "更新记录", href: "#changelog" },
  ]}
/>
```
