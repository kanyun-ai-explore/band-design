# 指标块

以极简无边框浅底展示一组核心运行或业务指标：指标名、等宽大数字、可选单位、变化量胶囊与一句对比说明。

## 何时用 / 何时不用

- 用：用量总览、运营简报或工程面板顶部展示 2–4 个核心数字及其同比/环比变化。
- 不用：要展示配额占比进度条（用 [用量条](./usage.md)）；要展示单个对象的文字属性键值对（用 [属性表](./property-list.md)）。

## 看一看

<ReactStage demo="stat-tiles" label="指标块：自适应网格、等宽大数字与语义变化量" />
<ReactStage demo="stat-tiles" label="指标块（390）" narrow />

- 每个指标块落在 `--sunk` 浅底上，无外框与内框；数值统一使用等宽字体与 `tabular-nums`，多卡并排时数位整齐。
- 变化量胶囊仅提供 `neutral` / `ok` / `bad` 三档语义色；琥珀保留给宿主「待处理」阻塞态，不用于一般指标。

## 零件

| 零件 | 说明 |
|---|---|
| `StatGrid` | 自适应指标网格容器，桌面端按最小 `150px` 自动平铺 |
| `StatTile` | 指标名 + 变化量胶囊、等宽大数值 + 可选单位、底部一句补充说明 |

## 行为

| 状态 | 行为 |
|---|---|
| 语义变化量 | 按 `deltaTone` 切换灰 / 绿 / 红浅底胶囊 |
| 省略项 | `unit`、`delta`、`note` 均可选，不传不占空行 |

## 响应式

容器查询（`container: band-stat-grid / inline-size`）在 ≤ 360px 窄屏时收紧为规整两列，避免四张指标卡竖排拉得过长。

## 代码

```tsx
import { StatGrid, StatTile } from "band-design";

<StatGrid>
  <StatTile label="本周交付" value={28} unit="项" delta="+14%" deltaTone="ok" note="较上周同期" />
  <StatTile label="平均首响" value={420} unit="ms" delta="-18%" deltaTone="ok" note="近 7 日中位数" />
  <StatTile label="失败率" value="0.4" unit="%" delta="+0.1%" deltaTone="bad" note="近 24 小时" />
</StatGrid>
```
