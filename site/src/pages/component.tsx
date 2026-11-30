/**
 * 组件详情页：一个模板，所有组件都走它。
 * 头部（名字、一句话、复制给 agent）→ 预览台（全部示例，活的，可切浅深、宽度、代码）→ 固定槽位：
 * 变体与构成 → 状态 → API → 代码 → 何时用 / 何时不用 → 键盘与无障碍。
 * 槽位里的文字取自 md 的各节（按节名归槽），不改写；md 里没有的槽位不画。
 */
import { type ReactNode, useEffect } from "react";
import type { Chunk, ComponentDoc, DocSection, Example } from "../../doc-plugin";
import { CopyButton, onMdCopy } from "../copy";
import { Live } from "../live";
import { isCodeLiteral } from "../default-literal";
import PROPS from "../props.generated.json";
import { type Listed as Entry, IMPORT_FROM } from "../registry";
import { href } from "../routes";
import { keyOf, planSection } from "../section-plan";
import { Stage } from "../stage";

type Slot = "variants" | "states" | "api" | "code" | "usage" | "keyboard";

const SLOTS: readonly (readonly [Slot, string])[] = [
  ["variants", "变体与构成"],
  ["states", "状态"],
  ["api", "API"],
  ["code", "代码"],
  ["usage", "何时用 / 何时不用"],
  ["keyboard", "键盘与无障碍"],
];

function slotOf(title: string): Slot {
  if (/要与不要|何时用|什么时候用|还是/.test(title)) return "usage";
  if (/键盘|读屏|^行为$/.test(title)) return "keyboard";
  if (/^状态$|^出现与收起$|^出错时$/.test(title)) return "states";
  if (/^代码$/.test(title)) return "code";
  if (/^零件$/.test(title)) return "api";
  return "variants";
}

interface Prop {
  name: string;
  type: string;
  optional: boolean;
  default: string | null;
  description: string;
}

const PROP_TABLE = PROPS as Record<string, Prop[] | undefined>;

function Html({ html }: { html: string }) {
  return (
    <div
      className="ds-md"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: 构建期由 markdown 渲染器（site/markdown.ts）从仓内 md 生成
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** 节里的一块：文字原样画；演示标签就地画活的（同一组 Specimen 的全部示例、或一个 React demo）。 */
function ChunkView({ chunk, doc }: { chunk: Chunk; doc: ComponentDoc }) {
  if (chunk.kind === "html") return <Html html={chunk.html} />;
  if (chunk.kind === "demo") {
    if (chunk.narrow) return null;
    const ex = doc.examples.find((x) => x.kind === "demo" && x.demo === chunk.demo);
    return ex ? (
      <div className="ds-stage ds-stage-inline">
        <Live example={ex} />
      </div>
    ) : null;
  }
  const exs = doc.examples.filter((x) => x.kind === "html" && x.set === chunk.set);
  if (exs.length === 0) return null;
  return (
    <div className="ds-stage ds-stage-inline ds-stage-grid">
      {exs.map((x, i) =>
        x.kind === "html" && x.rows.length === 1 ? (
          <figure key={`${x.title}-${i}`}>
            <Live example={x} captions={false} />
            <figcaption>{x.title}</figcaption>
          </figure>
        ) : (
          <Live key={`${x.title}-${i}`} example={x} />
        ),
      )}
    </div>
  );
}

/**
 * 一节正文。节里的演示若已经在预览台上默认画着（导语里的演示，或预览台的第一个示例），不再画第二份
 * （Toast 这类整页共用一个队列的组件，画两份会各出一摞同样的回执），换成一行指回预览台；规则在 section-plan.ts。
 */
function SectionView({
  s,
  doc,
  sub,
  staged,
}: { s: DocSection; doc: ComponentDoc; sub: boolean; staged: ReadonlySet<string> }) {
  return (
    <div className="ds-sub" id={s.id}>
      {sub ? <h3>{s.title}</h3> : null}
      {planSection(s.chunks, staged).map((p, i) =>
        p.kind === "pointer" ? (
          <p key={`${s.id}-${i}`} className="ds-muted">
            演示在上面的<a href="#stage">预览台</a>里，可以直接点、切深色和 390。
          </p>
        ) : (
          <ChunkView key={`${s.id}-${i}`} chunk={p.chunk} doc={doc} />
        ),
      )}
    </div>
  );
}

/** 「状态」槽位上方：禁用、出错这些能直接设出来的状态，各画一份活的；悬停、按下、焦点在预览台上直接试。 */
function LiveStates({ doc }: { doc: ComponentDoc }) {
  const html = doc.examples.filter(
    (x): x is Extract<Example, { kind: "html" }> =>
      x.kind === "html" && x.rows.length === 1 && x.states.length > 1,
  );
  if (html.length === 0) return null;
  const cols = (["default", "disabled", "invalid"] as const).filter(
    (s) => s === "default" || html.some((x) => x.states.includes(s)),
  );
  const zh = { default: "默认", disabled: "禁用", invalid: "出错" } as const;
  return (
    <div className="ds-statebox">
      <div
        className="ds-stategrid"
        style={{ gridTemplateColumns: `minmax(96px, auto) repeat(${cols.length}, minmax(0, 1fr))` }}
      >
        <span />
        {cols.map((c) => (
          <span key={c} className="ds-statehead">
            {zh[c]}
          </span>
        ))}
        {html.map((x, i) => (
          <StateRow key={`${x.title}-${i}`} x={x} cols={cols} />
        ))}
      </div>
      <p className="ds-muted">
        悬停、按下、键盘焦点：在上面的预览里直接用鼠标和 Tab 试，样式就是产品里那一份。
      </p>
    </div>
  );
}

function StateRow({
  x,
  cols,
}: {
  x: Extract<Example, { kind: "html" }>;
  cols: readonly ("default" | "disabled" | "invalid")[];
}) {
  return (
    <>
      <span className="ds-statename">{x.title}</span>
      {cols.map((c) =>
        c === "default" || x.states.includes(c) ? (
          <div key={c} className="ds-statecell">
            <Live example={x} state={c} captions={false} />
          </div>
        ) : (
          <span key={c} className="ds-muted ds-statecell">
            —
          </span>
        ),
      )}
    </>
  );
}

function PropsTable({ name }: { name: string }) {
  const rows = PROP_TABLE[name];
  if (!rows) return null;
  return (
    <div className="ds-sub">
      <h3>
        <code>{name}</code>
      </h3>
      {rows.length === 0 ? (
        <p className="ds-muted">没有 props。</p>
      ) : (
        <div className="ds-tablewrap">
          <table className="ds-table">
            <thead>
              <tr>
                <th>prop</th>
                <th>类型</th>
                <th>缺省</th>
                <th>说明</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.name}>
                  <td>
                    <code>{p.name}</code>
                    {p.optional ? null : <span className="ds-req">必填</span>}
                  </td>
                  <td>
                    <code className="ds-type">{p.type}</code>
                  </td>
                  <td>{p.default ? isCodeLiteral(p.default) ? <code>{p.default}</code> : p.default : "—"}</td>
                  <td>{p.description || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function agentText(entry: Entry, doc: ComponentDoc): string {
  const use = entry.exports?.length
    ? `import { ${entry.exports.join(", ")} } from "${IMPORT_FROM}";\n（插件不用安装：宿主提供这个包。）`
    : `类名组件：直接写 ${entry.classes ?? ""}，样式由 Band Design 注入，不引包。`;
  return `# Band Design · ${doc.title}（${entry.name}）\n页面：${location.origin}${href(`/components/${doc.slug}`)}\n\n${use}\n\n${doc.markdown.replace(/^# .*\n/, "")}`;
}

export function ComponentPage({ entry, doc }: { entry: Entry; doc: ComponentDoc }) {
  useEffect(() => {
    document.title = `${doc.title} · Band Design`;
  }, [doc.title]);
  const bySlot = new Map<Slot, DocSection[]>();
  for (const s of doc.sections) {
    const slot = slotOf(s.title);
    bySlot.set(slot, [...(bySlot.get(slot) ?? []), s]);
  }
  // 预览台默认画着的：导语里的演示，和第一个示例的来源
  const first = doc.examples[0];
  const staged = new Set([
    ...doc.intro.map(keyOf).filter(Boolean),
    ...(first ? [first.kind === "demo" ? `d:${first.demo}` : `s:${first.set}`] : []),
  ]);
  const exports = entry.exports?.filter((n) => PROP_TABLE[n]) ?? [];
  const content: Partial<Record<Slot, ReactNode>> = {};
  for (const [slot] of SLOTS) {
    const secs = bySlot.get(slot) ?? [];
    const multi = secs.length > 1 || (slot === "variants" && secs.length > 0);
    const parts: ReactNode[] = [];
    if (slot === "states") parts.push(<LiveStates key="live" doc={doc} />);
    for (const s of secs)
      parts.push(
        <SectionView
          key={s.id}
          s={s}
          doc={doc}
          sub={multi || s.title !== SLOTS.find(([k]) => k === slot)?.[1]}
          staged={staged}
        />,
      );
    if (slot === "api") for (const n of exports) parts.push(<PropsTable key={n} name={n} />);
    if (slot === "api" && !entry.exports?.length && entry.classes)
      parts.unshift(
        <p key="classes" className="ds-muted">
          类名组件，没有 props：写 <code>{entry.classes}</code>
          ，变体与状态都是类名和原生属性，见上面「变体与构成」。
        </p>,
      );
    if (
      parts.length > 0 &&
      !(
        slot === "states" &&
        secs.length === 0 &&
        parts.length === 1 &&
        !doc.examples.some((x) => x.kind === "html" && x.states.length > 1)
      )
    )
      content[slot] = parts;
  }
  const toc = SLOTS.filter(([k]) => content[k]);
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: 只委托 md 代码块自带的复制按钮（本身是 button，键盘回车空格照样触发 click），不是给 article 加点击
    <article className="ds-article ds-detail" onClick={onMdCopy}>
      <header className="ds-pagehead">
        <p className="ds-crumb">
          <a href={href("/components")}>组件</a>
          <span aria-hidden="true"> / </span>
          {entry.group.zh}
        </p>
        <div className="ds-titlerow">
          <h1>{doc.title}</h1>
          {entry.name !== doc.title ? <code className="ds-en">{entry.name}</code> : null}
        </div>
        {doc.intro
          .filter((c) => c.kind === "html")
          .map((c, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 导语块按顺序固定
            <div key={i} className="ds-lede">
              <ChunkView chunk={c} doc={doc} />
            </div>
          ))}
        <div className="ds-headacts">
          <CopyButton text={agentText(entry, doc)} label="复制给 agent" />
          <a className="btn sm ghost" href={href(`/components/${doc.slug}.md`)}>
            md 原文
          </a>
        </div>
      </header>
      <Stage doc={doc} />
      <nav className="ds-slotnav" aria-label="本页">
        {toc.map(([k, zh]) => (
          <a key={k} href={`#slot-${k}`}>
            {zh}
          </a>
        ))}
      </nav>
      {toc.map(([k, zh]) => (
        <section key={k} className="ds-slot" aria-labelledby={`slot-${k}`}>
          <h2 id={`slot-${k}`}>{zh}</h2>
          {content[k]}
        </section>
      ))}
    </article>
  );
}
