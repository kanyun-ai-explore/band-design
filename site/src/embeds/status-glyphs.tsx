// 状态符号表：符号直接用 Band Design 的 .glyph 画，每个画两份：原大 16px 与放大三倍看细节。
// 下面再放一列侧栏行，按「需要你 › 工作中 › 有新结果 › 其他」排好，看符号在真实行里怎么读。
// React 版，原件是旧 VitePress 站的 StatusGlyphs.vue。
import type { ReactNode } from "react";
import { Stage } from "./live-demo";
import "./status-glyphs.css";

const GLYPHS = [
  {
    kind: "working",
    name: "工作中",
    mean: "Agent 回合正在执行。电平条一小节起伏一次",
    where: "侧栏行、对话里 Rondo 的回合卡片、页面标题旁",
    color: "--ink",
  },
  {
    kind: "needs",
    name: "待处理",
    mean: "有事项需要你处理：确认、批准、回答 Agent 的问题。延长记号：停在这里，等你示意",
    where: "侧栏行；分组头写「N 项待处理」",
    color: "--warn",
  },
  {
    kind: "done",
    name: "有新结果",
    mean: "回合已交付，尚未查看；行名同时加粗",
    where: "侧栏行",
    color: "--ink",
  },
  { kind: "seen", name: "已看过", mean: "交付了，你也看过了", where: "侧栏行", color: "--muted" },
  {
    kind: "waiting",
    name: "待确认",
    mean: "Agent 改完了，等提意见的人确认",
    where: "意见卡、元素上的标记、阶段",
    color: "--wait",
  },
  {
    kind: "queued",
    name: "排队",
    mean: "已交给 Agent，前面还有回合在跑；或阶段还没轮到",
    where: "意见卡、队列、阶段",
    color: "--muted",
  },
  {
    kind: "failed",
    name: "失败",
    mean: "回合、构建或部署失败。行里同时写清原因",
    where: "侧栏行、流水、阶段",
    color: "--bad",
  },
  {
    kind: "seen bgwork",
    name: "＋ 后台点",
    mean: "加在任意符号右上角：队列里还有条目，或子流程还在跑",
    where: "侧栏行",
    color: "--muted",
  },
];

const ROWS = [
  { kind: "needs", name: "分牛问题", time: "2 分钟前", state: "待处理" },
  {
    kind: "working bgwork",
    name: "2026 春招活动页",
    time: "现在",
    state: "运行中，另有排队的回合",
  },
  { kind: "done", name: "新学期宣传片", time: "10:42", bold: true, state: "有新结果" },
  { kind: "seen", name: "每日 AI 资讯", time: "昨天", state: "已看过" },
  { kind: "failed", name: "分数墙", time: "周五", state: "失败" },
];

export function StatusGlyphs(): ReactNode {
  return (
    <Stage className="ds-sg" label="状态符号">
      <div className="ds-sg-tbl">
        {GLYPHS.map((g) => (
          <div key={g.kind} className="ds-sg-g">
            <div className="ds-sg-pair">
              <span className={`glyph ${g.kind}`} aria-hidden="true" />
              <span className={`glyph ${g.kind} ds-sg-zoom`} aria-hidden="true" />
            </div>
            <div className="ds-sg-nm">
              {g.name}
              <code>{g.color}</code>
            </div>
            <div className="ds-sg-mean">
              {g.mean}
              <small>{g.where}</small>
            </div>
          </div>
        ))}
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: 侧栏示例是一块 div 版面，不改成 ul（样式与旧站一致） */}
      <div className="ds-sg-side" role="list" aria-label="侧栏示例">
        <div className="ds-sg-sh">
          <span>教研工坊</span>
          <b>1 项待处理</b>
        </div>
        {ROWS.map((r, i) => (
          // biome-ignore lint/a11y/useSemanticElements: 同上
          <div key={r.name} className={i === 1 ? "ds-sg-r ds-sg-sel" : "ds-sg-r"} role="listitem">
            <span className={r.bold ? "ds-sg-n ds-sg-b" : "ds-sg-n"}>{r.name}</span>
            <span className="ds-sg-t">{r.time}</span>
            <span className={`glyph ${r.kind}`} aria-hidden="true" />
            <span className="sr-only">{r.state}</span>
          </div>
        ))}
      </div>
    </Stage>
  );
}
