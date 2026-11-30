/**
 * 一个示例块：标题、说明、「预览 / 代码」切换、宽度（自适应 / 390）。两组切换都是 `aria-pressed` 按钮，不用 tabs 角色
 * （tabs 要方向键与 tabpanel，这里只有两项，按钮更直接）。
 * 390：React 示例用 iframe 打开 `/preview/<demo>`，媒体查询按 iframe 的宽度算，窄屏规则就是产品里那一份；
 * 类名组件的静态示例（children）放进 390 宽的框里画，它们没有断点，框宽就是手机上的样子。
 */
import { type ReactNode, useState } from "react";
import { DEMOS } from "./demos/demos";
import type { PreviewDemo } from "./route-table";
import { href } from "./routes";
import { useTheme } from "./theme";

export function Example({
  title,
  note,
  demo,
  code,
  children,
}: {
  title: string;
  note?: string;
  /** 用现成的 React demo（要登记在 PREVIEW_DEMOS）；不给就画 children（类名组件的静态示例）。 */
  demo?: PreviewDemo;
  code: string;
  children?: ReactNode;
}) {
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [narrow, setNarrow] = useState(false);
  const [theme] = useTheme();
  const Demo = demo ? DEMOS[demo] : null;
  const id = title.replace(/\s+/g, "-");
  return (
    <section className="ds-example" aria-labelledby={`ex-${id}`}>
      <h3 id={`ex-${id}`}>{title}</h3>
      {note ? <p className="ds-muted">{note}</p> : null}
      <div className="ds-example-bar">
        {/* biome-ignore lint/a11y/useSemanticElements: 两个切换按钮，不是表单，fieldset 会带默认边框与表单语义 */}
        <div className="seg" role="group" aria-label={`${title}：预览或代码`}>
          <button type="button" aria-pressed={tab === "preview"} onClick={() => setTab("preview")}>
            预览
          </button>
          <button type="button" aria-pressed={tab === "code"} onClick={() => setTab("code")}>
            代码
          </button>
        </div>
        {tab === "preview" ? (
          // biome-ignore lint/a11y/useSemanticElements: 同上
          <div className="seg" role="group" aria-label="预览宽度">
            <button type="button" aria-pressed={!narrow} onClick={() => setNarrow(false)}>
              自适应
            </button>
            <button type="button" aria-pressed={narrow} onClick={() => setNarrow(true)}>
              390
            </button>
          </div>
        ) : null}
        <CopyButton text={code} label="复制代码" />
      </div>
      {tab === "code" ? (
        <pre className="ds-code">
          <code>{code}</code>
        </pre>
      ) : narrow && !demo ? (
        <div className="ds-preview ds-preview-narrow">
          <div className="ds-narrow-box">{children}</div>
        </div>
      ) : narrow && demo ? (
        <div className="ds-preview ds-preview-narrow">
          <iframe
            title={`${title}（390）`}
            src={href(`/preview/${demo}?theme=${theme}`)}
            width={390}
            height={560}
          />
        </div>
      ) : (
        <div className="ds-preview">{Demo ? <Demo /> : children}</div>
      )}
    </section>
  );
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn sm ghost ds-copy"
      onClick={() => {
        navigator.clipboard
          .writeText(text)
          .then(() => {
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          })
          .catch(() => setDone(false));
      }}
    >
      {done ? "已复制" : label}
    </button>
  );
}
