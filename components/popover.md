# 弹层

贴着触发它的东西出现的一小块：评论框、@ 候选、菜单。背后的页面照常能看、能点。层级、Esc 和焦点的整体规则见[浮层与层级](../views/layers.md)；这一页讲弹层本身。

<Specimen set="pop" label="弹层：新意见" />

React 场景直接使用 `band-design` 的 `Popover`：锚定到触发元素，自动处理视口翻边、Esc 收起与焦点归还；设置 `sheet` 后可在窄屏自动退回底部抽屉形态。

<ReactStage demo="popovers" label="Popover：锚定浮层、对齐切换与底栏操作" />

## 构成

- `.pop`：`--panel` 底，圆角 12（`--r-lg`），`--shadow-pop` 投影，内边距 12，里面各块间隔 9。
- 宽 340，屏幕放不下时取屏宽减 16。
- 头 `.pop-h`：左边写这是什么、挂在哪（`--fs-dense`，`--muted`，标题加粗），右边一个关闭按钮 `.x`。
- 正文：评论框里是一个不画边框的输入区，字号 `--fs-body`，随内容长高到 200 为止。弹层本身已经是一个框，里面的输入框不再画圈。
- 底部一排：左边是附带的选项，右边是这个弹层唯一的主按钮。

## 出现与收起

- 从触发它的东西旁边出现，用 `--eighth`（250ms）。贴着元素放，下面放不下就翻到上面，永远不出屏。
- 页面滚动时跟着元素走；元素滚出视口就收起，滚回来再出现。
- 按 Esc、点 ×、点完主按钮都会收起，收起时焦点回到打开它的那个按钮。
- 点弹层外面不会把它关掉：评论框里常常写着半段话，误点一下不该丢掉。

## 键盘

| 键 | 作用 |
|---|---|
| 打开时 | 焦点进到第一个输入处（没有输入处就是第一个按钮） |
| Tab | 在弹层里的输入处与按钮之间移动 |
| Esc | 收起最上面这一个弹层 |
| Enter | 评论框里发布（Shift + Enter 换行） |

## 弹层还是弹窗

| 弹层 `.pop` | 弹窗 |
|---|---|
| 一件小事：写一条意见、选一个人 | 一件要专心做的事：看产物详情、搜索 |
| 贴着触发它的元素 | 屏幕中间 |
| 不压遮罩，背后照常可点 | 压遮罩，焦点关在里面 |

## 行为

下表每一行对应 `popover.test.tsx` 里的一条用例，顺序一致；用例渲染的就是本页预览台上的那份 HTML，在 jsdom 里按键、点击。jsdom 不画样式，焦点环与动效不在这里测。定位、翻边、Esc 收起、焦点回到触发按钮由插件做（见上面「出现与收起」「键盘」），不在这一份静态 HTML 里，所以不在这里测。

### 读屏与关闭

| 场景 | 行为 | 测试 |
|---|---|---|
| 读屏 | `role="dialog"`，名字来自 `aria-label`（「新意见」） | 「读屏：是一个带名字的对话框」 |
| 关闭按钮 | 名字是「关闭」，是 `type="button"` 的按钮；字面的 × 不是名字 | 「关闭按钮：名字是「关闭」，不是字面的 ×」 |

### 键盘与输入

| 场景 | 行为 | 测试 |
|---|---|---|
| Tab / Shift+Tab | 顺序：关闭、意见框、勾选、发布；Shift+Tab 倒回 | 「Tab 顺序：关闭、意见框、勾选、发布」 |
| 意见框 | 能输入；Shift+Enter 换行 | 「意见框：能输入，Shift+Enter 换行」 |
| 主按钮 | 只有一个；点一次触发一次 | 「主按钮：只有一个，点一次触发一次」 |
| 放进表单 | 弹层里的按钮都是 `type="button"`，点了不提交 | 「放进表单：弹层里的按钮点了不提交表单」 |

## 何时用 / 何时不用

- 用：一件小事，贴着触发它的元素：写一条意见、选一个人、@ 候选。
- 不用：要专心做完、需要压遮罩的事（用 [弹窗](./dialog.md)）；只是几个字的说明（用 [提示](./tooltip.md)）；一组动作（用 [菜单](./menu.md)）；做完了的回执（用 [Toast](./toast.md)）。

## 要与不要

| 要 | 不要 |
|---|---|
| 一个弹层只做一件事，一个主按钮 | 在弹层里放标签页、再开一个弹层 |
| 头里写清挂在哪：「新意见 · 标题」 | 头里只写「意见」，不知道挂在哪 |
| 内容多了改用弹窗或侧栏 | 弹层里滚动一长串 |

## 代码

```tsx
import { Popover } from "band-design";
import { useRef, useState } from "react";

function FilterPopover() {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        className="btn"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        显示选项
      </button>
      <Popover
        open={open}
        onOpenChange={setOpen}
        anchor={anchorRef.current}
        title="显示选项"
        align="end"
        size="md"
        actions={
          <button type="button" className="btn sm primary" onClick={() => setOpen(false)}>
            应用
          </button>
        }
      >
        {/* 弹层内容 */}
      </Popover>
    </>
  );
}
```

静态样式 `.pop`：

```html
<div class="pop" role="dialog" aria-label="新意见">
  <div class="pop-h">
    <span><b>新意见</b> · 标题</span>
    <button type="button" class="x" aria-label="关闭">×</button>
  </div>
  <!-- 正文 -->
</div>
```

`.pop` 只管长相，不管位置：贴着元素放、翻边、跟着滚动由插件自己做（用 `position: fixed` 按元素的位置算）。要用 `<dialog>` 时先清掉浏览器给它的默认边框、外边距和字色（`border: 0; margin: 0; color: var(--ink)`），否则会带一圈黑框、跑到屏幕中间。
