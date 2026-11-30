/**
 * 活的示例：类名组件的 HTML 原样放进页面（不进 shadow DOM、不 inert），能点、能输入、能用 Tab 走；
 * React 组件直接渲染 demos.tsx 里的 demo。
 *
 * 类名组件本身没有脚本，产品里切换选中、发送键可不可点是插件写的。这里补几条最小的行为，让预览像产品里一样能点：
 * 分段与标签页点哪个选哪个、候选列表点哪个高亮哪个、侧栏行点哪个是当前页、发送框有字才能发。
 */
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { DEMOS } from "./demos/demos";
import type { Example } from "../doc-plugin";

type State = "default" | "disabled" | "invalid";

let instance = 0;

function exclusive(
  target: Element,
  group: Element | null,
  attr: string,
  on = "true",
  off = "false",
) {
  if (!group) return;
  for (const el of group.querySelectorAll(`:scope > [${attr}]`)) el.setAttribute(attr, off);
  target.setAttribute(attr, on);
}

function wire(root: HTMLElement): () => void {
  const click = (e: MouseEvent) => {
    const t = e.target as Element | null;
    const seg = t?.closest(".seg > button");
    if (seg && !(seg as HTMLButtonElement).disabled)
      exclusive(seg, seg.parentElement, "aria-pressed");
    const tab = t?.closest('[role="tab"]');
    if (tab && !(tab as HTMLButtonElement).disabled)
      exclusive(tab, tab.closest('[role="tablist"]'), "aria-selected");
    const opt = t?.closest('[role="option"]');
    if (opt) exclusive(opt, opt.parentElement, "aria-selected");
    const row = t?.closest("button.srow");
    if (row) {
      const box = row.closest(".ds-live-row");
      for (const r of box?.querySelectorAll("button.srow") ?? []) r.removeAttribute("aria-current");
      row.setAttribute("aria-current", "page");
    }
  };
  const input = (e: Event) => {
    const t = e.target as HTMLElement | null;
    if (!(t instanceof HTMLTextAreaElement)) return;
    const send = t.closest(".composer")?.querySelector<HTMLButtonElement>("button.send");
    if (send) send.disabled = t.value.trim() === "";
  };
  root.addEventListener("click", click);
  root.addEventListener("input", input);
  return () => {
    root.removeEventListener("click", click);
    root.removeEventListener("input", input);
  };
}

/** 一段类名组件 HTML：每次挂载都是一份独立的控件（单选组名各自唯一，半选用脚本设）。 */
function LiveRow({
  html,
  state,
  measure,
}: { html: string; state: State; measure: string | undefined }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = html;
    instance += 1;
    for (const r of el.querySelectorAll<HTMLInputElement>("input[type=radio][name]"))
      r.name = `${r.name}-${instance}`;
    for (const cb of el.querySelectorAll<HTMLInputElement>("[data-indeterminate]"))
      cb.indeterminate = true;
    const target = (
      measure ? el.querySelector(measure) : el.firstElementChild
    ) as HTMLElement | null;
    if (target && state === "disabled") {
      const ctl = target.matches("button, input, select, textarea")
        ? target
        : target.querySelector<HTMLElement>("button, input, select, textarea");
      if (ctl && "disabled" in ctl) (ctl as HTMLButtonElement).disabled = true;
      else target.setAttribute("aria-disabled", "true");
      // 分段、标签页这类一组按钮：整组都禁用才看得出
      for (const b of target.querySelectorAll<HTMLButtonElement>("button")) b.disabled = true;
    }
    if (target && state === "invalid") {
      const ctl = target.matches("input, select, textarea")
        ? target
        : (target.querySelector("input, select, textarea") ?? target);
      ctl.setAttribute("aria-invalid", "true");
    }
    return wire(el);
  }, [html, state, measure]);
  return <div className="ds-live-row" ref={ref} />;
}

export function Live({
  example,
  state = "default",
  captions = true,
}: { example: Example; state?: State; captions?: boolean }): ReactNode {
  if (example.kind === "demo") {
    const Demo = (DEMOS as Record<string, (() => ReactNode) | undefined>)[example.demo];
    return <div className="ds-live ds-live-demo">{Demo ? <Demo /> : null}</div>;
  }
  const many = example.rows.length > 1;
  return (
    <div className={many ? "ds-live ds-live-gallery" : "ds-live"}>
      {example.css ? <style>{example.css}</style> : null}
      {example.rows.map((r) =>
        many && captions ? (
          <figure key={r.name}>
            <LiveRow html={r.html} state={state} measure={example.measure} />
            <figcaption>{r.name}</figcaption>
          </figure>
        ) : (
          <LiveRow key={r.name} html={r.html} state={state} measure={example.measure} />
        ),
      )}
    </div>
  );
}
