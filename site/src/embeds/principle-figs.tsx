/**
 * 七条原则的配图：每条一张 64 高的小样张，画在 --sunk 底上，和首页原则卡的配图同一种画法
 * （色点、圈、节拍条、插件格）。只用令牌，不动（原则讲的是静态规矩，动效那条用条长表示时长）。
 * 原则页（/patterns）用；首页改版时复用同一套。
 */
import type { CSSProperties, ReactElement } from "react";
import "./principle-figs.css";

export type PrincipleFig = "stage" | "spot" | "color" | "ring" | "beat" | "plugin" | "devices";

const v = (o: Record<string, string>) => o as CSSProperties;

export function PrincipleFigure({ kind }: { kind: PrincipleFig }) {
  return (
    <div className={`ds-pf ds-pf-${kind}`} aria-hidden="true">
      {BODY[kind]()}
    </div>
  );
}

const BODY: Record<PrincipleFig, () => ReactElement> = {
  // 作品是主角：外框的条又细又浅，中间一张白纸占满
  stage: () => (
    <>
      <i className="ds-pf-side" />
      <span className="ds-pf-sheet">
        <i />
        <i />
        <i />
      </span>
      <i className="ds-pf-side" />
    </>
  ),
  // 提意见永远在同一个地方：宽、窄两条页头，墨色「提意见」离左边一样远，窄了也不收、不挪
  spot: () => (
    <>
      {["wide", "narrow"].map((w) => (
        <span key={w} className={`ds-pf-head ds-pf-${w}`}>
          <i className="ds-pf-ln lead" />
          <b />
          <i className="ds-pf-ln" />
        </span>
      ))}
    </>
  ),
  // 一种颜色，一种含义：Agent 蓝、需要你、待确认、完成、失败
  color: () => (
    <>
      {["--accent", "--warn", "--wait", "--ok", "--bad"].map((c) => (
        <i key={c} style={v({ "--c": `var(${c})` })} />
      ))}
    </>
  ),
  // 最多一圈：左边三层套圈（不要），右边一张纸上的行靠间距分开（要）
  ring: () => (
    <>
      <span className="ds-pf-bad">
        <span>
          <span />
        </span>
      </span>
      <span className="ds-pf-good">
        <i />
        <i />
        <i />
      </span>
    </>
  ),
  // 踩同一个节拍：125 / 250 / 500 / 2000ms，条长按时长
  beat: () => (
    <>
      {["6.25%", "12.5%", "25%", "100%"].map((w) => (
        <i key={w} style={v({ "--w": w })} />
      ))}
    </>
  ),
  // 一切皆插件：项目页的每一格都是插件，平台自己的那一格也一样
  plugin: () => (
    <>
      <i />
      <i className="on" />
      <i />
      <i />
      <i />
      <i />
    </>
  ),
  // 多端适配：宽、窄、手机三块屏，作品（蓝块）在每一档都还在、只是重排
  devices: () => (
    <>
      <span className="ds-pf-scr wide">
        <i />
        <i className="on" />
        <i />
      </span>
      <span className="ds-pf-scr mid">
        <i className="on" />
        <i />
      </span>
      <span className="ds-pf-scr phone">
        <i className="on" />
      </span>
    </>
  ),
};
