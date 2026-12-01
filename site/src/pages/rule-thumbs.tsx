/**
 * 「页面」总览里规则页（原「视图」一节）的卡片缩略样张：用令牌和 Band Design 类名画，画法同基础总览的样张卡。
 * 项目页那三张直接放首页「项目页拆解」的单个场景（静止、不带图例与说明）。
 */
import { Glyph } from "band-design";
import type { ReactNode } from "react";
import { LayoutMorph } from "../embeds/layout-morph";
import "./rule-thumbs.css";

const Morph = ({ scene }: { scene: string }) => (
  <div className="ds-rt-morph">
    <LayoutMorph only={[scene]} legend={false} />
  </div>
);

function Panel(): ReactNode {
  return (
    <div className="ds-rt-panel">
      <small>流程</small>
      {[
        ["done", "需求", "已通过"],
        ["done", "生成", "已通过"],
        ["waiting", "试用与评审", "待评审"],
        ["queued", "发布到课堂", "等上游"],
      ].map(([g, n, s], i) => (
        <div key={n} className={i === 2 ? "on" : ""}>
          <Glyph kind={g as "done"} />
          <span>{n}</span>
          <em>{s}</em>
        </div>
      ))}
    </div>
  );
}

function Viewer(): ReactNode {
  return (
    <div className="ds-rt-viewer">
      <div className="ds-rt-vbar">
        <span className="chip plain">文稿 · v4</span>
        <span className="ds-rt-seg">
          <i className="on" />
          <i />
        </span>
      </div>
      <div className="ds-rt-sheet">
        <b />
        <i />
        <i className="hl" />
        <span className="pin open">3</span>
        <i />
        <i className="s" />
      </div>
    </div>
  );
}

function Layers(): ReactNode {
  return (
    <div className="ds-rt-layers">
      {["页面", "面板", "弹层", "对话框", "Toast"].map((x, i) => (
        <span key={x} style={{ transform: `translate(${i * 22}px, ${-i * 16}px)`, zIndex: i }}>
          {x}
        </span>
      ))}
    </div>
  );
}

function Selection(): ReactNode {
  return (
    <div className="ds-rt-sel">
      <div>
        <span>需求</span>
      </div>
      <div className="on">
        <span>试用与评审</span>
      </div>
      <div className="focus">
        <span>发布到课堂</span>
      </div>
    </div>
  );
}

function Annotation(): ReactNode {
  return (
    <div className="ds-rt-ann">
      <span className="pin open">3</span>
      <i />
      <span className="pin queued">3</span>
      <i />
      <span className="pin awaiting">3</span>
      <i />
      <span className="pin resolved">3</span>
    </div>
  );
}

function Checklist(): ReactNode {
  return (
    <div className="ds-rt-check">
      {["五种状态都画了", "220 宽不折三行", "深色下看过", "键盘走得通"].map((x, i) => (
        <span key={x}>
          <input type="checkbox" className="checkbox" checked={i < 3} readOnly tabIndex={-1} />
          {x}
        </span>
      ))}
    </div>
  );
}

/** 栏缝：灰底侧栏与白纸之间的空白缝，指针那一行浮起一颗胶囊。 */
function Gutter(): ReactNode {
  return (
    <div className="ds-rt-gutter">
      <i className="a" />
      <i className="seam">
        <b />
      </i>
      <i className="b" />
    </div>
  );
}

/** 路由 → 缩略样张。 */
export const RULE_THUMBS: Record<string, () => ReactNode> = {
  "/pages/project": () => <Morph scene="wide" />,
  "/pages/layouts": () => <Morph scene="chat-layout" />,
  "/pages/responsive": () => <Morph scene="phone" />,
  "/pages/gutter": Gutter,
  "/pages/panels": Panel,
  "/pages/viewers": Viewer,
  "/pages/layers": Layers,
  "/pages/selection": Selection,
  "/pages/annotation": Annotation,
  "/pages/checklist": Checklist,
};
