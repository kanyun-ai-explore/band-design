# 底部抽屉

面向移动与窄屏场景的底部抽屉 `Sheet`，基于原生模态 `<dialog>` 与手势吸附逻辑构建：打开时默认展开至视口 80% 高度，支持按住顶部把手向上拉至全屏或向下拖动关闭，同时保证遮罩拦截、Esc 逐层关闭与焦点归还。

<ReactStage demo="sheets" label="Sheet：带搜索与底栏的选择抽屉及锁定态（canDismiss 拦截）" />

## 构成

- 顶部把手与标题栏：拖动把手支持手势切换「默认高度 / 全屏 / 关闭」；标题栏支持 `leading` 前置按钮（如返回）、`title`、`subtitle`、右侧 `actions` 与关闭按钮（可用 `hideClose` 隐藏）。
- 固定顶栏区（`top`）：紧贴标题栏下方、不随正文滚动，适合放置 [搜索框](./search-field.md) 或 [分段](./seg.md)。
- 可滚动正文（`children`）：承载列表、选择器或表单内容，通过 `bodyClassName` 可微调内部间距。
- 固定底栏（`footer`）：贴底固定，放置主确认或提交按钮。
- 响应式助手：`useSheetQuery()` 监听媒体查询常量 `SHEET_QUERY`，帮助业务组件在宽屏切弹窗/弹层、窄屏切 `Sheet`。

## 状态

| 状态 | 表现 |
|---|---|
| 默认打开 | 从视口底部升起至 80% 高度，背景加遮罩并设为不可交互 |
| 手势上拉 / 下拉 | 向上吸附全屏，向下超过阈值触发 `onClose` |
| 禁止误关（`canDismiss={() => false}`） | 正在提交或关键流程期间禁用下拉关闭、遮罩点击与 Esc 关闭 |
| 嵌套抽屉 | 按 Esc 仅关闭最顶层抽屉并阻止事件冒泡，不影响下层状态 |

## 键盘

| 键 | 作用 |
|---|---|
| 打开时 | 焦点移入抽屉内部，背景页面被模态隔离 |
| Tab / Shift + Tab | 焦点循环限制在当前抽屉内 |
| Esc | 当 `canDismiss` 为真时关闭当前抽屉并归还焦点到触发元素（`restoreFocus`） |

## 何时用 / 何时不用

- 用：窄屏或移动端的单步选择、多条件筛选、次级表单或详情预览，需要比弹层更大的纵向空间且单手拇指易达。
- 不用：桌面端居中模态任务或危险操作确认（用 [弹窗](./dialog.md)）；桌面端贴着触发元素的小块选择或配置面板（用 [弹层](./popover.md)）；仅有 3–8 个动作命令的快捷列表（用 [菜单](./menu.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 搜索框、筛选分段放进 `top` 槽，主确认按钮放进 `footer` 槽 | 把搜索框和确认按钮混在可滚正文里随列表滚走 |
| 提交过程中设置 `canDismiss={() => false}` 防止误触遮罩中断 | 异步提交期间允许用户下拉关闭并静默丢弃结果 |
| 点击遮罩关闭时依赖组件内置判断（仅按下与抬起均在遮罩上才关） | 自行在内容里阻止所有指针事件导致拖动手势失效 |

## 代码

```tsx
import { SearchField, Sheet, useSheetQuery } from "band-design";

function DeliverablePicker({ open, onClose }) {
  const isSheet = useSheetQuery();
  const [query, setQuery] = useState("");
  if (!open) return null;
  return (
    <Sheet
      title="选择交付物"
      subtitle={isSheet ? "向上拖动可全屏浏览" : "点击任意条目即可应用"}
      onClose={onClose}
      top={
        <SearchField
          value={query}
          onChange={setQuery}
          label="搜索交付物"
          placeholder="按名称筛选"
          size="sm"
        />
      }
      footer={
        <button type="button" className="btn primary" onClick={onClose}>
          完成
        </button>
      }
    >
      {/* 可滚动列表内容 */}
    </Sheet>
  );
}
```
