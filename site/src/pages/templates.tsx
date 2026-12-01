/** 模板：用组件拼好的整页。结构照参考站的模板区：一张卡一个模板，点进去是整页预览加用了哪些组件。 */
import { useState } from "react";
import { BLOCKS, type Block, shotsOf } from "../blocks";
import { useTheme } from "../theme";
import { TemplateSketch } from "./template-sketch";
import { RULE_THUMBS } from "./rule-thumbs";
import { ANCHORS, CONTENT_PAGES } from "../content-pages";
import { ContentChunks } from "./content";
import { CopyButton } from "../copy";
import { Example } from "../example";
import { href } from "../routes";
import { FLOW_DEFAULT, LAYOUT_TEMPLATES, type LayoutTemplate } from "../templates";
import { agentMarkdown } from "../templates/agent-markdown";
import { SKELETON, SKELETON_DIR } from "../templates/skeleton";

const TEMPLATES = [
  {
    path: "/pages/settings",
    zh: "设置页",
    d: "一个对象的配置：分区导航、列表、详情、新增、危险操作",
    ready: true,
  },
  ...LAYOUT_TEMPLATES.map((t) => ({
    path: `/pages/${t.id}`,
    zh: `工坊 · ${t.zh}`,
    d: t.blurb,
    ready: true,
  })),
];

type TemplateCard = (typeof TEMPLATES)[number];

function TemplateThumb({ t }: { t: TemplateCard }) {
  const [theme] = useTheme();
  const layout = LAYOUT_TEMPLATES.find((x) => t.path === `/pages/${x.id}`);
  if (!t.ready) return null;
  if (layout) return <TemplateSketch t={layout} defaults={FLOW_DEFAULT} tags={false} />;
  // 设置页：真组件拼的示例，放在 iframe 里缩小（/preview/settings-list）。示例自带链接（分区导航、返回），
  // 放在 iframe 里就在另一份文档，卡片的链接里不会出现嵌套 <a>，也不靠 inert 挡交互
  return (
    <div className="ds-tplthumb-live">
      <iframe
        src={href(`/preview/settings-list?theme=${theme}`)}
        title="设置页示例缩略图"
        tabIndex={-1}
        aria-hidden="true"
        loading="lazy"
      />
    </div>
  );
}

function RuleCards({ group }: { group: string }) {
  const pages = CONTENT_PAGES.filter(
    (p) => p.section === "guide" && p.group === group && p.route !== "/pages/settings",
  );
  return (
    <div className="ds-cards">
      {pages.map((p) => {
        const Thumb = RULE_THUMBS[p.route];
        return (
          <a key={p.route} className="ds-card" href={href(p.route)}>
            <div className="ds-thumb" inert>
              {Thumb ? <Thumb /> : null}
            </div>
            <div className="ds-cardtext">
              <span className="ds-cardname">
                <b>{p.zh}</b>
              </span>
              <span className="ds-cardsum">{RULE_SUM[p.route] ?? ""}</span>
            </div>
          </a>
        );
      })}
    </div>
  );
}

const RULE_SUM: Record<string, string> = {
  "/pages/project": "项目页的每一块是什么、多宽、谁能换",
  "/pages/layouts": "flow、chat、board、产物页四种布局怎么选",
  "/pages/responsive": "1280 收侧栏、860 换单栏，宽度变了谁让位",
  "/pages/panels": "面板里的字号、行、卡片与五种状态",
  "/pages/viewers": "查看器的工具条、版本、锚点",
  "/pages/layers": "弹层、抽屉、对话框、Toast 的层级",
  "/pages/selection": "选中、悬停、键盘焦点各长什么样",
  "/pages/annotation": "一条意见从提出到确认解决",
  "/pages/checklist": "交付前逐条过一遍",
};

function TemplateCards({ pick }: { pick: (t: TemplateCard) => boolean }) {
  return (
    <div className="ds-cards">
      {TEMPLATES.filter(pick).map((t) => {
        const body = (
          <>
            <div className="ds-thumb ds-thumb-tpl" inert>
              <TemplateThumb t={t} />
            </div>
            <div className="ds-cardtext">
              <span className="ds-cardname">
                {t.ready ? (
                  <a className="ds-card-link" href={href(t.path)}>
                    {t.zh.replace(/^工坊 · /, "")}
                  </a>
                ) : (
                  <b>{t.zh}</b>
                )}
                {t.ready ? null : <span className="chip">待做</span>}
              </span>
              <span className="ds-cardsum">{t.d}</span>
            </div>
          </>
        );
        // 卡片是容器、链接拉满整卡：设置页的缩略图是真组件示例，自带链接，链接里不能再套链接
        return t.ready ? (
          <div key={t.zh} className="ds-card ds-card-stretch">
            {body}
          </div>
        ) : (
          <div key={t.zh} className="ds-card ds-card-soon">
            {body}
          </div>
        );
      })}
    </div>
  );
}

export function TemplatesOverview() {
  return (
    <article className="ds-article ds-wide">
      <header className="ds-overhead">
        <h1>页面</h1>
        <p className="ds-lede">
          先读原则，再选三种骨架之一；项目页怎么构成、拿哪个整页当起点、写插件时守哪些规矩，都在这一节。
        </p>
      </header>
      <section className="ds-group" aria-label="原则与骨架">
        <h2>原则与骨架</h2>
        <div className="ds-cards">
          <div className="ds-card ds-card-stretch">
            <div className="ds-thumb ds-thumb-seven" inert>
              {["作品是主角", "提意见永远在同一个地方", "一种颜色，一种含义", "最多一圈，远近分层"].map((t, i) => (
                <span key={t}>
                  <b>{i + 1}</b>
                  {t}
                </span>
              ))}
            </div>
            <div className="ds-cardtext">
              <span className="ds-cardname">
                <a className="ds-card-link" href={href("/pages/principles")}>
                  原则
                </a>
              </span>
              <span className="ds-cardsum">七条，每条分看起来、用起来与自查办法</span>
            </div>
          </div>
          <div className="ds-card ds-card-stretch">
            <div className="ds-thumb ds-thumb-skel" inert>
              <i className="c" />
              <i className="r" />
              <i className="w" />
            </div>
            <div className="ds-cardtext">
              <span className="ds-cardname">
                <a className="ds-card-link" href={href("/pages/skeletons")}>
                  三种骨架
                </a>
              </span>
              <span className="ds-cardsum">集合页、阅读页、工作台，四档宽度下怎么排、动作放哪</span>
            </div>
          </div>
        </div>
      </section>
      <section className="ds-group" aria-label="项目页">
        <h2>项目页</h2>
        <RuleCards group="项目页" />
      </section>
      {/* 旧地址 /templates（原模板总览）落到这里：锚点与 legacyRoutes 同取 ANCHORS */}
      <section id={ANCHORS.workshop} className="ds-group" aria-label="工坊整页">
        <h2>工坊整页</h2>
        <TemplateCards pick={(t) => t.zh.startsWith("工坊")} />
      </section>
      <section className="ds-group" aria-label="常用页面">
        <h2>常用页面</h2>
        <TemplateCards pick={(t) => !t.zh.startsWith("工坊")} />
      </section>
      <section className="ds-group" aria-label="写插件">
        <h2>写插件</h2>
        <RuleCards group="写插件" />
      </section>
    </article>
  );
}

/** 「页面」一节（视图并进模板）的侧栏：总览、项目页、工坊整页、常用页面、写插件。 */
export function TemplatesNav({ route }: { route: string }) {
  const link = (path: string, zh: string) => (
    <a key={path} href={href(path)} aria-current={route === path ? "page" : undefined}>
      {zh}
    </a>
  );
  const guide = (group: string) =>
    CONTENT_PAGES.filter((p) => p.section === "guide" && p.group === group && p.route !== "/pages/settings");
  return (
    <>
      <div className="ds-navgroup">{link("/pages", "总览")}</div>
      <div className="ds-navgroup">
        <span>原则与骨架</span>
        {link("/pages/principles", "原则")}
        {link("/pages/skeletons", "三种骨架")}
      </div>
      <div className="ds-navgroup">
        <span>项目页</span>
        {guide("项目页").map((p) => link(p.route, p.zh))}
      </div>
      <div className="ds-navgroup">
        <span>工坊整页</span>
        {LAYOUT_TEMPLATES.map((t) => link(`/pages/${t.id}`, t.zh))}
      </div>
      <div className="ds-navgroup">
        <span>常用页面</span>
        {link("/pages/settings", "设置页")}
      </div>
      <div className="ds-navgroup">
        <span>写插件</span>
        {guide("写插件").map((p) => link(p.route, p.zh))}
      </div>
    </>
  );
}

/** 每个工坊模板用到的锁定区块：意见卡跟右栏 threads 走，回合栏每页都有，版本在项目头，参数表单跟阶段走。 */
const LOCKED_OF: Record<LayoutTemplate["id"], readonly Block["id"][]> = {
  review: ["comment", "turn", "version"],
  chat: ["turn", "version"],
  staged: ["comment", "turn", "params"],
  storyboard: ["comment", "turn", "version"],
  "app-walk": ["comment", "turn", "version"],
};

function LockedBlocks({ t }: { t: LayoutTemplate }) {
  const [theme] = useTheme();
  const blocks = BLOCKS.filter((b) => LOCKED_OF[t.id].includes(b.id));
  return (
    <div className="ds-locked">
      {blocks.map((b) => (
        <section key={b.id} id={`locked-${b.id}`} aria-labelledby={`locked-${b.id}-h`}>
          <h3 id={`locked-${b.id}-h`}>{b.zh}</h3>
          <p className="ds-muted">{b.blurb}</p>
          <div className="ds-locked-states">
            {b.states.map((s) => {
              const shots = shotsOf(b.id, s.id);
              return (
                <figure key={s.id}>
                  <figcaption className="ds-state-label">
                    <b>{s.zh}</b>
                    <span>{s.note}</span>
                  </figcaption>
                  <div className="ds-blockframe">
                    <img
                      src={theme === "dark" ? shots.dark : shots.light}
                      alt={`${b.zh}：${s.zh}`}
                      loading="lazy"
                    />
                  </div>
                </figure>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

export function SettingsTemplate() {
  return (
    <article className="ds-article ds-wide">
      <p className="ds-crumb">
        <a href={href("/pages")}>页面</a> / 常用页面
      </p>
      <h1>设置页</h1>
      <p className="ds-lede">
        左边分区导航，右边页头加内容；内容只有列表、详情、新增三种形态。切到 390
        看手机宽度下的两页切换。
      </p>
      <Example
        title="列表"
        demo="settings-list"
        code={`<SettingsLayout navLabel="设置分区" title="设置" groups={groups} current="models" onNavigate={navigate}>
  <SettingsHead title="模型配置" desc="这里管什么，谁看得到。" action={<button className="btn primary">添加</button>} />
  <SettingsRows label="模型配置">
    {items.map((it) => <SettingsRow key={it.id} title={it.name} meta={it.meta} onOpen={() => open(it.id)} />)}
  </SettingsRows>
</SettingsLayout>`}
      />
      <Example
        title="详情"
        demo="settings-detail"
        code={`<SettingsLayout … back={{ label: "成员", href, page: "members" }}>
  <SettingsHead title="陈一" desc="编辑 · 11-02 加入" />
  <SettingsFacts items={facts} />
  <SettingsSection title="角色">…</SettingsSection>
  <SettingsDanger>
    <SettingsDangerRow title="移出项目" note="意见和批准记录保留。" action={<button className="btn danger">移出项目</button>} />
  </SettingsDanger>
</SettingsLayout>`}
      />
      <Example
        title="新增"
        note="占满内容区，保存后回列表，新行浅绿底停四拍。切到 390 看手机宽度。"
        demo="settings-new"
        code={`<SettingsLayout … back={{ label: "模型配置", href, page: "models" }}>
  <SettingsHead title="添加模型配置" desc="选服务商，填 key，当场验证。" />
  <SettingsForm label="添加模型配置" onSubmit={save}>
    <SettingsField label="key" required hint="到服务商的开放平台创建。">
      {(p) => <input {...p} className="field" type="password" />}
    </SettingsField>
    <SettingsActions>
      <button type="submit" className="btn primary">保存并验证</button>
    </SettingsActions>
  </SettingsForm>
</SettingsLayout>`}
      />
      {/* 原「视图 · 设置」的规则正文：同一份 md，示例上面已经带代码画过的不再画 */}
      <ContentChunks
        route="/pages/settings"
        skipDemos={["settings-list", "settings-detail", "settings-new"]}
      />
    </article>
  );
}

function CodeBlock({ title, code }: { title: string; code: string }) {
  return (
    <div className="ds-wf-code">
      <div className="ds-example-bar">
        <b>{title}</b>
        <CopyButton text={code} label="复制" />
      </div>
      <pre className="ds-code">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function LayoutTemplatePage({ t }: { t: LayoutTemplate }) {
  const [withSkeleton, setWithSkeleton] = useState(true);
  const all = agentMarkdown(t, SKELETON, SKELETON_DIR, withSkeleton);
  const byId = (id: LayoutTemplate["id"]) => LAYOUT_TEMPLATES.find((x) => x.id === id);
  return (
    <article className="ds-article ds-wide">
      <p className="ds-crumb">
        <a href={href("/pages")}>页面</a> / 工坊整页
      </p>
      <h1>{t.zh}</h1>
      <p className="ds-lede">
        {t.blurb}。
      </p>
      <div className="ds-headacts">
        <CopyButton text={all} label="复制给 agent" />
      </div>
      <h2>整页怎么摆</h2>
      <TemplateSketch t={t} defaults={FLOW_DEFAULT} />
      <ul className="ds-wf-notes">
        {t.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
      {/* 旧地址 /blocks 落到评审型的这一节：锚点与 legacyRoutes 同取 ANCHORS */}
      <h2 id={ANCHORS.lockedBlocks}>这一页里的锁定区块</h2>
      <p className="ds-muted">
        这几块由锁定插件画，插件作者不用自己拼，但要看懂每个状态，自己的面板引用时保持一致。
      </p>
      <LockedBlocks t={t} />
      <h2>复制给 agent</h2>
      <p className="ds-muted">
        <code>workshop.yaml</code> 的 <code>views</code> 段，加一个面板插件骨架（放进{" "}
        <code>{SKELETON_DIR}/</code>，取自平台自带的面板插件骨架模板）。 artifactTypes
        的键要换成你工坊里阶段 <code>produces</code> 的产物类型名。
      </p>
      <div className="ds-wf-copyarea">
        <CodeBlock title="workshop.yaml · views" code={t.views} />
        {SKELETON.map((f) => (
          <CodeBlock key={f.file} title={`${SKELETON_DIR}/${f.file}`} code={f.code} />
        ))}
      </div>
      <p>
        <label className="ds-wf-check">
          <input
            type="checkbox"
            checked={withSkeleton}
            onChange={(e) => setWithSkeleton(e.target.checked)}
          />
          页头的「复制给 agent」同时带上插件骨架（Markdown 分块，一个文件一块）
        </label>
      </p>
      <h2>何时选它</h2>
      <ul>
        {t.pick.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <h2>何时不选</h2>
      <ul>
        {t.skip.map((x) => {
          const to = x.to ? byId(x.to) : undefined;
          return (
            <li key={x.text}>
              {x.text}
              {to ? <a href={href(`/pages/${to.id}`)}>{to.zh}</a> : null}
            </li>
          );
        })}
      </ul>
    </article>
  );
}
