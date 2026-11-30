/**
 * 详情页顶部的预览台：左边是这个组件的全部示例，右边一块大台子画当前示例。
 * 台子自己能切浅色 / 深色（`.ds-stage[data-theme]` 上挂了 token 的两组值，见 doc-plugin 的 stage-theme），
 * 能切宽度：自适应就在页面里画，390 用 iframe 打开 `/preview/?c=&e=`，媒体查询按 390 真的生效。
 * 「代码」把示例的源码（类名组件是 HTML，React 组件是 demo 源码）换上来，一键复制。
 */
import { useEffect, useRef, useState } from "react";
import type { ComponentDoc } from "../doc-plugin";
import { CopyButton } from "./copy";
import { Live } from "./live";
import { href } from "./routes";
import { type Theme, useTheme } from "./theme";

function Toggle<T extends string>({
  className,
  label,
  value,
  options,
  onChange,
}: {
  className?: string;
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: 一组切换按钮，不是表单，fieldset 会带默认边框与表单语义
    <div className={`seg ds-seg-sm ${className ?? ""}`} role="group" aria-label={label}>
      {options.map(([v, zh]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
          {zh}
        </button>
      ))}
    </div>
  );
}

export function Stage({ doc }: { doc: ComponentDoc }) {
  const [page] = useTheme();
  const [index, setIndex] = useState(() => {
    const n = Number(new URLSearchParams(location.search).get("e"));
    return Number.isInteger(n) && n >= 0 && n < doc.examples.length ? n : 0;
  });
  const [theme, setTheme] = useState<Theme | "page">("page");
  const [width, setWidth] = useState<"fill" | "390">("fill");
  const [view, setView] = useState<"preview" | "code">("preview");
  const ex = doc.examples[index] ?? doc.examples[0];
  const stageTheme = theme === "page" ? page : theme;
  if (!ex) return null;
  const pick = (i: number) => {
    setIndex(i);
    const u = new URL(location.href);
    u.searchParams.set("e", String(i));
    history.replaceState(null, "", u);
  };
  return (
    <section className="ds-stagebox" id="stage" aria-label="示例">
      {doc.examples.length > 1 ? (
        <nav className="ds-exlist" aria-label="示例列表">
          <span className="ds-exlist-count">{doc.examples.length} 个示例</span>
          {doc.examples.map((x, i) => (
            <button
              key={`${x.title}-${i}`}
              type="button"
              aria-current={i === index ? "true" : undefined}
              onClick={() => pick(i)}
            >
              {x.title}
            </button>
          ))}
        </nav>
      ) : null}
      <div className="ds-stagecol">
        <div className="ds-stagebar">
          <h2 className="ds-stagetitle">{ex.title}</h2>
          <Toggle
            label="预览或代码"
            value={view}
            options={[
              ["preview", "预览"],
              ["code", "代码"],
            ]}
            onChange={setView}
          />
          {view === "preview" ? (
            <>
              <Toggle
                label="预览的主题"
                value={stageTheme}
                options={[
                  ["light", "浅色"],
                  ["dark", "深色"],
                ]}
                onChange={setTheme}
              />
              <Toggle
                className="ds-width"
                label="预览宽度"
                value={width}
                options={[
                  ["fill", "自适应"],
                  ["390", "390"],
                ]}
                onChange={setWidth}
              />
            </>
          ) : null}
          <CopyButton text={ex.code} label="复制代码" />
        </div>
        {view === "code" ? (
          <div
            className="ds-md ds-stagecode"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: 构建期由 markdown 渲染器（site/markdown.ts）从仓内源码生成
            dangerouslySetInnerHTML={{ __html: ex.codeHtml }}
          />
        ) : width === "390" ? (
          <div className="ds-stage ds-stage-narrow" data-theme={stageTheme}>
            <Frame
              src={href(`/preview/?c=${doc.slug}&e=${index}&theme=${stageTheme}`)}
              title={`${ex.title}（390 宽）`}
            />
          </div>
        ) : (
          <div className="ds-stage" data-theme={stageTheme}>
            <Live key={`${doc.slug}-${index}`} example={ex} />
          </div>
        )}
      </div>
    </section>
  );
}

/** 390 宽的 iframe；高度跟着里面的内容走（preview 页用 postMessage 报高度）。 */
export function Frame({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [h, setH] = useState(420);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow) return;
      const data = e.data as { bandPreviewHeight?: unknown };
      if (typeof data?.bandPreviewHeight === "number")
        setH(Math.max(160, Math.min(1200, data.bandPreviewHeight)));
    };
    addEventListener("message", on);
    return () => removeEventListener("message", on);
  }, []);
  return <iframe ref={ref} src={src} title={title} width={390} height={h} />;
}
