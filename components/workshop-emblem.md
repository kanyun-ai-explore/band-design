# 工坊 icon 完整版

工坊卡片、工坊页头上的大号 icon：方底板上画一件乐器，带英文流派名。组件是 `band-design` 的 `WorkshopEmblem`；小于 48 的地方用只有乐器的简版 `WorkshopIcon`（见 [状态符号与标志](./react.md)）。

<ReactStage demo="workshop-emblems" label="工坊 icon 完整版：两种流派、40 档的简版、认不出的退回标志" />

## 尺寸与退回

- `size` 缺省 48。48 及以上画带流派名的完整版；更小退回只有乐器的简版，仍然画在方底板上。
- `icon` 写 `genre:<曲风>`（如 `genre:jazz`）。没写、写了别的、写的曲风不认识时，画 Band 标志的简版，不报错、不留空。
- `icon` 也可以是同源的图片地址（`/` 开头），图片铺满方底板；`blob:` 与 `data:image/` 给上传前的预览用。外站地址不画，加载失败退回标志。
- 它和 `WorkshopIcon` 分成两个导出，是为了让只画小图标的插件打包时摇掉完整版的图。

## 行为

下表每一行对应 `workshop-emblem.test.tsx` 里的一条用例，顺序一致；用例渲染的是 `band-design` 里的真组件。它是装饰，没有键盘与焦点，不在 Tab 顺序里。

| 场景 | 行为 | 测试 |
|---|---|---|
| 读屏 | 对读屏隐藏（`aria-hidden`）；工坊名字由旁边的文字给出 | 「读屏：装饰，对读屏隐藏，不带名字」 |
| 键盘 | 不可聚焦，Tab 直接略过 | 「键盘：不可聚焦，Tab 直接略过」 |
| 48 及以上 | 画完整版，图宽高等于 `size` | 「48 及以上：画完整版，宽高等于 size」 |
| 小于 48 | 退回简版，与完整版不是同一张图 | 「小于 48：退回简版，不是同一张图」 |
| 认不出的 icon | 没写、写了别的、曲风不认识，都退回标志，不留空 | 「认不出的 icon：退回标志，不留空」 |
| 底板 | 永远画在方底板上，宽高随 `size` | 「底板：永远画在方底板上」 |

## 何时用 / 何时不用

- 用：工坊卡片、工坊页头这类 48 及以上的大号位置。
- 不用：列表行、按钮里的小图标（用 [状态符号与标志](./react.md) 里的 `WorkshopIcon`）；人或 Agent 的身份（用 [头像](./avatar.md)）；通用动作图标（用 [图标](./icon.md)）。

## 代码

`WorkshopEmblem` 在 `band-design` 里，宿主提供，插件不用安装。

```tsx
import { WorkshopEmblem } from "band-design";

<WorkshopEmblem icon={workshop.icon} size={64} />;
```
