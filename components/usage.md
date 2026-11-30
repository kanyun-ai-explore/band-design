# 用量条

一行标题加读数，下面一条进度条，再下面一句话：说一份有上限的东西用了多少、还剩多少。预算、额度、存储都用它。

<Specimen set="usage" label="用量的三档" />

## 构成

- 头：左边名称（`.usage-n`，字重 500），右边读数（`.usage-v`，`--muted`、等宽数字，「$12.40 / $50」）。
- 中间是[进度条](./progress.md)，值写 `--p`。
- 下面一行说明（`.usage-f`），说清还剩多少、什么时候重置。
- 三档：平时蓝色；用到 80% 起 `.warn`，条变琥珀，说明也变琥珀；到上限 `.bad`，条变红。**颜色不是唯一的信号**，说明一定要用字讲出状态（「快到上限了」「已到上限」）。
- 各部件之间的间距是 `--space-2`（8），不要再另加。

## 何时用 / 何时不用

- 要：一份有上限的东西用了多少、还剩多少：预算、额度、存储；读数写成「已用 / 上限」，带单位。
- 要：快满时先变琥珀，说明里写后果（「新的回合会被拒绝」）。
- 不要：一件事做到哪里（导出、上传）。用 [进度条](./progress.md)，不要拿它当用量仪表。
- 不要：只想说有几件事。数字挂在别的东西旁边用 [徽标](./badge.md)。
- 不要：一次性的回执（用完了）。用 [Toast](./toast.md)。
- 不要：一条按月、一条按天却不写时间范围；一屏里多条用同一套刻度。

## 键盘与读屏

里面的进度条带 `role="progressbar"` 和 `aria-label`（「本月用量」），读屏念出百分比；头里的读数是文字，同样会被念到。整块不进 Tab 顺序。

## 代码

```html
<div class="usage warn">
  <div class="usage-h"><span class="usage-n">本月用量</span><span class="usage-v">$43.00 / $50</span></div>
  <div class="progress" style="--p: 86%" role="progressbar" aria-label="本月用量"
    aria-valuenow="86" aria-valuemin="0" aria-valuemax="100"></div>
  <p class="usage-f">已用 86%，快到上限了</p>
</div>
```
