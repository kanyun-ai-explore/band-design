# 溯源引用与来源列表

让 AI 结论、合规条款核查与分析报告里的每一句话都能反连回原文依据：行内用 `Citation` 编号角标标出出处，下方用 `SourceList` 展示文档位置、原文摘录与命中词句高亮，并对源文档里找不到的说法显式标出「原文未提及」。

## 何时用 / 何时不用

- 用：合规审校、数据分析、文档写作或简报生成时，需要让审校人不离开当前页面即可验真结论依据，并快速发现无依据内容。
- 不用：只是跳转一个普通站内或站外地址（用 [链接](./link.md)）；要对比两版文稿之间的具体文字增删（用 [行内对比与变更摘要](./inline-diff.md)）；要展示文件下载卡片（用 [纸卡与项目卡](./file-card.md)）。

## 看一看

<ReactStage demo="citations" label="溯源引用：正文角标与来源列表双向高亮、命中词标示与「原文未提及」提醒" />
<ReactStage demo="citations" label="溯源引用（390）" narrow />

- 正文角标与来源卡片都不画边框，靠 `--accent-soft` / `--sunk` 与选中高亮区分；`missing` 项用琥珀底标「原文未提及」，避免把无出处结论当成事实放过。
- 原文摘录里的命中词句由纯函数 `splitHighlight` 切成文本节点后用 `<mark>` 渲染，不拼 HTML，满足「产物内容不可信」红线。

## 零件

| 零件 | 说明 |
|---|---|
| `Citation` | 行内胶囊角标（编号或短标），支持 `active` 联动高亮、`missing` 警示态与键盘/读屏可访问名 |
| `SourceList` 头部 | 标题（默认「引用来源」）与总条数 |
| 来源行 | 编号圆标、文档名、位置（`location`）、缺失提示（`原文未提及`）、带 `<mark>` 命中高亮的原文摘录与可选「查看原文」入口 |

## 行为

| 状态 | 行为 |
|---|---|
| 点击联动 | 点击正文 `Citation` 或 `SourceList` 中某一行触发回调，传入 `activeId` 同步高亮对应角标与来源卡片 |
| 命中词高亮 | 传入 `match` 时以纯文本切分并高亮命中词句；找不到或未传时原样展示摘录 |
| 原文未提及 | `missing` / `status="missing"` 时切换为琥珀底并附加读屏说明「未在源文档找到依据」 |
| 空来源 | `sources` 为空时 `SourceList` 不渲染 |

## 响应式

容器查询（`container: band-slist / inline-size`）在宽度 ≤ 420px 时收紧内边距并把右侧「查看原文」折到摘录下方，长摘录自动折行，零横向滚动。

## 代码

```tsx
import { Citation, SourceList, type CitationSource } from "band-design";

const sources: CitationSource[] = [
  {
    id: "s1",
    title: "退款与续费规则.md",
    location: "第 3.2 条",
    excerpt: "年付订单开通 14 天内支持全额退款，逾期按剩余整月折算。",
    match: "14 天内支持全额退款",
  },
  {
    id: "s2",
    title: "价格页草稿.md",
    location: "备注栏",
    excerpt: "未查到关于企业定制版折扣上限的明确约定。",
    status: "missing",
  },
];

<p>
  年付订单 14 天内支持全额退款<Citation label="1" sourceTitle="退款与续费规则.md" />，
  企业定制版最高 7 折<Citation label="2" sourceTitle="价格页草稿.md" missing />。
</p>
<SourceList sources={sources} activeId="s1" />;
```
