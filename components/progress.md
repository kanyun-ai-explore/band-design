# 进度条

一条细横条，表示一件事做到了哪里。知道百分比就画到几分，不知道就让它来回扫。

<Specimen set="progress" label="进度条的颜色与形态" />

## 构成

- 高 6（`.thin` 是 3），全圆角；轨是 `--fill-3`，填充是 Agent 蓝。
- 值写在 `--p`（`42%`），同时写在 `aria-valuenow`：一份给眼睛，一份给读屏。
- `.ok` 绿，用在做完了；`.warn` 琥珀，用在快到上限、要留意；`.bad` 红，用在失败。颜色是含义，换色时旁边的字也要换（「已完成」「快到上限」）。
- `.busy`：不知道做到哪里时，一段 36% 宽的亮条来回扫。别用它撑场面：能说出进度就别用。

## 状态

- 值变化时，填充在 `--eighth`（250ms）内顺滑地走到新值。
- 访客开了「减少动态效果」时过渡取消，`.busy` 不再扫、固定显示一段。

## 何时用 / 何时不用

- 要：一件事做到哪里：导出、上传、构建。知道进度就画真值，旁边写数字或一句话。
- 要：不知道做到哪里时用 `.busy`，但能说出进度就别用。失败时换成 `.bad` 并写原因。
- 不要：表示带上限的用量（预算、额度、存储）。用 [用量条](./usage.md)，它带读数与「还剩多少」的说明。
- 不要：整块地方还没内容、还在路上。用 [空状态与加载](./empty.md)。
- 不要：一次性的回执（做完了、没做成）。用 [Toast](./toast.md)。
- 不要：只画一条，没有任何文字。

## 键盘与读屏

写在 `role="progressbar"` 的元素上，带 `aria-valuenow`、`aria-valuemin`、`aria-valuemax` 与可读的 `aria-label`。`.busy` 没有确定值，省略 `aria-valuenow`，读屏会念成「进行中」。进度条本身不进 Tab 顺序。

## 代码

```html
<div class="progress" style="--p: 42%" role="progressbar" aria-label="导出进度"
  aria-valuenow="42" aria-valuemin="0" aria-valuemax="100"></div>
<div class="progress busy" role="progressbar" aria-label="正在导出"></div>
```
