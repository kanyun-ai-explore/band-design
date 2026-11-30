// C 段：边界最多一圈。同一张意见卡，先是层层套框、行行画线的样子，进入视口一小节后多余的框和线淡掉，
// 只剩卡片那一圈；分段按钮可以来回切着看。
// React 版，原件是旧 VitePress 站的 Ring.vue。
import { type ReactNode, useEffect, useRef, useState } from "react";
import { type LiveProps, Stage } from "./live-demo";
import { BEAT, useReduced } from "./motion";
import "./demo-ring.css";

const ROWS = [
  { who: "周", tone: 1, text: "标题再短一点，突出周末", state: "s-awaiting", label: "待确认" },
  { who: "林", tone: 2, text: "第二屏的报名按钮太靠下", state: "s-running", label: "Rondo 在改" },
  { who: "许", tone: 4, text: "配图换成白天的营地", state: "s-approved", label: "已解决" },
];

export function DemoRingBody({ seen }: LiveProps): ReactNode {
  const reduced = useReduced();
  const [clean, setClean] = useState(false);
  // 访客自己点过分段就不再自动切
  const touched = useRef(false);
  useEffect(() => {
    if (!seen) return;
    if (reduced) {
      setClean(true);
      return;
    }
    const t = setTimeout(() => {
      if (!touched.current) setClean(true);
    }, BEAT * 4);
    return () => clearTimeout(t);
  }, [seen, reduced]);
  const pick = (v: boolean) => {
    touched.current = true;
    setClean(v);
  };
  return (
    <Stage className="ds-dr" label="边界最多一圈的对照">
      <div className="ds-dr-wrap">
        {/* biome-ignore lint/a11y/useSemanticElements: 一组切换按钮，不是表单，同旧站 */}
        <div className="seg" role="group" aria-label="对照">
          <button type="button" aria-pressed={!clean} onClick={() => pick(false)}>
            层层套框
          </button>
          <button type="button" aria-pressed={clean} onClick={() => pick(true)}>
            最多一圈
          </button>
        </div>
        <div className={clean ? "ds-dr-frame ds-dr-clean" : "ds-dr-frame"}>
          <div className="ds-dr-card">
            <div className="ds-dr-hd">
              <b>意见</b>
              <span className="ds-dr-n">3</span>
            </div>
            <div className="ds-dr-list">
              {ROWS.map((r) => (
                <div key={r.text} className="ds-dr-row">
                  <span className="av sm" style={{ background: `var(--av${r.tone})` }}>
                    {r.who}
                  </span>
                  <span className="ds-dr-tx">{r.text}</span>
                  <span className={`chip ${r.state}`}>{r.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="ds-dr-cap">
          {clean
            ? "只给能拿走或浮起的东西画圈：这张卡。行靠间距和悬停分开。"
            : "框套着框、行与行画线：眼睛先读到的是线，不是内容。"}
        </p>
      </div>
    </Stage>
  );
}
