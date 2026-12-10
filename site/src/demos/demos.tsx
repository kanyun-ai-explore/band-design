/**
 * 设计站上的 React 示例：一个组件一个 demo，只演示由 props 决定画什么的那一层。
 *
 * 不读 ctx、不发请求。读 ctx 的组件（发送框、状态消息、审核中心、用量页）不在这里——它们演的是与宿主的状态机，
 * 不是外观，留在本地宿主（`band dev`）与原型里。加组件时在这里加一个 demo，页面上加一节。
 */
import {
  Accordion,
  ActionLedger,
  ActivityLog,
  type ActivityAgent,
  type ActivityEntry,
  AgentAvatar,
  AgentCard,
  AgentRun,
  type AgentRunTurn,
  AgentTrace,
  AppHeader,
  ApprovalInbox,
  type ApprovalInboxItem,
  AttachmentList,
  Avatar,
  AwaySummary,
  type AwaySummaryItem,
  BandMark,
  BarList,
  EditableText,
  FileIcon,
  ImagePreview,
  JsonTree,
  MemoryChip,
  SelectionBubble,
  Timer,
  ChangeSummary,
  type ChangeSummaryItem,
  Citation,
  type CitationSource,
  CodeBlock,
  CollectionPage,
  Combobox,
  type ComboboxItem,
  CommandBlock,
  ConnectionBanner,
  CopyButton,
  FileReference,
  type LedgerEntry,
  PromptSuggestions,
  PropertyList,
  SelectionBar,
  SourceList,
  StatGrid,
  StatTile,
  ToolCall,
  Composer,
  type ComposerModel,
  type ComposerModelValue,
  ConfirmDialog,
  DecisionCard,
  type DecisionOption,
  type DecisionResolved,
  type DiffChange,
  type DiffResolution,
  type Draft,
  emptyDraft,
  type ExternalDirectoryEntry,
  ExternalDocumentDetails,
  ExternalDocumentDialog,
  ExternalDocumentLogo,
  ExternalDocumentProgress,
  ExternalImportPanel,
  type ExternalImportSource,
  ExternalLocationPicker,
  FileCard,
  FolderCard,
  Dialog,
  ErrorNote,
  type FilterGroup,
  FilterMenu,
  type FilterSelection,
  Glyph,
  type GlyphKind,
  HoverCard,
  Icon,
  InfoNote,
  InlineDiff,
  ItemCard,
  ItemCardActions,
  ItemCardDetail,
  ItemCardList,
  LayoutSkeleton,
  LiveStatus,
  LogoLockup,
  Menu,
  type MenuEntry,
  type MessageReaction,
  ModelConfig,
  ModelConfigButton,
  ModelConfigPanel,
  type ModelConfigPreset,
  type ModelConfigStep,
  NoticeStack,
  type NoticeItem,
  PageHeadSkeleton,
  PaneHeader,
  Pending,
  type PersonDirectory,
  PersonPicker,
  type PickerPerson,
  PlaceholderSkeleton,
  type PlaceholderShape,
  PlanList,
  type PlanStage,
  Popover,
  ProjectCard,
  PromptInput,
  Reveal,
  SayMessage,
  type SayPart,
  SearchField,
  SegmentedControl,
  SettingsActions,
  SettingsChoices,
  SettingsDanger,
  SettingsDangerRow,
  SettingsDialog,
  SettingsEmpty,
  SettingsFacts,
  SettingsField,
  SettingsForm,
  type SettingsGroup,
  SettingsHead,
  SettingsLayout,
  SettingsLoading,
  SettingsLoadingRows,
  SettingsLoadingStatic,
  SettingsNoAccess,
  SettingsNotice,
  SettingsPicks,
  SettingsReadError,
  SettingsRow,
  SettingsRows,
  SettingsSaveState,
  SettingsSaved,
  SettingsSection,
  SettingsSingle,
  SettingsSwitch,
  Sheet,
  Skeleton,
  SkeletonLines,
  SkeletonListItem,
  SkeletonRegion,
  SlotPlaceholder,
  StageTrack,
  type StageTrackProps,
  StageWord,
  TagInput,
  ToastHost,
  Tooltip,
  TurnStrip,
  VersionPager,
  WaitGame,
  WorkshopEmblem,
  WorkshopIcon,
  dismissAllToasts,
  filterRows,
  memberOrder,
  Message,
  presetLayoutSnapshot,
  toast,
  AsyncState,
  type AsyncStatus,
  Blockquote,
  DisplayOptions,
  NumberField,
  Outline,
  OverflowList,
  Slider,
  Toggle,
  ToggleGroup,
  Tree,
  UsageForecast,
  Calendar,
  CommandPalette,
  DataTable,
  DateInput,
  DatePicker,
  DateTimeInput,
  EmptyValue,
  Listbox,
  NavMenu,
  Questionnaire,
  ScrollArea,
  TimeInput,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
} from "band-design";
import {
  Markdown,
  MarkdownInput,
  markdownPlainText,
  useMarkdownPreview,
} from "band-design";
// 与本文件手画的 Plus、Search 撞名，按页面上说的规矩给图标起别名
import {
  Check,
  Copy,
  FileCode2,
  FileText,
  FolderOpen,
  GitPullRequest,
  LayoutGrid,
  List,
  Plus as PlusIcon,
  Search as SearchIcon,
  SlidersHorizontal,
  Terminal,
  Trash2,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { type Root, createRoot } from "react-dom/client";

/** 夹具成员：形状和成员列表里的一项一样（`MemberView`），数据全是虚构的。 */
type Member = {
  actor: { kind: "human" | "agent"; id: string };
  displayName: string;
  roles: string[];
};

const PEOPLE: Member[] = [
  { actor: { kind: "human", id: "wang" }, displayName: "王敏", roles: ["owner"] },
  { actor: { kind: "human", id: "chen" }, displayName: "陈一", roles: ["maintainer"] },
  { actor: { kind: "human", id: "lin" }, displayName: "Lin", roles: ["member"] },
];

const AGENTS: Member[] = [
  { actor: { kind: "agent", id: "rondo" }, displayName: "Rondo", roles: ["agent"] },
  { actor: { kind: "agent", id: "builder" }, displayName: "建站助手", roles: ["agent"] },
  { actor: { kind: "agent", id: "media" }, displayName: "媒体助手", roles: ["agent"] },
];

/** 头像：人按成员顺序取底色；Agent 画符头或它自己的乐器。 */
function Avatars() {
  const order = memberOrder(PEOPLE);
  return (
    <div className="rd-stack">
      <div className="rd-row">
        {PEOPLE.map((m) => (
          <span className="rd-cell" key={m.actor.id}>
            <Avatar id={m.actor.id} name={m.displayName} size="md" order={order} decorative />
            <span className="rd-label">{m.displayName}</span>
          </span>
        ))}
      </div>
      <div className="rd-row">
        <Avatar id="wang" name="王敏" size="md" order={order} />
        <Avatar id="wang" name="王敏" size="sm" order={order} />
        <Avatar id="wang" name="王敏" size="xs" order={order} />
      </div>
      <div className="rd-row">
        {AGENTS.map((m) => (
          <span className="rd-cell" key={m.actor.id}>
            <AgentAvatar id={m.actor.id} members={AGENTS} size="md" decorative />
            <span className="rd-label">{m.displayName}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

const GLYPHS: { kind: GlyphKind; label: string; note: string }[] = [
  { kind: "working", label: "工作中", note: "电平条还在动" },
  { kind: "needs", label: "需要你", note: "确认、批准、回答 Agent" },
  { kind: "done", label: "有新结果", note: "交付了，你还没看" },
  { kind: "seen", label: "已看过", note: "交付了，也看过了" },
  { kind: "waiting", label: "待确认", note: "Agent 改完，等提意见的人确认" },
  { kind: "queued", label: "排队", note: "还没轮到" },
  { kind: "failed", label: "失败", note: "回合、构建或部署失败" },
];

/** 状态符号：一行最右边一个 16px 符号，含义由同一行的文字给出。 */
function Glyphs() {
  return (
    <div className="rd-stack">
      <div className="rd-list">
        {GLYPHS.map((g) => (
          <div className="rd-line" key={g.kind}>
            <span>
              {g.label}
              <span className="rd-note">{g.note}</span>
            </span>
            <Glyph kind={g.kind} />
          </div>
        ))}
        <div className="rd-line">
          <span>
            后台还有排着的回合
            <span className="rd-note">在任意符号上加 bg</span>
          </span>
          <Glyph kind="working" bg />
        </div>
      </div>
    </div>
  );
}

/** 提示与面板头：读失败一条形状、一句说明、面板标题在左、筛选在右。 */
function Notes() {
  const [failed, setFailed] = useState(true);
  return (
    <div className="rd-stack">
      {failed ? (
        <ErrorNote retry={() => setFailed(false)}>产物列表没取到：网络断了</ErrorNote>
      ) : (
        <InfoNote>已重新读到产物列表</InfoNote>
      )}
      <ErrorNote>没发出去：不是这个项目的成员</ErrorNote>
      <InfoNote>已经交给 Rondo 了</InfoNote>
      <div className="rd-pane">
        <PaneHeader title="产物">
          <button type="button" className="btn sm">
            全部版本
          </button>
        </PaneHeader>
        <div className="rd-pane-body">标题在左，筛选与按钮在右；两侧的间距由组件自己留。</div>
      </div>
    </div>
  );
}

/** ErrorNote：带「重试」的读失败、不带重试的操作失败、没有内容时什么也不画。 */
function ErrorNotes() {
  const [tries, setTries] = useState(0);
  return (
    <div className="rd-stack">
      <ErrorNote retry={() => setTries((n) => n + 1)}>产物列表没取到：网络断了</ErrorNote>
      <div className="rd-label">已点「重试」{tries} 次</div>
      <ErrorNote>没发出去：不是这个项目的成员</ErrorNote>
    </div>
  );
}

/** WorkshopEmblem：48 及以上是带流派名的完整版；更小退回乐器简版；认不出的退回标志。 */
function WorkshopEmblems() {
  return (
    <div className="rd-row">
      {(["genre:classical", "genre:jazz"] as const).map((icon) => (
        <span className="rd-cell" key={icon}>
          <WorkshopEmblem icon={icon} size={64} />
          <span className="rd-label">64</span>
        </span>
      ))}
      <span className="rd-cell">
        <WorkshopEmblem icon="genre:jazz" size={40} />
        <span className="rd-label">40</span>
      </span>
      <span className="rd-cell">
        <WorkshopEmblem icon="band:custom" size={48} />
        <span className="rd-label">认不出</span>
      </span>
    </div>
  );
}

/** 工坊 icon：小号只画乐器，48 及以上是带流派名的完整版；认不出的图标退回标志简版。 */
function Icons() {
  const genres = ["genre:classical", "genre:jazz", "genre:rock", "genre:electronic"];
  return (
    <div className="rd-stack">
      <div className="rd-row">
        {genres.map((icon) => (
          <span className="rd-cell" key={icon}>
            <WorkshopIcon icon={icon} size={20} tile />
            <span className="rd-label">{icon.slice("genre:".length)}</span>
          </span>
        ))}
        <span className="rd-cell">
          <WorkshopIcon icon="band:custom" size={20} tile />
          <span className="rd-label">认不出</span>
        </span>
      </div>
      <div className="rd-row">
        {genres.slice(0, 2).map((icon) => (
          <WorkshopEmblem key={icon} icon={icon} size={48} />
        ))}
        <WorkshopEmblem icon="band:custom" size={48} />
      </div>
    </div>
  );
}

/** 通用线构图标：Icon 包一个 lucide 图标，管尺寸、线宽与读屏；颜色跟着文字走。 */
function LineIcons() {
  return (
    <div className="rd-stack">
      <div className="rd-row">
        {([16, 20, 24] as const).map((size) => (
          <span className="rd-cell" key={size}>
            <Icon icon={SearchIcon} size={size} />
            <span className="rd-label">{size}</span>
          </span>
        ))}
      </div>
      <div className="rd-row">
        <button type="button" className="btn sm">
          <Icon icon={PlusIcon} />
          新建
        </button>
        <button type="button" className="btn sm">
          <Icon icon={Copy} />
          复制链接
        </button>
        <button type="button" className="iconbtn" aria-label="删除">
          <Icon icon={Trash2} />
        </button>
        <span style={{ color: "var(--ok)" }}>
          <Icon icon={Check} label="已保存" />
        </span>
      </div>
    </div>
  );
}

/** 标志：简版给头像位与图标，字标给页头，都是装饰性的，名字由旁边的文字给出。 */
function Marks() {
  return (
    <div className="rd-row">
      <BandMark size={20} />
      <BandMark size={32} />
      <span className="rd-lockup">
        <LogoLockup />
      </span>
    </div>
  );
}

// ─── 设置与表单（视图 · 设置、组件 · 表单）：数据全是虚构的 ─────────────────────────────

const noop = () => {};
const PERSONAL: SettingsGroup[] = [
  {
    group: "模型与凭据",
    sections: [
      { slug: "models", title: "模型配置", href: "#models", page: "models" },
      { slug: "net", title: "网络凭据", href: "#net", page: "net" },
    ],
  },
  {
    group: "账号与连接",
    sections: [
      { slug: "connections", title: "我的连接", href: "#connections", page: "connections" },
      { slug: "tokens", title: "平台 token", href: "#tokens", page: "tokens" },
    ],
  },
  {
    group: "通知",
    sections: [{ slug: "reminders", title: "提醒", href: "#reminders", page: "reminders" }],
  },
];
const PROJECT: SettingsGroup[] = [
  {
    group: "人",
    sections: [
      { slug: "members", title: "成员", href: "#members", page: "members" },
      { slug: "visibility", title: "谁能看", href: "#visibility", page: "visibility" },
    ],
  },
  {
    group: "协作",
    sections: [
      { slug: "approval", title: "批准", href: "#approval", page: "approval" },
      { slug: "notify", title: "通知渠道", href: "#notify", page: "notify" },
    ],
  },
  {
    group: "Agent",
    sections: [
      { slug: "models", title: "模型与凭据", href: "#pmodels", page: "pmodels" },
      { slug: "memory", title: "记忆", href: "#memory", page: "memory" },
    ],
  },
];

/** 设置外框占一块固定高度的舞台：滚动只在内容区。 */
function Frame({ children }: { children: ReactNode }) {
  return <div className="rd-settings">{children}</div>;
}

const tail = (t: string) => <code>····{t}</code>;

/** 骨架：个人设置 · 模型配置列表。 */
function SettingsList() {
  return (
    <Frame>
      <SettingsLayout
        navLabel="设置分区"
        title="设置"
        obj="只有你看得到这里"
        groups={PERSONAL}
        current="models"
        backMobile={{ label: "设置", href: "#settings", page: "index" }}
        onNavigate={noop}
      >
        <SettingsHead
          title="模型配置"
          desc="驱动 Claude Code 的主模型。key 保存后不再显示，只留末 4 位。"
          action={
            <button type="button" className="btn primary">
              添加模型配置
            </button>
          }
        />
        <SettingsRows label="模型配置">
          <SettingsRow
            title="网关日常"
            tags={<span className="chip">默认</span>}
            meta={[
              "模型网关",
              <span key="tail">末 4 位 {tail("a3f9")}</span>,
              "11-03 14:20 验证通过",
              "2 个项目在用",
            ]}
            onOpen={noop}
          />
          <SettingsRow
            title="备用"
            meta={[
              "DeepSeek",
              <span key="tail">末 4 位 {tail("c1d2")}</span>,
              "11-02 09:41 验证通过",
              "还没有项目在用",
            ]}
            actions={
              <button type="button" className="btn sm">
                设为默认
              </button>
            }
            onOpen={noop}
          />
          <SettingsRow
            title="直连"
            meta={["Anthropic API", <span key="tail">末 4 位 {tail("77e0")}</span>, "刚刚验证通过"]}
            isNew
            onOpen={noop}
          />
        </SettingsRows>
      </SettingsLayout>
    </Frame>
  );
}

/** 详情：项目设置 · 一位成员。 */
function SettingsDetail() {
  const order = memberOrder(PEOPLE);
  return (
    <Frame>
      <SettingsLayout
        navLabel="项目设置分区"
        title="项目设置"
        groups={PROJECT}
        current="members"
        back={{ label: "成员", href: "#members", page: "members" }}
        onNavigate={noop}
      >
        <SettingsHead title="陈一" desc="编辑 · 11-02 加入" />
        <SettingsFacts
          items={[
            { key: "角色", value: "编辑" },
            { key: "加入", value: "11-02，由王敏加入" },
            { key: "本月用量", value: "¥42.10，8 个回合" },
          ]}
        />
        <SettingsSection title="角色">
          <label className="choice">
            <input type="radio" className="radio" name="rd-role" defaultChecked />{" "}
            编辑：能提意见、批准、交给 AI
          </label>
          <label className="choice">
            <input type="radio" className="radio" name="rd-role" /> 只看：能看和评论
          </label>
        </SettingsSection>
        <SettingsSection title="同组的人">
          <SettingsRows label="同组的人">
            {PEOPLE.map((m) => (
              <SettingsRow
                key={m.actor.id}
                leading={
                  <Avatar id={m.actor.id} name={m.displayName} size="md" order={order} decorative />
                }
                title={m.displayName}
                meta={[m.roles[0] === "owner" ? "管理员" : "编辑"]}
                onOpen={noop}
              />
            ))}
          </SettingsRows>
        </SettingsSection>
        <SettingsDanger>
          <SettingsDangerRow
            title="移出项目"
            note="意见和批准记录保留，之后可以重新加回来。"
            action={
              <button type="button" className="btn danger">
                移出项目
              </button>
            }
          />
        </SettingsDanger>
      </SettingsLayout>
    </Frame>
  );
}

/** 新增：个人设置 · 添加模型配置（选了服务商之后那一步）。 */
function SettingsNew() {
  const [key, setKey] = useState("");
  return (
    <Frame>
      <SettingsLayout
        navLabel="设置分区"
        title="设置"
        obj="只有你看得到这里"
        groups={PERSONAL}
        current="models"
        back={{ label: "模型配置", href: "#models", page: "models" }}
        onNavigate={noop}
      >
        <SettingsHead title="添加模型配置" desc="选服务商，只填 key，当场验证。" />
        <SettingsForm label="添加模型配置">
          <InfoNote>DeepSeek · 端点、模型由预设定好</InfoNote>
          <SettingsField label="key" required hint="到服务商的开放平台创建，只收按量计费的 key。">
            {(p) => (
              <input
                {...p}
                className="field"
                type="password"
                placeholder="例如 sk- 开头的按量 key"
                value={key}
                onChange={(e) => setKey(e.target.value)}
              />
            )}
          </SettingsField>
          <SettingsField label="名称">
            {(p) => <input {...p} className="field" placeholder="留空就用：DeepSeek" />}
          </SettingsField>
          <SettingsActions>
            <button type="submit" className="btn primary" disabled={!key}>
              保存并验证
            </button>
            <SettingsSaveState missing={key ? undefined : "还差 key 没填"} />
          </SettingsActions>
        </SettingsForm>
      </SettingsLayout>
    </Frame>
  );
}

type ReadState = "load" | "empty" | "data" | "error" | "deny" | "off";
const READ_STATES: [ReadState, string][] = [
  ["load", "加载"],
  ["empty", "空"],
  ["data", "有数据"],
  ["error", "读失败"],
  ["deny", "没有权限"],
  ["off", "环境没开通"],
];

/** 读取四态加两种权限状态：页头照常画，变的只有内容区。 */
function SettingsStates() {
  const [state, setState] = useState<ReadState>("load");
  const add = (disabled = false) => (
    <button type="button" className="btn primary" disabled={disabled}>
      添加渠道
    </button>
  );
  const body: Record<ReadState, ReactNode> = {
    load: <SettingsLoading text="正在读取通知渠道…" />,
    empty: (
      <SettingsEmpty action={add()}>
        还没有通知渠道。加一个以后，有人要批准、回合结束时会发到这里。
      </SettingsEmpty>
    ),
    data: (
      <SettingsRows label="通知渠道">
        <SettingsRow title="产品组群" meta={["企业微信", "要批准、回合结束"]} onOpen={noop} />
        <SettingsRow title="陈一" meta={["邮件", "只发要批准"]} onOpen={noop} />
      </SettingsRows>
    ),
    error: <SettingsReadError retry={noop}>通知渠道没读出来：网络断了</SettingsReadError>,
    deny: (
      <SettingsNoAccess title="没有权限看通知渠道" action={{ label: "回到项目", onClick: noop }}>
        只有项目管理员能看和改。要加渠道请找王敏。
      </SettingsNoAccess>
    ),
    off: (
      <SettingsNoAccess title="这个环境没有开通通知">
        部署没有配置消息出口，通知渠道在这里用不了。
      </SettingsNoAccess>
    ),
  };
  const denied = state === "deny" || state === "off";
  return (
    <div className="rd-stack">
      {/* biome-ignore lint/a11y/useSemanticElements: Band Design 的 .seg 是按钮组，fieldset 会带上浏览器的框与 legend 排版 */}
      <div className="seg" role="group" aria-label="读取状态">
        {READ_STATES.map(([k, label]) => (
          <button type="button" key={k} aria-pressed={state === k} onClick={() => setState(k)}>
            {label}
          </button>
        ))}
      </div>
      <Frame>
        <SettingsLayout
          navLabel="项目设置分区"
          title="项目设置"
          groups={PROJECT}
          current="notify"
          onNavigate={noop}
        >
          {denied ? null : (
            <SettingsHead
              title="通知渠道"
              desc="有人要批准、回合结束时发到哪里。项目成员都看得到。"
              action={state === "data" ? add() : state === "load" ? add(true) : undefined}
            />
          )}
          {body[state]}
        </SettingsLayout>
      </Frame>
    </div>
  );
}

/** 字段行：必填、提示、出错、计数、只读。 */
function FormFields() {
  const [note, setNote] = useState("团队的配音账号，月底对账");
  return (
    <SettingsForm label="字段行">
      <SettingsField label="渠道地址" required hint="企业微信群机器人的 webhook 地址。">
        {(p) => <input {...p} className="field" placeholder="例如 https://hooks.example.com/…" />}
      </SettingsField>
      <SettingsField label="生效域名" required error="只写域名，不带 https:// 和路径">
        {(p) => <input {...p} className="field" defaultValue="https://api.example.com/v1" />}
      </SettingsField>
      <SettingsField label="备注" count={`${note.length} / 200`} over={note.length > 200}>
        {(p) => (
          <textarea
            {...p}
            className="field"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        )}
      </SettingsField>
      <SettingsField label="端点" hint="由预设定好。">
        {(p) => <input {...p} className="field" readOnly value="api.example.com/anthropic" />}
      </SettingsField>
      <SettingsActions>
        <button type="submit" className="btn primary" disabled>
          保存
        </button>
        <SettingsSaveState missing="还差渠道地址没填" />
      </SettingsActions>
    </SettingsForm>
  );
}

/** 三档保存反馈都能点：第一下演示失败，第二下成功。 */
function FormSave() {
  const [on, setOn] = useState(false);
  const [lock, setLock] = useState(false);
  const [t1, setT1] = useState<"" | "saved" | "failed">("");
  const [n1, setN1] = useState(0);
  const [name, setName] = useState("春季海报");
  const [t2, setT2] = useState<"" | "saving" | "saved" | "failed">("");
  const [n2, setN2] = useState(0);
  const [t3, setT3] = useState<"" | "checking" | "ok" | "failed">("");
  const [n3, setN3] = useState(0);
  useEffect(() => {
    if (t1 !== "saved" && t2 !== "saved") return;
    const timer = setTimeout(() => {
      setT1((v) => (v === "saved" ? "" : v));
      setT2((v) => (v === "saved" ? "" : v));
    }, 2000);
    return () => clearTimeout(timer);
  }, [t1, t2]);
  return (
    <div className="rd-stack rd-form">
      <SettingsSection title="即改即存">
        <SettingsActions>
          <label className="choice">
            <input
              type="checkbox"
              role="switch"
              className="switch"
              checked={on}
              aria-checked={on}
              disabled={lock}
              onChange={(e) => {
                const next = e.target.checked;
                setOn(next);
                setLock(true);
                setTimeout(() => {
                  setLock(false);
                  if (n1 % 2 === 0) {
                    setOn(!next);
                    setT1("failed");
                  } else setT1("saved");
                  setN1((n) => n + 1);
                }, 600);
              }}
            />
            回合结束时提醒我
          </label>
          {t1 === "saved" ? <SettingsSaveState saved /> : null}
        </SettingsActions>
        {t1 === "failed" ? (
          <SettingsSaveState failed="没保存：网络断了，开关回到了原来的位置" />
        ) : null}
      </SettingsSection>
      <SettingsSection title="点保存">
        <SettingsForm
          label="点保存"
          onSubmit={() => {
            setT2("saving");
            setTimeout(() => {
              setT2(n2 % 2 === 0 ? "failed" : "saved");
              setN2((n) => n + 1);
            }, 800);
          }}
        >
          <SettingsField label="项目名">
            {(p) => (
              <input
                {...p}
                className="field"
                value={name}
                disabled={t2 === "saving"}
                onChange={(e) => setName(e.target.value)}
              />
            )}
          </SettingsField>
          <SettingsActions>
            <button type="submit" className="btn primary" disabled={t2 === "saving"}>
              {t2 === "saving" ? "正在保存…" : "保存"}
            </button>
            <SettingsSaveState
              saved={t2 === "saved"}
              failed={t2 === "failed" ? "没保存：同名的项目已经有了" : undefined}
            />
          </SettingsActions>
        </SettingsForm>
      </SettingsSection>
      <SettingsSection title="校验后保存">
        <SettingsForm
          label="校验后保存"
          onSubmit={() => {
            setT3("checking");
            setTimeout(() => {
              setT3(n3 % 2 === 0 ? "failed" : "ok");
              setN3((n) => n + 1);
            }, 1000);
          }}
        >
          <SettingsField label="key" required>
            {(p) => <input {...p} className="field" type="password" defaultValue="sk-demo-0000" />}
          </SettingsField>
          <SettingsActions>
            <button type="submit" className="btn primary" disabled={t3 === "checking"}>
              {t3 === "checking" ? "正在验证…" : "保存并验证"}
            </button>
            <SettingsSaveState
              saving={
                t3 === "checking"
                  ? "正在用这个 key 向服务商发一次请求"
                  : t3 === "ok"
                    ? "已验证，回到列表时新行浅绿底"
                    : undefined
              }
              failed={
                t3 === "failed"
                  ? "没保存：服务商没有接受这个 key。检查 key 是否完整、有没有被作废，改好后再点「保存并验证」。"
                  : undefined
              }
            />
          </SettingsActions>
        </SettingsForm>
      </SettingsSection>
    </div>
  );
}

/** 离开确认与危险操作确认。 */
function FormDialogs() {
  const [open, setOpen] = useState<"" | "leave" | "danger">("");
  const close = () => setOpen("");
  return (
    <div className="rd-row">
      <button type="button" className="btn" onClick={() => setOpen("leave")}>
        离开这一页（有没保存的内容）
      </button>
      <button type="button" className="btn danger" onClick={() => setOpen("danger")}>
        移出成员
      </button>
      {open === "leave" ? (
        <SettingsDialog
          title="放弃没保存的内容？"
          onClose={close}
          actions={
            <>
              <button type="button" className="btn" onClick={close}>
                继续填写
              </button>
              <button type="button" className="btn primary" onClick={close}>
                放弃并离开
              </button>
            </>
          }
        >
          <p>这一页填的内容还没保存，离开后不会留在这里，也不会存在浏览器里。</p>
        </SettingsDialog>
      ) : null}
      {open === "danger" ? (
        <SettingsDialog
          title="把陈一移出项目？"
          onClose={close}
          actions={
            <>
              <button type="button" className="btn" onClick={close}>
                取消
              </button>
              <button type="button" className="btn danger" onClick={close}>
                移出项目
              </button>
            </>
          }
        >
          <p>陈一不能再打开这个项目，提过的意见和批准记录保留。之后可以重新加回来。</p>
        </SettingsDialog>
      ) : null}
    </div>
  );
}

/** 输入类控件的夹具：成员与产物，全是虚构的。 */
const PICK_ITEMS: ComboboxItem[] = [
  { value: "wang", label: "王敏", group: "成员", meta: "设计" },
  { value: "chen", label: "陈一", group: "成员", meta: "研发", keywords: "chenyi" },
  { value: "lin", label: "Lin", group: "成员", meta: "运营" },
  { value: "zhou", label: "周岚", group: "成员", meta: "设计" },
  { value: "poster", label: "春季海报", group: "产物", meta: "图片" },
  { value: "landing", label: "活动落地页", group: "产物", meta: "网页" },
  { value: "intro", label: "产品介绍片", group: "产物", meta: "视频" },
];

/** 可搜索的多选与单选；多选里查询没命中时可以新建。 */
function Comboboxes() {
  const [many, setMany] = useState<readonly string[]>(["wang"]);
  const [one, setOne] = useState<readonly string[]>([]);
  const [items, setItems] = useState<ComboboxItem[]>(PICK_ITEMS);
  const [tags, setTags] = useState<readonly string[]>([]);
  const [remote, setRemote] = useState<readonly string[]>([]);
  const [fetching, setFetching] = useState<"ok" | "loading" | "error">("loading");
  return (
    <div className="rd-stack rd-wide rd-combos">
      <div>
        <div className="rd-label">多选：评审人和产物（试试搜「研发」或「chenyi」）</div>
        <Combobox
          label="评审对象"
          items={items}
          value={many}
          onChange={setMany}
          multiple
          placeholder="搜成员或产物"
        />
      </div>
      <div>
        <div className="rd-label">单选：选中即关</div>
        <Combobox label="负责人" items={PICK_ITEMS.slice(0, 4)} value={one} onChange={setOne} />
      </div>
      <div>
        <div className="rd-label">可新建：查询没有同名项时多一行「新建」</div>
        <Combobox
          label="标签"
          items={items.filter((i) => i.group === "产物")}
          value={tags}
          onChange={setTags}
          multiple
          onCreate={(name) => {
            setItems((prev) => [...prev, { value: name, label: name, group: "产物" }]);
            setTags((prev) => [...prev, name]);
          }}
        />
      </div>
      <div>
        <div className="rd-label">
          边搜边取：加载中、失败时已有候选照常列着（候选由调用方给，控件只画状态）
        </div>
        <div className="rd-stack">
          {/* biome-ignore lint/a11y/useSemanticElements: Band Design 的 .seg 是按钮组，fieldset 会带上浏览器的框与 legend 排版 */}
          <div className="seg" role="group" aria-label="取候选的状态">
            {(
              [
                ["ok", "已取到"],
                ["loading", "加载中"],
                ["error", "失败"],
              ] as const
            ).map(([k, text]) => (
              <button
                type="button"
                key={k}
                aria-pressed={fetching === k}
                onClick={() => setFetching(k)}
              >
                {text}
              </button>
            ))}
          </div>
          <Combobox
            label="远程成员"
            items={PICK_ITEMS.slice(0, 4)}
            value={remote}
            onChange={setRemote}
            multiple
            loading={fetching === "loading"}
            error={fetching === "error" ? "读取成员失败，请稍后再搜" : undefined}
            placeholder="点开看状态"
          />
        </div>
      </div>
    </div>
  );
}

/** 数组值：回车或逗号确认一个，粘贴拆开，重复跳过。 */
function TagInputs() {
  const [tags, setTags] = useState<readonly string[]>(["五年级", "分数"]);
  return (
    <div className="rd-stack rd-wide">
      <TagInput
        label="适用标签"
        value={tags}
        onChange={setTags}
        placeholder="输入后回车"
        hint="粘贴「五年级, 分数」会拆成两个，重复的会跳过。"
      />
      <TagInput label="没有说明与初始值" value={[]} onChange={() => {}} disabled />
    </div>
  );
}

/** 演示用的虚构组织：两个部门，几个人。 */
const PP_PEOPLE: readonly PickerPerson[] = [
  { id: "lin.he", name: "林禾", path: "产品部 / 设计组", chain: "1/2/4" },
  { id: "zhou.ye", name: "周野", path: "产品部 / 设计组", chain: "1/2/4" },
  { id: "tang.mo", name: "唐墨", path: "产品部 / 研究组", chain: "1/2/5" },
  { id: "shen.yu", name: "沈宇", path: "工程部", chain: "1/3" },
];
const PP_ORGS = [
  { id: "2", name: "产品部", chain: "1/2", count: 3 },
  { id: "3", name: "工程部", chain: "1/3", count: 1 },
];
const ppPage = (q: string) => ({
  orgs: PP_ORGS.filter((o) => o.name.includes(q)),
  people: PP_PEOPLE.filter((p) => p.name.includes(q) || p.id.includes(q)),
});
const PP_DIRECTORY: PersonDirectory = {
  search: async (q) => ppPage(q.trim()),
  browse: async (orgId) =>
    orgId === null
      ? { orgs: PP_ORGS, people: [] }
      : { orgs: [], people: PP_PEOPLE.filter((p) => p.chain?.split("/").includes(orgId)) },
  members: async (orgId) => {
    const people = PP_PEOPLE.filter((p) => p.chain?.split("/").includes(orgId));
    return { people, total: people.length };
  },
};

/** 人员选择器：已选名单（可移出）加搜人、按部门进入的加人框；数据只经目录口子来。 */
function PersonPickers() {
  const [value, setValue] = useState<readonly PickerPerson[]>([PP_PEOPLE[0] as PickerPerson]);
  return (
    <div className="rd-stack rd-wide">
      <PersonPicker
        label="添加成员"
        directory={PP_DIRECTORY}
        value={value}
        onChange={setValue}
        max={20}
        locked={{ "lin.he": "创建人" }}
        confirmRemove
        placeholder="搜姓名或 ldap，或按部门选"
      />
      <PersonPicker
        label="只读名单"
        directory={PP_DIRECTORY}
        value={PP_PEOPLE.slice(1, 3)}
        onChange={() => {}}
        readOnly
      />
    </div>
  );
}

/** 发送框：受控草稿，发出去只记一行，不接宿主。 */
function Composers() {
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [last, setLast] = useState("");
  const [reply, setReply] = useState<Draft>(emptyDraft());
  return (
    <div className="rd-stack rd-wide">
      <Composer
        variant="prompt"
        label="需求"
        placeholder="说说要做什么，@ 成员，# 引用产物"
        draft={draft}
        onDraft={setDraft}
        onSubmit={(d) => {
          setLast(d.text);
          setDraft(emptyDraft());
        }}
        hint="Enter 发送，Shift+Enter 换行"
      />
      {last ? <p className="ds-muted">刚发出：{last}</p> : null}
      <Composer
        variant="reply"
        label="回复"
        placeholder="回复这条意见"
        submitText="回复"
        draft={reply}
        onDraft={setReply}
        onSubmit={() => setReply(emptyDraft())}
      />
      <Composer
        variant="comment"
        label="评论"
        draft={emptyDraft()}
        onDraft={() => {}}
        onSubmit={() => {}}
        disabledReason="你在这个项目里不能提意见，只能查看。"
      />
    </div>
  );
}

const FILTER_GROUPS: FilterGroup[] = [
  {
    key: "type",
    label: "类型",
    options: [
      { value: "web", label: "网页" },
      { value: "image", label: "图片" },
      { value: "video", label: "视频" },
    ],
  },
  {
    key: "status",
    label: "状态",
    options: [
      { value: "review", label: "待评审" },
      { value: "approved", label: "已批准" },
    ],
  },
];

const FILTER_ROWS = [
  { name: "活动落地页", type: "web", status: "review" },
  { name: "春季海报", type: "image", status: "approved" },
  { name: "产品介绍片", type: "video", status: "review" },
  { name: "海报 B 版", type: "image", status: "review" },
  { name: "官网首页", type: "web", status: "approved" },
];

/** 分组筛选：组内「或」、组间「且」，计数按其他分组的已选算。 */
function FilterMenus() {
  const [sel, setSel] = useState<FilterSelection>({ type: ["image"] });
  const shown = filterRows(FILTER_ROWS, FILTER_GROUPS, sel);
  return (
    <div className="rd-stack rd-wide">
      <FilterMenu groups={FILTER_GROUPS} rows={FILTER_ROWS} value={sel} onChange={setSel} />
      <ul className="rd-list rd-results" aria-live="polite">
        {shown.map((r) => (
          <li key={r.name} className="rd-line">
            <span>{r.name}</span>
          </li>
        ))}
        {shown.length === 0 ? <li className="rd-note">没有符合条件的产物</li> : null}
      </ul>
    </div>
  );
}

/** Toast：三种，动作与成功回执自动收起。舞台里不是整页浮层，把容器放回文档流。 */
function Toasts() {
  useEffect(() => () => dismissAllToasts(), []);
  return (
    <div className="rd-stack rd-toast">
      <div className="rd-row">
        <button type="button" className="btn" onClick={() => toast({ text: "已复制链接" })}>
          成功
        </button>
        <button
          type="button"
          className="btn"
          onClick={() =>
            toast({
              kind: "bad",
              text: "没能收藏",
              detail: "你可能已经没有这个项目的权限",
              action: { label: "重试", onClick: () => toast({ text: "已收藏" }) },
            })
          }
        >
          失败（带重试）
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            const id = toast({ kind: "busy", text: "正在导出…" });
            setTimeout(() => toast({ id, text: "已导出 3 个文件" }), 1500);
          }}
        >
          进行中 → 成功
        </button>
      </div>
      <ToastHost />
    </div>
  );
}

/** 演示里用的小图标：只画形状，名字由提示或 aria-label 给。 */
function Dot3() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="3.5" cy="8" r="1.3" fill="currentColor" />
      <circle cx="8" cy="8" r="1.3" fill="currentColor" />
      <circle cx="12.5" cy="8" r="1.3" fill="currentColor" />
    </svg>
  );
}
function Plus() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path
        d="M8 3v10M3 8h10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
function Search() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="7" cy="7" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10.2 10.2L13 13"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Tooltip：图标按钮、带字的按钮、带快捷键各一个，外加「同一个按钮既有提示又弹菜单」。悬停停一会儿或 Tab 过去就出现。 */
function Tooltips() {
  const [picked, setPicked] = useState("（还没选）");
  return (
    <div className="rd-stack rd-tips">
      <div className="rd-row">
        <Tooltip label="新建项目">
          <button type="button" className="iconbtn">
            <Plus />
          </button>
        </Tooltip>
        <Tooltip label="按住 Shift 可多选" side="bottom">
          <button type="button" className="btn">
            选择
          </button>
        </Tooltip>
        <Tooltip label="搜索" shortcut="⌘K" side="right">
          <button type="button" className="iconbtn">
            <Search />
          </button>
        </Tooltip>
        <Menu
          label="项目操作"
          trigger={
            <Tooltip label="更多操作">
              <button type="button" className="iconbtn">
                <Dot3 />
              </button>
            </Tooltip>
          }
          items={[
            { id: "rename", label: "重命名", onSelect: () => setPicked("重命名") },
            { id: "copy", label: "复制链接", onSelect: () => setPicked("复制链接") },
          ]}
        />
      </div>
      <span className="rd-note" aria-live="polite">
        最右一个按钮同时有提示和菜单。刚选了：{picked}
      </span>
    </div>
  );
}

/** Menu：普通项、危险项、勾选项、分组、分隔线；选了什么写在旁边。 */
function Menus() {
  const [last, setLast] = useState("（还没选）");
  const [notes, setNotes] = useState(true);
  const [resolved, setResolved] = useState(false);
  const say = (t: string) => () => setLast(t);
  const items: MenuEntry[] = [
    { id: "rename", label: "重命名", onSelect: say("重命名") },
    { id: "copy", label: "复制链接", shortcut: "⌘L", onSelect: say("复制链接") },
    { id: "export", label: "导出", hint: "含全部版本", onSelect: say("导出") },
    { kind: "separator" },
    {
      kind: "group",
      label: "显示",
      items: [
        {
          kind: "check",
          id: "notes",
          label: "显示批注",
          checked: notes,
          onCheckedChange: (next) => {
            setNotes(next);
            setLast(`显示批注：${next ? "开" : "关"}`);
          },
        },
        {
          kind: "check",
          id: "resolved",
          label: "显示已解决",
          checked: resolved,
          onCheckedChange: (next) => {
            setResolved(next);
            setLast(`显示已解决：${next ? "开" : "关"}`);
          },
        },
      ],
    },
    { kind: "separator" },
    { id: "archive", label: "归档", disabled: true, onSelect: say("归档") },
    { id: "delete", label: "删除", danger: true, onSelect: say("删除") },
  ];
  return (
    <div className="rd-stack">
      <div className="rd-row">
        <Menu
          label="项目操作"
          trigger={
            <button type="button" className="btn">
              项目操作
            </button>
          }
          items={items}
        />
        <Menu
          label="更多"
          align="end"
          trigger={
            <button type="button" className="iconbtn" aria-label="更多">
              <Dot3 />
            </button>
          }
          items={items.slice(0, 3)}
        />
        <span className="rd-note" aria-live="polite">
          刚选了：{last}
        </span>
      </div>
    </div>
  );
}

/** AgentTrace 的夹具（数据全是虚构的）：名字解析、阶段名与门禁也一并给出。 */
const TRACE_AT = "2026-11-15T10:04:00.000Z";
const traceOpts = {
  elapsed: 96_000,
  name: (id: string) => (id === "rondo" ? "Rondo" : id === "lin" ? "Lin" : id),
  stageName: (id: string) => ({ draft: "草稿", review: "评审" })[id] ?? id,
};

/** 回合轨迹的四种状态：做完（等门禁）、进行中（带步骤与流水）、失败（可重试）、进行中没步骤（流水就是轨迹）。 */
function AgentTraces() {
  return (
    <div className="rd-stack rd-wide rd-traces">
      <div>
        <div className="rd-label">进行中：步骤、流水、在做什么与已用</div>
        <AgentTrace
          turn={{
            current: {
              changeRequestId: "cr-1",
              number: 10,
              agent: "rondo",
              threadIds: [],
              summary: "把开场改一版",
              steps: ["读意见", "改主视觉", "构建"],
              step: 1,
              log: ["在读 #1 · 意见", "在改 kv/night/title.svg"],
              activity: {
                note: "标题字重加到 700",
                action: "在改 kv/night/title.svg",
                at: TRACE_AT,
              },
              startedAt: TRACE_AT,
              usualMs: 40_000,
            },
            last: null,
            queue: [],
          }}
          {...traceOpts}
        />
      </div>
      <div>
        <div className="rd-label">做完：已交付，还在等「评审」这道门禁批准</div>
        <AgentTrace
          turn={{
            current: null,
            last: {
              number: 8,
              summary: "交付 v8",
              at: TRACE_AT,
              outcome: "delivered",
              totalMs: 192_000,
            },
            queue: [],
          }}
          {...traceOpts}
          gate="review"
        />
      </div>
      <div>
        <div className="rd-label">失败：红点写原因，指去输入框上方那一行重试</div>
        <AgentTrace
          turn={{
            current: null,
            last: {
              number: 7,
              summary: "字体缺失，没导出来",
              at: TRACE_AT,
              outcome: "failed",
              reason: "字体缺失，没导出来",
              retryStage: "draft",
              totalMs: 40_000,
            },
            queue: [],
          }}
          {...traceOpts}
        />
      </div>
      <div>
        <div className="rd-label">进行中、宿主没给步骤：流水本身就是轨迹</div>
        <AgentTrace
          turn={{
            current: {
              changeRequestId: "cr-2",
              number: 11,
              agent: "rondo",
              threadIds: [],
              summary: "改落地页文案",
              steps: [],
              step: 0,
              log: ["在读需求", "在改 index.html", "在跑构建"],
              startedAt: TRACE_AT,
            },
            last: null,
            queue: [],
          }}
          {...traceOpts}
        />
      </div>
    </div>
  );
}

/** Dialog：表单弹窗（里面能弹 toast）与带进行中状态的 ConfirmDialog。确认后由调用方关。 */
function Dialogs() {
  useEffect(() => () => dismissAllToasts(), []);
  const [form, setForm] = useState(false);
  const [name, setName] = useState("周报");
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const remove = () => {
    setBusy(true);
    // 演示：模拟一次要等 1.5 秒的请求；真的请求失败时留在这里重试，不关
    setTimeout(() => {
      setBusy(false);
      setAsk(false);
      toast({ text: "已删除「周报」" });
    }, 1500);
  };
  return (
    <div className="rd-stack rd-toast">
      <div className="rd-row">
        <button type="button" className="btn" onClick={() => setForm(true)}>
          重命名工坊…
        </button>
        <button type="button" className="btn" onClick={() => setAsk(true)}>
          删除工坊…
        </button>
      </div>
      <Dialog
        open={form}
        onOpenChange={setForm}
        title="重命名工坊"
        description="新名字会显示在所有项目里"
        actions={
          <>
            <button
              type="button"
              className="btn ghost"
              onClick={() => toast({ text: "草稿已保存", detail: "弹窗开着，这条画在它上面" })}
            >
              存为草稿
            </button>
            <button type="button" className="btn primary" onClick={() => setForm(false)}>
              保存
            </button>
          </>
        }
      >
        <input
          className="field"
          aria-label="工坊名称"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Dialog>
      <ConfirmDialog
        open={ask}
        onOpenChange={setAsk}
        title="删除「周报」工坊？"
        consequence="工坊里的 3 个项目会一起删掉，删除后找不回来。"
        confirmLabel={busy ? "删除中…" : "删除工坊"}
        danger
        busy={busy}
        onConfirm={remove}
      />
      <ToastHost />
    </div>
  );
}

/**
 * AgentRun：只演示由 props 决定画什么的一层。不放 `startedAt`：「已用」按页面时钟走，截图门禁里每次读数不同；
 * 走表与长回合提示由行为用例（`agent-run.behavior.test.tsx`）覆盖。
 */
const RUN_MEMBERS = [
  { actor: { kind: "human" as const, id: "u1" }, displayName: "王敏", roles: ["editor"] },
];
const RUN_BASE: AgentRunTurn = {
  changeRequestId: "demo",
  agent: "rondo",
  summary: "处理意见 #4",
  activity: { note: "标题字号调大一号，再核对一遍封面。", action: "在改 index.html" },
  steps: [],
  step: 0,
};

function AgentRuns() {
  return (
    <div style={{ display: "grid", gap: 20, maxWidth: 480 }}>
      <AgentRun turn={RUN_BASE} members={RUN_MEMBERS} context="改「讲义」 · 回合 #3" />
      <AgentRun
        turn={{ ...RUN_BASE, steps: ["读素材", "改页面", "核对封面", "交付"], step: 2 }}
        members={RUN_MEMBERS}
        stop={
          <button type="button" className="btn sm">
            停止
          </button>
        }
      />
      <AgentRun
        turn={{ ...RUN_BASE, stopping: { by: "u1" } }}
        members={RUN_MEMBERS}
        stop={
          <button type="button" className="btn sm">
            停止
          </button>
        }
      />
      <AgentRun
        turn={{ ...RUN_BASE, activity: undefined }}
        members={RUN_MEMBERS}
        context="回合 #4"
      />
    </div>
  );
}

/** Markdown 显示：两种疏密，加一块「被挡掉的」——原始 HTML、非 http(s) 链接、图片，都只留字。 */
const MD_COMMENT =
  "收到。**两处要改**：\n\n1. 标题换成「春季上新」\n2. 按钮文字改成 `立即查看`\n\n参考 [品牌规范](https://example.com/brand)。";
const MD_DOCUMENT =
  "## 发布说明\n\n这一版把评论和对话的正文统一成同一套显示。\n\n- 支持列表、引用、表格和代码\n- 链接只认 http(s)\n\n> 回车换行与否由 `breaks` 决定\n\n| 项 | 说明 |\n|---|---|\n| 标题 | 降两级排版 |";
const MD_BLOCKED =
  "<script>alert(1)</script>\n\n[点这里](javascript:alert(1)) 与 [邮件](mailto:a@example.com)，图片 ![封面图](https://example.com/cover.png) 只留替代文字。";

function MarkdownDisplays() {
  return (
    <div className="rd-stack rd-wide">
      <div className="rd-md">
        <span className="rd-label">comment（评论、对话；回车换行）</span>
        <Markdown text={MD_COMMENT} breaks />
      </div>
      <div className="rd-md">
        <span className="rd-label">document（说明、记忆）</span>
        <Markdown text={MD_DOCUMENT} density="document" />
      </div>
      <div className="rd-md">
        <span className="rd-label">被挡掉的：HTML、非 http(s) 链接、图片</span>
        <Markdown text={MD_BLOCKED} />
      </div>
      <p className="rd-note">摘要：{markdownPlainText(MD_COMMENT)}</p>
    </div>
  );
}

/** Markdown 输入框：boxed 与 fill 两种外观，另有禁用、只读与校验未过。 */
function MarkdownInputs() {
  const [a, setA] = useState(
    "# 标题\n\n- 写的时候看到的\n- 就是发出去显示的\n\n点「预览」或按 ⌘⇧P 看看。",
  );
  const [b, setB] = useState("");
  return (
    <div className="rd-stack rd-wide">
      <MarkdownInput label="发布说明" value={a} onChange={setA} placeholder="支持 Markdown" />
      <MarkdownInput
        label="修改说明"
        appearance="fill"
        value={b}
        onChange={setB}
        placeholder="fill：卡片与对话框里的表单"
        minRows={3}
      />
      <MarkdownInput
        label="禁用"
        value="不能改，也不能切"
        onChange={() => {}}
        disabled
        minRows={2}
      />
      <MarkdownInput
        label="只读"
        value="只读：能切到预览，**不能改**"
        onChange={() => {}}
        readOnly
        minRows={2}
      />
      <MarkdownInput
        label="校验未过"
        value=""
        onChange={() => {}}
        invalid
        placeholder="必填"
        minRows={2}
      />
    </div>
  );
}

/** 自带输入框的宿主（评论框）用 useMarkdownPreview：一颗按钮在发送键左边，预览区叠在文本框上。 */
function MarkdownHost() {
  const [text, setText] = useState("先看这条：\n每行一句，回车就是换行。");
  const area = useRef<HTMLTextAreaElement>(null);
  const preview = useMarkdownPreview({ value: text, breaks: true, inputRef: area });
  return (
    <div className="rd-stack rd-wide">
      <div className="rd-md-box field-host" onKeyDown={preview.onKeyDown}>
        <div {...preview.stackProps}>
          <textarea
            ref={area}
            className="field bare"
            aria-label="评论"
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {preview.preview}
        </div>
        <div className="rd-row rd-md-bar">
          <button {...preview.toggleProps} />
          <button
            type="button"
            className="btn sm primary"
            onClick={() => {
              setText("");
              preview.setPreviewing(false);
            }}
          >
            发送
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * 消息附件的演示缩略图：一张「步骤 3 截图」样子的小图（窗口条、标题、两行字、主按钮），颜色取演示所在位置
 * 实际生效的令牌（预览台单独切深色时跟台子走），不手抄色值；台子或页面的 data-theme 一变就重画。
 * 图片地址是 SVG 数据地址，不请求任何地址。
 */
function useTokenShot(ref: { current: HTMLElement | null }): string {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const draw = () => {
      const cs = getComputedStyle(el);
      const v = (n: string) => cs.getPropertyValue(n).trim() || "#888";
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='90' viewBox='0 0 120 90'><rect width='120' height='90' fill='${v("--sunk")}'/><rect x='8' y='8' width='104' height='74' rx='6' fill='${v("--panel")}' stroke='${v("--rule-strong")}'/><rect x='8' y='8' width='104' height='12' rx='6' fill='${v("--fill-2")}'/><circle cx='16' cy='14' r='2' fill='${v("--muted")}'/><circle cx='23' cy='14' r='2' fill='${v("--muted")}'/><rect x='16' y='30' width='56' height='6' rx='3' fill='${v("--ink")}'/><rect x='16' y='42' width='84' height='4' rx='2' fill='${v("--fill-2")}'/><rect x='16' y='50' width='70' height='4' rx='2' fill='${v("--fill-2")}'/><rect x='16' y='62' width='34' height='12' rx='4' fill='${v("--primary")}'/><rect x='56' y='62' width='26' height='12' rx='4' fill='${v("--accent-soft")}' stroke='${v("--accent")}'/></svg>`;
      setUrl(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`);
    };
    draw();
    const mo = new MutationObserver(draw);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
      subtree: true,
    });
    return () => mo.disconnect();
  }, [ref]);
  return url;
}

/** Message：对方的一条带附件与回应、自己的一条带「更多」、一条系统消息。回应、复制、更多都真的能点，结果写在下面。 */
function Messages() {
  const shotRef = useRef<HTMLDivElement>(null);
  const shot = useTokenShot(shotRef);
  const me = { kind: "human", id: "zhou" } as const;
  const names: Record<string, string> = { zhou: "周航", lin: "林晓", rondo: "Rondo" };
  const [log, setLog] = useState("（还没操作）");
  const [lin, setLin] = useState<MessageReaction[]>([
    { emoji: "👀", actors: [{ kind: "agent", id: "rondo" }] },
    { emoji: "🎉", actors: [{ kind: "human", id: "lin" }] },
  ]);
  const [mine, setMine] = useState<MessageReaction[]>([]);
  // 演示：服务端回话要 400ms；真的写口失败时，胶囊退回原样并给「重试」
  const react =
    (set: (f: (r: MessageReaction[]) => MessageReaction[]) => void) =>
    (emoji: MessageReaction["emoji"], on: boolean) =>
      new Promise<void>((done) =>
        setTimeout(() => {
          set((rs) => {
            const rest = rs.map((r) => ({
              ...r,
              actors: r.actors.filter(
                (a) => !(on === false && a.id === me.id && r.emoji === emoji),
              ),
            }));
            const hit = rest.find((r) => r.emoji === emoji);
            if (!on) return rest.filter((r) => r.actors.length > 0);
            if (hit) return rest.map((r) => (r === hit ? { ...r, actors: [...r.actors, me] } : r));
            return [...rest, { emoji, actors: [me] }];
          });
          setLog(`${on ? "回应" : "取消回应"} ${emoji}`);
          done();
        }, 400),
      );
  const more = (what: string): MenuEntry[] => [
    { id: "md", label: "复制为 Markdown", onSelect: () => setLog(`${what}：复制为 Markdown`) },
    { id: "quote", label: "引用", onSelect: () => setLog(`${what}：引用`) },
    { id: "link", label: "复制链接", onSelect: () => setLog(`${what}：复制链接`) },
  ];
  return (
    <div className="rd-stack rd-msgs" ref={shotRef}>
      <Message
        key={shot}
        message={{
          id: "m1",
          body: "封面和说明都改好了，**第 3 步点两次**才出结果。",
          reactions: lin,
        }}
        me={me}
        actorName={(a) => names[a.id] ?? a.id}
        label="林晓的消息"
        fit="bubble"
        onReact={react(setLin)}
        onCopy={(_t, ok) => setLog(ok ? "已复制" : "复制不了")}
        moreActions={more("林晓的消息")}
        attachments={{
          items: [
            { id: "a1", name: "步骤 3 截图.png", size: 184_320, image: true, opensInTab: true },
            { id: "a2", name: "说明.pdf", size: 1_572_864, image: false, opensInTab: true },
          ],
          // 演示的缩略图：按令牌画的一张小截图（useTokenShot），跟浅深色走，不请求任何地址
          resolveUrl: async () => shot,
        }}
      >
        <div className="rd-bubble">封面和说明都改好了，第 3 步点两次才出结果。</div>
      </Message>
      <Message
        message={{ id: "m2", body: "收到，我再看一遍。", reactions: mine }}
        me={me}
        actorName={(a) => names[a.id] ?? a.id}
        label="我的消息"
        fit="bubble"
        onReact={react(setMine)}
        moreActions={more("我的消息")}
      >
        <div className="rd-bubble rd-bubble-mine">收到，我再看一遍。</div>
      </Message>
      <Message
        message={{ id: "m3", body: "Rondo 开始处理回合 #4", system: true }}
        me={me}
        label="系统消息"
      >
        <div className="rd-system">Rondo 开始处理回合 #4</div>
      </Message>
      <span className="rd-note" aria-live="polite">
        刚才：{log}
      </span>
    </div>
  );
}

/** SegmentedControl：文字档、图标档、sm 紧凑档与禁用项，滑块随选中项移动。 */
function SegmentedControls() {
  const [scope, setScope] = useState<"all" | "mine" | "shared">("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [density, setDensity] = useState<"auto" | "compact" | "locked">("auto");
  return (
    <div className="rd-stack">
      <div className="rd-row">
        <SegmentedControl
          label="范围"
          value={scope}
          onChange={setScope}
          options={[
            { value: "all", label: "全部" },
            { value: "mine", label: "我的" },
            { value: "shared", label: "团队共享" },
          ]}
        />
        <SegmentedControl
          label="视图"
          display="icon"
          value={view}
          onChange={setView}
          options={[
            { value: "grid", label: "卡片视图", icon: <Icon icon={LayoutGrid} /> },
            { value: "list", label: "列表视图", icon: <Icon icon={List} /> },
          ]}
        />
        <SegmentedControl
          label="密度"
          size="sm"
          value={density}
          onChange={setDensity}
          options={[
            { value: "auto", label: "默认" },
            { value: "compact", label: "紧凑" },
            { value: "locked", label: "锁定（不可选）", disabled: true },
          ]}
        />
      </div>
      <span className="rd-note" aria-live="polite">
        当前：范围「{scope === "all" ? "全部" : scope === "mine" ? "我的" : "团队共享"}」· 视图「
        {view === "grid" ? "卡片" : "列表"}」· 密度「{density === "auto" ? "默认" : "紧凑"}」
      </span>
    </div>
  );
}

/** Popover：锚定浮层面板，包含标题、交互表单与底栏操作；支持点击外部与 Esc 关闭。 */
function Popovers() {
  const [open, setOpen] = useState(false);
  const [align, setAlign] = useState<"start" | "end">("start");
  const [onlyMine, setOnlyMine] = useState(false);
  const [note, setNote] = useState("尚未应用");
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <div className="rd-stack">
      <div className="rd-row">
        <button
          ref={anchorRef}
          type="button"
          className="btn"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <Icon icon={SlidersHorizontal} />
          显示选项
        </button>
        <SegmentedControl
          label="对齐方式"
          size="sm"
          value={align}
          onChange={setAlign}
          options={[
            { value: "start", label: "左对齐 (start)" },
            { value: "end", label: "右对齐 (end)" },
          ]}
        />
      </div>
      <Popover
        open={open}
        onOpenChange={setOpen}
        anchor={anchorRef.current}
        title="显示选项"
        align={align}
        actions={
          <>
            <button
              type="button"
              className="btn sm"
              onClick={() => {
                setOnlyMine(false);
                setNote("已重置选项");
              }}
            >
              重置
            </button>
            <button
              type="button"
              className="btn sm primary"
              onClick={() => {
                setNote(onlyMine ? "已应用：仅显示由我负责" : "已应用：显示全部项目");
                setOpen(false);
              }}
            >
              应用
            </button>
          </>
        }
      >
        <div className="rd-stack">
          <label className="choice">
            <input
              type="checkbox"
              className="check"
              checked={onlyMine}
              onChange={(e) => setOnlyMine(e.target.checked)}
            />
            仅显示由我负责的项目
          </label>
          <span className="rd-note">按 Esc 或点击外部区域收起，焦点自动返回触发按钮。</span>
        </div>
      </Popover>
      <span className="rd-note" aria-live="polite">
        状态：{note}
      </span>
    </div>
  );
}

/** 设置表单补充组件：SettingsPicks、SettingsSwitch、SettingsSingle、SettingsChoices、SettingsNotice 与骨架件。 */
function SettingsExtras() {
  const [source, setSource] = useState<"blank" | "template" | "repo">("template");
  const [autoNotify, setAutoNotify] = useState(true);
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState("");
  const [showStaticLoad, setShowStaticLoad] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 1800);
    return () => clearTimeout(timer);
  }, [saved]);

  return (
    <div className="rd-stack rd-form">
      <SettingsSingle label="提醒与起点设置">
        <SettingsPicks
          label="创建方式"
          value={source}
          onChange={setSource}
          options={[
            { value: "blank", label: "从空白开始", line: "只建目录与基础配置，后续逐步补充。" },
            { value: "template", label: "使用标准模板", line: "预置常用阶段与审核节点，开箱即用。" },
            { value: "repo", label: "关联已有仓库", line: "读取仓库中的配置文件，保持单一真源。" },
          ]}
        />
        <SettingsSwitch
          label="回合完成后发送通知"
          note="开启后立即生效，团队成员可实时收到交付提醒。"
          checked={autoNotify}
          saved={saved}
          onChange={(next) => {
            setAutoNotify(next);
            setSaved(true);
            setNotice(next ? "已开启回合完成通知" : "已关闭回合完成通知");
          }}
        />
        <SettingsChoices>
          <label className="choice">
            <input type="checkbox" className="check" defaultChecked />
            待评审
          </label>
          <label className="choice">
            <input type="checkbox" className="check" defaultChecked />
            运行失败
          </label>
          <label className="choice">
            <input type="checkbox" className="check" />
            每日汇总
          </label>
        </SettingsChoices>
        <SettingsNotice text={notice} />
      </SettingsSingle>

      <SettingsSection
        title="静态加载骨架（SettingsLoadingStatic / SettingsLoadingRows）"
        desc="用于切页过渡或已知表单形状的加载占位。"
      >
        <div className="rd-row">
          <button
            type="button"
            className="btn sm"
            onClick={() => setShowStaticLoad((v) => !v)}
          >
            {showStaticLoad ? "切换为仅表单三行" : "切换为含页头占位"}
          </button>
          <SettingsSaved text="已同步示例状态" />
        </div>
        {showStaticLoad ? (
          <SettingsLoadingStatic text="正在读取项目设置…" head />
        ) : (
          <SettingsLoadingRows />
        )}
      </SettingsSection>
    </div>
  );
}

/** SayMessage：Agent 在讨论线程中的流式输出、已落定消息与敏感内容占位。 */
const SAY_MEMBERS = [...PEOPLE, ...AGENTS];
const SAY_DEMO_PARTS: SayPart[] = [
  { id: "p1", text: "已检查本轮的 2 条修改意见，准备调整标题层级与留白间距。", ended: true },
  { id: "p2", text: "封面构图已更新，正在生成新版预览。", ended: true },
];

function SayMessages() {
  const [mode, setMode] = useState<"streaming" | "empty" | "settled" | "redacted">("settled");
  const parts: SayPart[] =
    mode === "empty"
      ? []
      : mode === "redacted"
        ? [{ id: "r1", text: "（这句含内部信息，没有显示）", ended: true }]
        : SAY_DEMO_PARTS;
  return (
    <div className="rd-stack rd-msgs">
      <SegmentedControl
        label="消息状态"
        size="sm"
        value={mode}
        onChange={setMode}
        options={[
          { value: "settled", label: "已落定" },
          { value: "streaming", label: "流式输出" },
          { value: "empty", label: "刚起笔（…）" },
          { value: "redacted", label: "过滤占位" },
        ]}
      />
      <SayMessage
        agent="rondo"
        members={SAY_MEMBERS}
        parts={parts}
        streaming={mode === "streaming" || mode === "empty"}
      />
    </div>
  );
}

/** AttachmentList：独立附件条（图片缩略图点击放大预览、文档卡片、已删除项、紧凑模式）。 */
function Attachments() {
  const boxRef = useRef<HTMLDivElement>(null);
  const shot = useTokenShot(boxRef);
  const [compact, setCompact] = useState(false);
  return (
    <div className="rd-stack rd-msgs" ref={boxRef}>
      <div className="rd-row">
        <label className="choice">
          <input
            type="checkbox"
            className="check"
            checked={compact}
            onChange={(e) => setCompact(e.target.checked)}
          />
          紧凑模式（compact）
        </label>
      </div>
      <AttachmentList
        key={`${shot}-${compact}`}
        compact={compact}
        items={[
          { id: "att-1", name: "主视觉封面.png", size: 245_760, image: true, opensInTab: true },
          { id: "att-2", name: "需求说明.pdf", size: 1_240_000, image: false, opensInTab: true },
          { id: "att-3", name: "旧版草图.png", size: 98_304, image: true, opensInTab: false, deleted: true },
        ]}
        resolveUrl={async () => shot}
      />
      <span className="rd-note">点击图片缩略图可打开灯箱查看原图，按 Esc 关闭。</span>
    </div>
  );
}

/** PromptInput 与 ExternalImportPanel：自带 Markdown 预览的发送框与外部文档导入面板。 */
function PromptInputs() {
  const [draft, setDraft] = useState<Draft>(() => ({
    ...emptyDraft(),
    text: "请将封面副标题调整为两行居中，并导出 **高清版本**。",
  }));
  const [connected, setConnected] = useState(true);
  const [log, setLog] = useState("尚未发送或导入");
  const source: ExternalImportSource = {
    label: "云文档",
    connected: async () => connected,
    read: async (ref) => ({
      id: `ext-${Date.now()}`,
      name: ref.includes("http") ? "产品规划快照.md" : `${ref}.md`,
      mime: "text/markdown",
      size: 42_800,
    }),
    manage: () => setLog("已点击「我的连接」"),
  };
  return (
    <div className="rd-stack rd-wide">
      <PromptInput
        variant="prompt"
        label="修改要求"
        placeholder="输入修改要求，支持 Markdown 预览"
        draft={draft}
        onDraft={setDraft}
        onSubmit={(d) => {
          setLog(`已提交：${d.text.slice(0, 24)}${d.text.length > 24 ? "…" : ""}`);
          setDraft(emptyDraft());
        }}
      />
      <div className="rd-row">
        <label className="choice">
          <input
            type="checkbox"
            className="check"
            checked={connected}
            onChange={(e) => setConnected(e.target.checked)}
          />
          外部文档已连接
        </label>
      </div>
      <ExternalImportPanel
        key={String(connected)}
        source={source}
        initialRef="https://docs.example.com/plan-2026"
        onAdd={(att) => setLog(`已导入快照：${att.name}`)}
        onClose={() => setLog("已关闭导入面板")}
        onBusy={() => {}}
      />
      <span className="rd-note" aria-live="polite">
        反馈：{log}
      </span>
    </div>
  );
}

/** AppHeader：标准页头（面包屑、图标位、标题、主操作、说明与贴底标签栏）。 */
function AppHeaders() {
  const [tab, setTab] = useState<"overview" | "versions" | "members">("overview");
  const [note, setNote] = useState("尚未点击操作");
  return (
    <div className="rd-stack">
      <AppHeader
        crumbs={[
          { label: "全部工坊", href: "#workshops", onClick: () => setNote("返回「全部工坊」") },
          { label: "视觉工坊", href: "#visual", onClick: () => setNote("返回「视觉工坊」") },
        ]}
        lead={<Icon icon={FolderOpen} size={20} />}
        title="春季新品发布"
        desc="汇总主视觉、落地页与宣传片交付物，统一管理评审与发布版本。"
        actions={
          <>
            <button type="button" className="btn" onClick={() => setNote("已打开导出选项")}>
              导出
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => setNote("已触发新建任务")}
            >
              <Icon icon={PlusIcon} />
              新建任务
            </button>
          </>
        }
      >
        <div className="tabs plain" role="tablist" aria-label="项目分区">
          {(
            [
              ["overview", "概览"],
              ["versions", "版本记录"],
              ["members", "协作成员"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </AppHeader>
      <span className="rd-note" aria-live="polite">
        当前标签：{tab === "overview" ? "概览" : tab === "versions" ? "版本记录" : "协作成员"} ·{" "}
        {note}
      </span>
    </div>
  );
}

/** CollectionPage：对象集合页骨架（页头、范围切换、搜索、筛选、网格/列表视图与批量操作条）。 */
const COLLECTION_ITEMS = [
  { id: "c1", name: "春季主视觉", stage: "待评审", owner: "王敏" },
  { id: "c2", name: "活动落地页", stage: "运行中", owner: "陈一" },
  { id: "c3", name: "产品介绍片", stage: "已完成", owner: "Lin" },
];

function CollectionPages() {
  const [scope, setScope] = useState<"all" | "mine">("all");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [filterOpen, setFilterOpen] = useState(false);
  const [onlyPending, setOnlyPending] = useState(false);
  const [bulk, setBulk] = useState(false);
  const filterBtnRef = useRef<HTMLButtonElement>(null);
  const rows = COLLECTION_ITEMS.filter((item) => {
    if (scope === "mine" && item.owner !== "王敏") return false;
    if (onlyPending && item.stage !== "待评审") return false;
    if (query.trim() && !item.name.includes(query.trim())) return false;
    return true;
  });
  return (
    <CollectionPage
      crumbs={[{ label: "工作台", href: "#home", onClick: () => {} }]}
      title="项目"
      desc="按状态检索、筛选并切换网格或列表视图。"
      actions={
        <button type="button" className="btn primary" onClick={() => setBulk((v) => !v)}>
          {bulk ? "退出批量" : "批量操作"}
        </button>
      }
      toolbarLabel={bulk ? "批量项目操作" : undefined}
      toolbar={
        bulk ? (
          <div className="rd-row">
            <span className="rd-label">已选 2 项</span>
            <button type="button" className="btn sm" onClick={() => setBulk(false)}>
              归档所选
            </button>
          </div>
        ) : (
          <SegmentedControl
            label="项目范围"
            size="sm"
            value={scope}
            onChange={setScope}
            options={[
              { value: "all", label: "全部" },
              { value: "mine", label: "我负责的" },
            ]}
          />
        )
      }
      search={
        <SearchField
          value={query}
          onChange={setQuery}
          label="搜索项目"
          placeholder="搜索项目"
          size="sm"
        />
      }
      searchActive={Boolean(query.trim())}
      onSearchClear={() => setQuery("")}
      filter={{
        count: onlyPending ? 1 : 0,
        open: filterOpen,
        onOpen: () => setFilterOpen((v) => !v),
        ref: filterBtnRef,
        popover: (
          <Popover
            open={filterOpen}
            onOpenChange={setFilterOpen}
            anchor={filterBtnRef.current}
            title="筛选条件"
            align="end"
          >
            <label className="choice">
              <input
                type="checkbox"
                className="check"
                checked={onlyPending}
                onChange={(e) => setOnlyPending(e.target.checked)}
              />
              仅看「待评审」
            </label>
          </Popover>
        ),
      }}
      view={{ value: view, onChange: setView }}
    >
      <div className={view === "grid" ? "rd-row" : "rd-stack"}>
        {rows.length > 0 ? (
          rows.map((r) => (
            <div key={r.id} className="rd-pane">
              <div className="rd-pane-body">
                <strong>{r.name}</strong> · {r.stage} · {r.owner}
              </div>
            </div>
          ))
        ) : (
          <span className="rd-note">没有符合条件的项目。</span>
        )}
      </div>
    </CollectionPage>
  );
}

/** NoticeStack：页头下方可折叠的全局待处理通知条。 */
function NoticeStacks() {
  const [open, setOpen] = useState(true);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [lastAction, setLastAction] = useState("尚未操作");
  const allItems: NoticeItem[] = [
    {
      id: "n1",
      text: "默认模型配置已接近本月额度上限。",
      note: "达到上限后新回合将暂停派发，请及时补充或切换备用配置。",
      action: {
        label: "前往配置",
        onClick: () => setLastAction("已点击「前往配置」"),
      },
    },
    {
      id: "n2",
      text: "仓库同步凭证将于 3 天后过期。",
      action: {
        label: "已处理",
        onClick: () => {
          setDismissed((prev) => [...prev, "n2"]);
          setLastAction("已处理凭证过期提示");
        },
      },
    },
  ];
  const visible = allItems.filter((item) => !dismissed.includes(item.id));
  return (
    <div className="rd-stack">
      <NoticeStack
        items={visible}
        open={open}
        onOpenChange={setOpen}
        summary={`有 ${visible.length} 条重要通知需要处理`}
      />
      <div className="rd-row">
        {dismissed.length > 0 ? (
          <button type="button" className="btn sm" onClick={() => setDismissed([])}>
            恢复全部通知
          </button>
        ) : null}
        <span className="rd-note" aria-live="polite">
          状态：{lastAction}
        </span>
      </div>
    </div>
  );
}

/** VersionPager：标准分页条与紧凑工具栏分页（支持 ← → 方向键、跳最新与历史入口）。 */
function VersionPagers() {
  const [index, setIndex] = useState(3);
  const [compactIndex, setCompactIndex] = useState(2);
  const [historyLog, setHistoryLog] = useState("尚未打开历史记录");
  const total = 5;
  return (
    <div className="rd-stack">
      <div className="rd-row">
        <span className="rd-label">默认模式：</span>
        <VersionPager
          label="产物版本"
          count={total}
          index={index}
          onChange={setIndex}
          describe={(i) => `v${i}`}
          latest={
            index < total
              ? { label: "回到最新", onSelect: () => setIndex(total) }
              : undefined
          }
          onHistory={() => setHistoryLog(`已打开 v${index} 的历史版本列表`)}
        />
      </div>
      <div className="rd-row">
        <span className="rd-label">紧凑模式（工具栏）：</span>
        <VersionPager
          label="产物版本（紧凑）"
          compact
          count={total}
          index={compactIndex}
          onChange={setCompactIndex}
          describe={(i) => `v${i}`}
          onHistory={() => setHistoryLog(`已从紧凑栏打开 v${compactIndex} 历史`)}
        />
      </div>
      <span className="rd-note" aria-live="polite">
        当前默认：v{index} / v{total} · 紧凑：v{compactIndex} / v{total} · {historyLog}
      </span>
    </div>
  );
}

/** HoverCard：悬停或键盘聚焦链接时延迟展示只读摘要卡片，链接本身照常可点击。 */
function HoverCards() {
  const [clicked, setClicked] = useState("尚未点击链接");
  return (
    <div className="rd-stack">
      <div className="rd-row">
        <HoverCard
          href="#project-spring"
          label="查看春季海报项目摘要"
          onClick={(e) => {
            e.preventDefault();
            setClicked("已点击「春季主视觉」链接");
          }}
          card={
            <div className="rd-stack">
              <strong>春季主视觉</strong>
              <span className="rd-note">状态：待评审 · 负责人：王敏 · 最近交付：v5</span>
            </div>
          }
        >
          春季主视觉
        </HoverCard>
        <HoverCard
          href="#project-video"
          side="top"
          label="查看产品介绍片摘要"
          onClick={(e) => {
            e.preventDefault();
            setClicked("已点击「产品介绍片」链接");
          }}
          card={
            <div className="rd-stack">
              <strong>产品介绍片（上方展开）</strong>
              <span className="rd-note">状态：已完成 · 时长：01:45 · 已批准发布</span>
            </div>
          }
        >
          产品介绍片（side=&quot;top&quot;）
        </HoverCard>
      </div>
      <span className="rd-note" aria-live="polite">
        将指针停留在链接上 500ms 或使用 Tab 聚焦可查看摘要。{clicked}
      </span>
    </div>
  );
}

/** Sheet：底部抽屉（顶栏、固定搜索区、可滚内容与底栏；支持 canDismiss 拦截关闭）。 */
function Sheets() {
  const [open, setOpen] = useState(false);
  const [lockedOpen, setLockedOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState("尚未选择");
  const items = ["封面方案 A", "封面方案 B", "横版海报", "竖版海报", "社交媒体配图"].filter((t) =>
    t.includes(query.trim()),
  );
  return (
    <div className="rd-stack">
      <div className="rd-row">
        <button type="button" className="btn" onClick={() => setOpen(true)}>
          打开选择抽屉
        </button>
        <button type="button" className="btn" onClick={() => setLockedOpen(true)}>
          打开提交中抽屉（canDismiss=false）
        </button>
      </div>
      {open ? (
        <Sheet
          title="选择交付物"
          subtitle="点击任意条目即可应用"
          onClose={() => setOpen(false)}
          top={
            <SearchField
              value={query}
              onChange={setQuery}
              label="搜索交付物"
              placeholder="按名称筛选"
              size="sm"
            />
          }
          footer={
            <button type="button" className="btn primary" onClick={() => setOpen(false)}>
              完成
            </button>
          }
        >
          <div className="rd-stack">
            {items.map((item) => (
              <button
                key={item}
                type="button"
                className="btn ghost"
                onClick={() => {
                  setPicked(item);
                  setOpen(false);
                }}
              >
                {item}
              </button>
            ))}
          </div>
        </Sheet>
      ) : null}
      {lockedOpen ? (
        <Sheet
          title="正在提交审核"
          subtitle="操作完成前暂不可点遮罩或按 Esc 关闭"
          canDismiss={() => false}
          hideClose
          onClose={() => setLockedOpen(false)}
          footer={
            <button type="button" className="btn primary" onClick={() => setLockedOpen(false)}>
              模拟完成并关闭
            </button>
          }
        >
          <p className="rd-note">正在校验产物清单与签名，请等待当前步骤结束。</p>
        </Sheet>
      ) : null}
      <span className="rd-note" aria-live="polite">
        当前选择：{picked}
      </span>
    </div>
  );
}

/** SearchField：带搜索图标与可选快捷键提示帽的搜索输入框（md / sm 两档）。 */
const SEARCH_SAMPLE = ["模型配置", "通知渠道", "成员权限", "仓库连接", "审核记录"];

function SearchFields() {
  const [q, setQ] = useState("");
  const [qSm, setQSm] = useState("");
  const matched = SEARCH_SAMPLE.filter((item) => item.includes(q.trim()));
  return (
    <div className="rd-stack rd-wide">
      <SearchField
        value={q}
        onChange={setQ}
        label="搜索设置项"
        placeholder="搜索设置项"
        shortcut="/"
      />
      <SearchField
        value={qSm}
        onChange={setQSm}
        label="紧凑搜索"
        placeholder="工具栏紧凑档（sm）"
        size="sm"
      />
      <span className="rd-note" aria-live="polite">
        匹配结果：{matched.length > 0 ? matched.join("、") : "无匹配项"}
      </span>
    </div>
  );
}

/** Skeleton 全家桶：基础几何块、组合行、Pending 延迟守卫、形态占位与整页布局骨架。 */
function Skeletons() {
  const [pending, setPending] = useState(true);
  const [shape, setShape] = useState<PlaceholderShape>("lines");
  const flowSnapshot = presetLayoutSnapshot("flow");
  return (
    <div className="rd-stack">
      <div className="rd-row">
        <Skeleton shape="avatar" width={36} height={36} />
        <Skeleton shape="pill" width={72} height={24} />
        <Skeleton shape="line" width={160} />
      </div>

      <div className="rd-wide">
        <span className="rd-label">SkeletonLines 与 SkeletonListItem</span>
        <SkeletonRegion label="正在加载列表示例">
          <div className="rd-stack">
            <SkeletonListItem avatar lines={2} />
            <SkeletonLines lines={3} widths={[100, 84, 62]} />
          </div>
        </SkeletonRegion>
      </div>

      <div className="rd-stack rd-wide">
        <div className="rd-row">
          <button type="button" className="btn sm" onClick={() => setPending((v) => !v)}>
            {pending ? "切换为已加载内容" : "重新触发 Pending（200ms 延迟）"}
          </button>
        </div>
        <Pending
          pending={pending}
          delay={200}
          minVisible={400}
          label="正在读取项目摘要…"
          fallback={<SkeletonLines lines={2} widths={[90, 65]} />}
        >
          <div className="rd-pane">
            <div className="rd-pane-body">项目摘要已就绪：共 3 份待评审产物。</div>
          </div>
        </Pending>
      </div>

      <div className="rd-stack rd-wide">
        <SegmentedControl
          label="占位形状"
          size="sm"
          value={shape}
          onChange={setShape}
          options={[
            { value: "lines", label: "lines" },
            { value: "list", label: "list" },
            { value: "media", label: "media" },
            { value: "form", label: "form" },
          ]}
        />
        <PlaceholderSkeleton shape={shape} delayed={false} label={`正在加载 ${shape} 区域`} />
      </div>

      <div className="rd-stack">
        <span className="rd-label">PageHeadSkeleton、SlotPlaceholder 与 LayoutSkeleton</span>
        <PageHeadSkeleton />
        <SlotPlaceholder shape="list" />
        <LayoutSkeleton snapshot={flowSnapshot} />
      </div>
    </div>
  );
}

/** FileCard / FolderCard / ProjectCard：文档纸卡、表格默认骨架、文件夹与项目卡（运行中/失败）。 */
type DemoFlow = StageTrackProps["flow"];
const FLOW_RUNNING: DemoFlow = {
  stages: [
    { label: "方案", state: "done" },
    { label: "制作", state: "run" },
    { label: "评审", state: "todo" },
    { label: "发布", state: "todo" },
  ],
  step: 2,
  steps: 4,
  offset: 0,
  now: "running",
};

const FLOW_FAILED: DemoFlow = {
  stages: [
    { label: "方案", state: "done" },
    { label: "制作", state: "bad" },
    { label: "评审", state: "todo" },
  ],
  step: 2,
  steps: 3,
  offset: 0,
  now: "failed",
};

function FileCards() {
  const [picked, setPicked] = useState(false);
  const [log, setLog] = useState("尚未点击卡片");
  return (
    <div className="rd-stack">
      <div className="rd-row">
        <div style={{ width: 176 }}>
          <FileCard
            name="春季发布说明.md"
            meta="王敏 · 10 分钟前"
            badge="文档"
            state={{ label: "待评审", tone: "warn" }}
            picked={picked}
            body={
              <>
                <b>春季新品发布节奏</b>
                <br />
                <span>1. 主视觉海报定稿与多尺寸裁切</span>
                <br />
                <span>2. 活动落地页与报名表单联调</span>
              </>
            }
            onOpen={() => {
              setPicked((v) => !v);
              setLog(picked ? "已取消选中「春季发布说明.md」" : "已选中「春季发布说明.md」");
            }}
          />
        </div>
        <div style={{ width: 176 }}>
          <FileCard
            name="素材清单.csv"
            meta="陈一 · 1 小时前"
            badge="表格"
            state={{ label: "已批准", tone: "ok" }}
            href="#sheet-sample"
            onOpen={(e) => {
              e.preventDefault();
              setLog("已打开「素材清单.csv」");
            }}
          />
        </div>
        <div style={{ width: 176 }}>
          <FolderCard
            name="分镜草稿"
            meta="4 份 · 分镜 · 待评审"
            frontTitle="第 04 镜 · 开场空镜"
            frontBody={<span>推镜入场，保留 2 秒标题留白，随后切换产品特写。</span>}
            onOpen={() => setLog("已进入文件夹「分镜草稿」")}
          />
        </div>
        <div style={{ width: 176 }}>
          <ProjectCard
            id="proj-spring-01"
            name="春季招生页面"
            phase="running"
            where="运行中"
            when="3 分钟前"
            flow={FLOW_RUNNING}
            brief={{
              title: ["主题", "2026 春季招生简章"],
              rows: [
                ["受众", "家长与学员"],
                ["版式", "单页长图"],
              ],
              link: ["参考", "example.com"],
            }}
            live="正在生成首屏视觉"
            onOpen={() => setLog("已打开「春季招生页面」")}
          />
        </div>
        <div style={{ width: 176 }}>
          <ProjectCard
            id="proj-poster-02"
            name="品牌日海报"
            phase="failed"
            where="失败"
            when="18 分钟前"
            workshop="海报工坊"
            flow={FLOW_FAILED}
            prompt={{ text: "主标题居中排布，背景保持柔和浅暖色。", who: "林晓" }}
            fail="导出超时，请稍后重试"
            action={
              <button
                type="button"
                className="btn sm"
                onClick={() => setLog("已触发「品牌日海报」重试")}
              >
                重试
              </button>
            }
          />
        </div>
      </div>
      <span className="rd-note" aria-live="polite">
        点击首张纸卡可切换选中状态。状态：{log}
      </span>
    </div>
  );
}

/** ItemCard：待处理事项卡（展开、改动回执清单、就地批准与撤销，焦点自动保持）。 */
const ITEM_FLOW: Pick<DemoFlow, "stages" | "step" | "steps" | "offset"> = {
  stages: [
    { label: "方案", state: "done" },
    { label: "制作", state: "gate" },
    { label: "发布", state: "todo" },
  ],
  step: 2,
  steps: 3,
  offset: 0,
};

function ItemCards() {
  const [openId, setOpenId] = useState<string | null>("item-1");
  const [approved, setApproved] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [log, setLog] = useState("尚未操作");
  return (
    <div className="rd-stack" style={{ maxWidth: 620 }}>
      <ItemCard
        kind="approve"
        ask="「制作」第 3 版待批准"
        askId="demo-item-ask-1"
        role="以评审身份"
        project="春季招生页面"
        flow={ITEM_FLOW}
        when="12 分钟前"
        open={openId === "item-1"}
        onToggle={() => setOpenId((cur) => (cur === "item-1" ? null : "item-1"))}
        done={
          approved
            ? {
                text: "已批准「制作」第 3 版",
                onUndo: () => {
                  setApproved(false);
                  setLog("已撤销批准，焦点回到事项卡标题");
                },
              }
            : undefined
        }
      >
        <ItemCardDetail>
          <ItemCardList
            tone="ok"
            items={[
              "已将首屏标题字号调大一档并统一行距",
              "补充窄屏 390px 下的折行与按钮间距适配",
            ]}
          />
          <ItemCardActions
            trailing={
              <a
                href="#project-spring"
                className="link"
                onClick={(e) => {
                  e.preventDefault();
                  setLog("已点击「进入项目」");
                }}
              >
                进入项目
              </a>
            }
          >
            <button
              type="button"
              className="btn primary sm"
              aria-describedby="demo-item-ask-1"
              onClick={() => {
                setApproved(true);
                setLog("已批准，焦点自动移至「撤销」按钮");
              }}
            >
              批准
            </button>
            <button
              type="button"
              className="btn sm"
              onClick={() => setLog("已选择「继续修改」")}
            >
              继续修改
            </button>
          </ItemCardActions>
        </ItemCardDetail>
      </ItemCard>

      <ItemCard
        kind="question"
        ask="封面副标题是否需要保留英文副文？"
        askId="demo-item-ask-2"
        role="意见 #14"
        project="品牌日海报"
        step="第 1 步，共 3 步"
        when="25 分钟前"
        open={openId === "item-2"}
        onToggle={() => setOpenId((cur) => (cur === "item-2" ? null : "item-2"))}
        done={
          answered
            ? {
                text: "已回复「保留简洁中文标题」",
                onUndo: () => {
                  setAnswered(false);
                  setLog("已撤销回复");
                },
              }
            : undefined
        }
      >
        <ItemCardDetail>
          <p className="rd-note">当前构图较紧凑，如保留英文副文需适当缩小主视觉占比。</p>
          <ItemCardActions>
            <button
              type="button"
              className="btn primary sm"
              aria-describedby="demo-item-ask-2"
              onClick={() => {
                setAnswered(true);
                setLog("已回复问题");
              }}
            >
              仅保留中文
            </button>
          </ItemCardActions>
        </ItemCardDetail>
      </ItemCard>
      <span className="rd-note" aria-live="polite">
        状态：{log}
      </span>
    </div>
  );
}

/** StageTrack / StageWord：乐谱式多阶段进度条（运行中、本人/他人卡点、截窗终态、失败态）。 */
const FLOW_GATE: DemoFlow = {
  stages: [
    { label: "方案", state: "done" },
    { label: "制作", state: "gate" },
    { label: "复核", state: "todo" },
    { label: "发布", state: "todo" },
  ],
  step: 2,
  steps: 4,
  offset: 0,
  now: "approve",
};

const FLOW_WAIT: DemoFlow = {
  stages: [
    { label: "方案", state: "done" },
    { label: "制作", state: "wait" },
    { label: "复核", state: "todo" },
    { label: "发布", state: "todo" },
  ],
  step: 2,
  steps: 4,
  offset: 0,
  now: "review",
  by: ["王敏"],
};

const FLOW_DONE_WINDOWED: DemoFlow = {
  stages: [
    { label: "定稿", state: "done" },
    { label: "预发", state: "done" },
    { label: "回归", state: "done" },
    { label: "验收", state: "done" },
    { label: "上线", state: "done" },
    { label: "归档", state: "done" },
  ],
  step: 10,
  steps: 10,
  offset: 4,
  now: "done",
};

function StageTracks() {
  return (
    <div className="rd-stack rd-wide">
      <div className="rd-stack">
        <div className="rd-row">
          <span className="rd-label">md · 运行中</span>
          <StageWord flow={FLOW_RUNNING} />
        </div>
        <StageTrack flow={FLOW_RUNNING} size="md" />
      </div>

      <div className="rd-stack">
        <div className="rd-row">
          <span className="rd-label">md · 待本人处理（gate）</span>
          <StageWord flow={FLOW_GATE} />
        </div>
        <StageTrack flow={FLOW_GATE} size="md" />
      </div>

      <div className="rd-stack">
        <div className="rd-row">
          <span className="rd-label">md · 待他人处理（wait）</span>
          <StageWord flow={FLOW_WAIT} />
        </div>
        <StageTrack flow={FLOW_WAIT} size="md" />
      </div>

      <div className="rd-stack">
        <div className="rd-row">
          <span className="rd-label">sm · 截窗终态（共 10 步，显示 +4 与双终止线）</span>
          <StageWord flow={FLOW_DONE_WINDOWED} statusOnly />
        </div>
        <StageTrack flow={FLOW_DONE_WINDOWED} size="sm" />
      </div>

      <div className="rd-stack">
        <div className="rd-row">
          <span className="rd-label">md · 失败态（bad）</span>
          <StageWord flow={FLOW_FAILED} />
        </div>
        <StageTrack flow={FLOW_FAILED} size="md" />
      </div>
    </div>
  );
}

/** ModelConfig 全家桶：按钮、桌面浮层 / 手机抽屉切换、两层模型选择与快速配置。 */
function ModelConfigs() {
  const [open, setOpen] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [page, setPage] = useState<string | null>(null);
  const [chatVal, setChatVal] = useState<ComposerModelValue>({
    key: "k-workshop",
    model: "claude-sonnet",
  });
  const [imageModel, setImageModel] = useState("gw:img-pro");
  const [preset, setPreset] = useState<ModelConfigPreset>("recommended");
  const [onceOpen, setOnceOpen] = useState(false);
  const [onceModel, setOnceModel] = useState("gw:img-fast");
  const [log, setLog] = useState("尚未修改配置");
  const anchorRef = useRef<HTMLButtonElement>(null);

  const edited = imageModel !== "gw:img-pro" || chatVal.model !== "claude-sonnet";

  const chatModel: ComposerModel = {
    groups: [
      {
        title: "工坊提供的 key",
        keys: [
          {
            id: "k-workshop",
            name: "视觉工坊的 key",
            from: "工坊提供",
            payer: "工坊的 key",
            models: [
              { id: "claude-sonnet", name: "Claude Sonnet", short: "Sonnet", isDefault: true },
              { id: "claude-opus", name: "Claude Opus", short: "Opus", rate: "2×" },
            ],
            usage: { used: "$38", total: "$200", ratio: 0.19, note: "每月 1 日重置" },
          },
        ],
      },
    ],
    value: chatVal,
    onChange: (next) => {
      setChatVal(next);
      setPreset("custom");
      setLog(`对话模型已切换为 ${next.model}`);
    },
  };

  const imageSources = [
    {
      id: "team-gw",
      name: "团队网关",
      payer: "工坊的 key",
      followsLatest: true,
      options: [
        { value: "gw:img-pro", name: "Vision Pro 2.0", version: "260628", price: "$0.08/张" },
        { value: "gw:img-fast", name: "Vision Fast", price: "$0.03/张" },
      ],
    },
    {
      id: "custom-gw",
      name: "自定义网关",
      payer: "个人凭据",
      unconfigured: {
        text: "尚未配置该来源的访问凭据。",
        action: { label: "前往配置凭据", onSelect: () => setLog("已点击「前往配置凭据」") },
      },
      options: [],
    },
  ];

  const imageStep: ModelConfigStep = {
    id: "storyboard:image",
    name: "分镜图",
    capability: "image",
    value: imageModel,
    sources: imageSources,
    from: {
      text: imageModel === "gw:img-pro" ? "项目默认" : "你的选择",
      mine: imageModel !== "gw:img-pro",
    },
    edited: imageModel !== "gw:img-pro",
    version: { kind: "latest" },
  };
  const steps: ModelConfigStep[] = [
    imageStep,
    {
      id: "voice:tts",
      name: "旁白配音",
      capability: "tts",
      value: "gw:tts-std",
      locked: true,
      from: { text: "工坊指定" },
      sources: [
        {
          id: "team-gw",
          name: "团队网关",
          payer: "工坊的 key",
          options: [{ value: "gw:tts-std", name: "Speech Studio" }],
        },
      ],
    },
  ];

  return (
    <div className="rd-stack">
      <div className="rd-row">
        <ModelConfigButton
          ref={anchorRef}
          chatName={chatVal.model === "claude-sonnet" ? "Claude Sonnet" : "Claude Opus"}
          chatShort={chatVal.model === "claude-sonnet" ? "Sonnet" : "Opus"}
          keyTag="工坊"
          summary="费用：工坊的 key"
          edited={edited}
          expanded={open}
          onClick={() => setOpen((v) => !v)}
        />
        <label className="choice">
          <input
            type="checkbox"
            className="check"
            checked={narrow}
            onChange={(e) => setNarrow(e.target.checked)}
          />
          窄屏抽屉模式（ModelConfigSheet）
        </label>
        <button type="button" className="btn sm" onClick={() => setOnceOpen((v) => !v)}>
          {onceOpen ? "收起单步重生成（once）" : "查看单步重生成（once）"}
        </button>
      </div>

      <ModelConfigPanel
        open={open}
        onOpenChange={setOpen}
        anchor={anchorRef.current}
        narrow={narrow}
        scope="me"
        chat={chatModel}
        chatFrom={{ text: "工坊的 key" }}
        steps={steps}
        page={page}
        onPage={setPage}
        preset={{
          value: preset,
          onChange: (next) => {
            setPreset(next);
            if (next === "cost") setImageModel("gw:img-fast");
            else setImageModel("gw:img-pro");
            setLog(`已切换快速配置：${next}`);
          },
        }}
        onPick={(_ids, value) => {
          setImageModel(value);
          setPreset("custom");
          setLog(`分镜图模型已选为 ${value}`);
        }}
        onReset={
          edited
            ? () => {
                setChatVal({ key: "k-workshop", model: "claude-sonnet" });
                setImageModel("gw:img-pro");
                setPreset("recommended");
                setLog("已恢复为项目默认配置");
              }
            : undefined
        }
        foot="修改仅对当前会话生效，不影响其他成员的项目默认配置。"
      />

      {onceOpen ? (
        <div className="rd-pane" style={{ padding: 12 }}>
          <ModelConfig
            scope="once"
            steps={[{ ...imageStep, value: onceModel }]}
            page="storyboard:image"
            onPage={() => {}}
            onPick={(_ids, val) => setOnceModel(val)}
            actions={
              <button
                type="button"
                className="btn sm primary"
                onClick={() => {
                  setOnceOpen(false);
                  setLog(`已使用 ${onceModel} 重新生成该步骤`);
                }}
              >
                用所选模型重新生成
              </button>
            }
          />
        </div>
      ) : null}

      <span className="rd-note" aria-live="polite">
        状态：{log}
      </span>
    </div>
  );
}

/** TurnStrip + PlanList：发送框上方的可展开回合条（含原地停止确认与计划清单）与失败态。 */
const PLAN_STAGES: PlanStage[] = [
  { id: "brief", name: "需求梳理", mark: "ok", meta: "已通过" },
  { id: "storyboard", name: "分镜制作", mark: "run", meta: "运行中" },
  { id: "review", name: "成片评审", mark: "todo", meta: "未开始" },
];

function TurnStrips() {
  const [open, setOpen] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [activeStage, setActiveStage] = useState("分镜制作");
  const [log, setLog] = useState("尚未操作");
  return (
    <div className="rd-stack rd-wide">
      <TurnStrip
        glyph="working"
        text="正在生成分镜"
        prioritizedPrefix="正在生成分镜"
        sub="2/3"
        progress={{ total: 3, at: 1 }}
        time="01:18"
        badge="排队 1"
        open={open}
        onOpenChange={setOpen}
        confirm={
          confirming ? (
            <div className="rd-row">
              <span className="rd-label">确定停止当前回合？</span>
              <button
                type="button"
                className="btn sm danger"
                onClick={() => {
                  setConfirming(false);
                  setLog("已确认停止当前回合");
                }}
              >
                确认停止
              </button>
              <button type="button" className="btn sm ghost" onClick={() => setConfirming(false)}>
                继续运行
              </button>
            </div>
          ) : undefined
        }
        action={
          <button type="button" className="btn sm ghost" onClick={() => setConfirming(true)}>
            停止
          </button>
        }
      >
        <PlanList
          stages={PLAN_STAGES}
          current={1}
          steps={{ list: ["读取参考素材", "绘制 4 张分镜草图", "打包交付预览"], at: 1 }}
          onPick={(id) => {
            const hit = PLAN_STAGES.find((s) => s.id === id);
            setActiveStage(hit?.name ?? id);
            setLog(`已点击计划阶段「${hit?.name ?? id}」`);
          }}
        />
      </TurnStrip>

      <TurnStrip
        glyph="failed"
        text="分镜导出失败"
        sub="渲染节点响应超时"
        time="00:42"
        warn
        open={false}
        action={
          <button
            type="button"
            className="btn sm ghost"
            data-ink=""
            onClick={() => setLog("已触发失败回合重试")}
          >
            重试
          </button>
        }
      />

      <span className="rd-note" aria-live="polite">
        当前选中阶段：{activeStage} · 反馈：{log}
      </span>
    </div>
  );
}

/** LiveStatus：去重读屏播报源示例，配合可见 aria-live="off" 走表区防止重复播报。 */
const LIVE_MESSAGES = [
  "Rondo 正在处理：步骤 1 / 3",
  "Rondo 正在处理：步骤 2 / 3",
  "Rondo 已交付新版本 v4",
];

function LiveStatuses() {
  const [idx, setIdx] = useState(0);
  const [ticks, setTicks] = useState(0);
  const [announced, setAnnounced] = useState(0);
  const [lastSpoken, setLastSpoken] = useState("");
  const msg = LIVE_MESSAGES[idx] ?? "";
  return (
    <div className="rd-stack rd-wide">
      <div className="rd-row">
        <button
          type="button"
          className="btn sm"
          onClick={() => setIdx((i) => (i + 1) % LIVE_MESSAGES.length)}
        >
          切换下一状态（触发播报）
        </button>
        <button type="button" className="btn sm" onClick={() => setTicks((t) => t + 1)}>
          模拟每秒走表重绘（不重复播报）
        </button>
      </div>
      <div className="rd-pane">
        <div className="rd-pane-body">
          <output aria-live="off">
            {msg}（已重绘 {ticks} 次）
          </output>
          <LiveStatus
            message={msg}
            announceOnly
            onAnnounce={(text) => {
              setAnnounced((n) => n + 1);
              setLastSpoken(text);
            }}
          />
        </div>
      </div>
      <span className="rd-note">
        实际触发读屏播报次数：{announced} · 最近播报：「{lastSpoken || msg}」
      </span>
    </div>
  );
}

/** WaitGame：长回合等待期间的可选轻量解压小游戏（捏泡泡、敲木鱼、扫雷）。 */
function WaitGames() {
  return (
    <div className="rd-stack" style={{ maxWidth: 520 }}>
      <WaitGame variant="paper" headline="正在制作第一版 · 第 2 步，共 4 步" />
      <span className="rd-note">
        聊天卡片中的入口由 WaitGameEntry 控制：回合进行满 30 秒且用户未关闭偏好时才出现入口按钮，不会自动展开。
      </span>
    </div>
  );
}

/** ExternalDocument 全家桶：多步外部文档导入/发布弹窗、目录浏览、摘要与进度。 */
const EXT_SPACES = [
  { id: "product", name: "产品知识库" },
  { id: "edu", name: "教研资料库" },
];

const EXT_TREE: Record<string, readonly ExternalDirectoryEntry[]> = {
  "product:": [
    { path: "2026-plan", name: "2026 规划", type: "dir" },
    { path: "notes", name: "评审纪要", type: "dir" },
    { path: "spec.md", name: "需求说明.md", type: "file" },
  ],
  "product:2026-plan": [
    { path: "2026-plan/q1.md", name: "第一季度目标.md", type: "file" },
    { path: "2026-plan/roadmap.md", name: "年度路线图.md", type: "file" },
  ],
  "product:notes": [{ path: "notes/review-04.md", name: "第 4 轮评审纪要.md", type: "file" }],
  "edu:": [{ path: "outline.md", name: "课程大纲.md", type: "file" }],
};

function ExternalDocuments() {
  const [open, setOpen] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [mode, setMode] = useState<"import" | "publish">("import");
  const [spaceId, setSpaceId] = useState("product");
  const [dir, setDir] = useState("");
  const [filePath, setFilePath] = useState<string | undefined>("spec.md");
  const [result, setResult] = useState("尚未提交");
  const entries = EXT_TREE[`${spaceId}:${dir}`] ?? [];
  const spaceName = EXT_SPACES.find((s) => s.id === spaceId)?.name ?? "未选择";

  return (
    <div className="rd-stack rd-wide">
      <div className="rd-row">
        <button type="button" className="btn primary" onClick={() => setOpen(true)}>
          <ExternalDocumentLogo size={16} />
          打开外部文档弹层
        </button>
        <SegmentedControl
          label="流转模式"
          size="sm"
          value={mode}
          onChange={setMode}
          options={[
            { value: "import", label: "导入文件" },
            { value: "publish", label: "发布到目录" },
          ]}
        />
        <label className="choice">
          <input
            type="checkbox"
            className="check"
            checked={narrow}
            onChange={(e) => setNarrow(e.target.checked)}
          />
          窄屏抽屉
        </label>
      </div>

      <ExternalDocumentProgress>正在同步外部文档索引…</ExternalDocumentProgress>

      {open ? (
        <ExternalDocumentDialog
          title={mode === "import" ? "从云文档导入参考" : "发布产物到云文档"}
          narrow={narrow}
          onClose={() => setOpen(false)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setOpen(false)}>
                取消
              </button>
              <button
                type="button"
                className="btn primary"
                disabled={mode === "import" && !filePath}
                onClick={() => {
                  setResult(
                    mode === "import"
                      ? `已导入：${spaceName} / ${filePath}`
                      : `已发布到：${spaceName} / ${dir || "根目录"}`,
                  );
                  setOpen(false);
                }}
              >
                {mode === "import" ? "确认导入" : "确认发布"}
              </button>
            </>
          }
        >
          <ExternalLocationPicker
            spaces={EXT_SPACES}
            spaceId={spaceId}
            directory={dir}
            entries={entries}
            filePath={filePath}
            onSpace={(id) => {
              setSpaceId(id);
              setDir("");
              setFilePath(undefined);
            }}
            onDirectory={(p) => {
              setDir(p);
              setFilePath(undefined);
            }}
            onFile={mode === "import" ? setFilePath : undefined}
          />
          <ExternalDocumentDetails
            rows={[
              { label: "目标空间", value: spaceName },
              { label: "目录路径", value: dir || "根目录" },
              {
                label: mode === "import" ? "选中文件" : "写入文件名",
                value: mode === "import" ? (filePath ?? "尚未选择") : "春季发布说明.md",
              },
            ]}
          />
        </ExternalDocumentDialog>
      ) : null}

      <span className="rd-note" aria-live="polite">
        反馈：{result}
      </span>
    </div>
  );
}

/** 活动流：支持切换「多执行者并行分叉与合入」与「单 Agent 进行中」，并演示宿主注入的确认插槽。 */
const ACTIVITY_AGENTS: ActivityAgent[] = [
  { id: "pm", name: "总控助手" },
  { id: "checkout", name: "支付执行者", runtime: "Cloud · 4C8G" },
  { id: "copy", name: "文案执行者", runtime: "SSH · node-2" },
  { id: "rondo", name: "Rondo" },
];

function ActivityLogs() {
  const [scene, setScene] = useState<"multi" | "single">("multi");
  const [decision, setDecision] = useState<null | "approved" | "later">(null);
  const [picked, setPicked] = useState("点击行内文件或 PR 徽标试试");

  const multiEntries: ActivityEntry[] = [
    {
      id: "m1",
      group: "计划",
      kind: "read",
      agent: "pm",
      action: "读取了需求文档",
      chip: {
        label: "定价页需求.md",
        icon: <FileText size={13} />,
        onClick: () => setPicked("打开了「定价页需求.md」"),
      },
      at: "09:12",
    },
    {
      id: "m2",
      group: "计划",
      kind: "tool",
      agent: "pm",
      action: "将支付与文案两项子任务交给并行执行者",
      at: "09:14",
    },
    {
      id: "m3",
      group: "构建",
      kind: "edit",
      agent: "checkout",
      thread: "checkout",
      action: "更新了套餐配置",
      chip: {
        label: "checkout.ts",
        icon: <FileCode2 size={13} />,
        onClick: () => setPicked("定位到 checkout.ts"),
      },
      after: "+62 -8",
      at: "09:15",
    },
    {
      id: "m4",
      group: "构建",
      kind: "message",
      agent: "copy",
      thread: "copy",
      action: "补充了年付切换说明",
      quote: "保留了年付优惠切换，并把省下的金额放在主价旁，方便直接对比。",
      at: "09:16",
    },
    {
      id: "m5",
      group: "验证",
      kind: "tool",
      agent: "pm",
      merges: ["checkout", "copy"],
      action: "合并两路改动到",
      chip: {
        label: "PR #482",
        icon: <GitPullRequest size={13} />,
        onClick: () => setPicked("查看 PR #482 变更"),
      },
      at: "09:18",
    },
    {
      id: "m6",
      group: "验证",
      kind: "error",
      agent: "pm",
      status: "failed",
      action: "首次运行回归测试",
      badge: { label: "2/12 未通过", tone: "bad" },
      at: "09:19",
    },
    {
      id: "m7",
      group: "验证",
      kind: "edit",
      agent: "pm",
      action: "修复了币种格式",
      chip: { label: "format.ts", icon: <FileCode2 size={13} /> },
      after: "+6 -2",
      at: "09:20",
    },
    {
      id: "m8",
      group: "验证",
      kind: "test",
      agent: "pm",
      action: "重新运行回归测试",
      badge: { label: "12/12 通过", tone: "ok" },
      at: "09:21",
    },
    {
      id: "m9",
      group: "交付",
      kind: "ask",
      agent: "pm",
      action: "准备发布新版到生产环境",
      chip: { label: "pricing-v2", icon: <Terminal size={13} /> },
      quote: "12 项回归检查全部通过，PR #482 已就绪，是否现在发布？",
      answer:
        decision === "approved"
          ? "你已批准发布"
          : decision === "later"
            ? "已选择暂不发布"
            : undefined,
      at: "09:22",
    },
    ...(decision === "approved"
      ? [
          {
            id: "m10",
            group: "交付",
            kind: "done" as const,
            agent: "pm",
            action: "已发布",
            chip: { label: "pricing-v2", icon: <Terminal size={13} /> },
            after: "到生产环境",
            at: "09:23",
          },
        ]
      : []),
  ];

  const singleEntries: ActivityEntry[] = [
    {
      id: "s1",
      group: "审校",
      kind: "read",
      agent: "rondo",
      action: "核对了 3 条未解决意见",
      chip: { label: "讲义 · v3", icon: <FileText size={13} /> },
      at: "14:02",
    },
    {
      id: "s2",
      group: "改稿",
      kind: "edit",
      agent: "rondo",
      action: "重写了第 2 节例题解析",
      after: "+38 -14",
      at: "14:03",
    },
    {
      id: "s3",
      group: "改稿",
      kind: "tool",
      agent: "rondo",
      status: "running",
      action: "正在核对术语一致性并生成 v4 预览…",
      at: "14:04",
    },
  ];

  return (
    <div className="rd-stack rd-form">
      <div className="rd-row">
        <div className="seg" role="tablist" aria-label="活动流场景">
          <button
            type="button"
            role="tab"
            aria-selected={scene === "multi"}
            className={scene === "multi" ? "on" : undefined}
            onClick={() => setScene("multi")}
          >
            多执行者分叉与合入
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scene === "single"}
            className={scene === "single" ? "on" : undefined}
            onClick={() => setScene("single")}
          >
            单 Agent 进行中
          </button>
        </div>
        {scene === "multi" && decision && (
          <button type="button" className="btn ghost sm" onClick={() => setDecision(null)}>
            重置确认态
          </button>
        )}
      </div>

      <ActivityLog
        entries={scene === "multi" ? multiEntries : singleEntries}
        agents={ACTIVITY_AGENTS}
        task={scene === "multi" ? "上线定价页" : "回合 #4 · 修订讲义"}
        renderActions={(entry) =>
          entry.kind === "ask" ? (
            <>
              <button
                type="button"
                className="btn primary sm"
                onClick={() => setDecision("approved")}
              >
                批准发布
              </button>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => setDecision("later")}
              >
                暂不发布
              </button>
            </>
          ) : null
        }
      />
      <span className="rd-note" aria-live="polite">
        交互反馈：{picked}
      </span>
    </div>
  );
}

/** Reveal：平滑高度过渡与 inert 保护；收起时自动把内部焦点归还给触发器。 */
function Reveals() {
  const [visibility, setVisibility] = useState<"all" | "picked">("all");
  const [members, setMembers] = useState("王敏、陈一");
  return (
    <div className="rd-stack rd-wide">
      <div className="rd-row" role="radiogroup" aria-label="可见范围">
        <label className="choice">
          <input
            type="radio"
            className="radio"
            name="demo-reveal-vis"
            checked={visibility === "all"}
            onChange={() => setVisibility("all")}
          />
          所有人可见
        </label>
        <label className="choice">
          <input
            type="radio"
            className="radio"
            name="demo-reveal-vis"
            checked={visibility === "picked"}
            aria-controls="demo-reveal-pick"
            aria-expanded={visibility === "picked"}
            onChange={() => setVisibility("picked")}
          />
          指定成员可见
        </label>
      </div>

      <Reveal open={visibility === "picked"} id="demo-reveal-pick">
        <div className="rd-pane">
          <div className="rd-pane-body rd-stack">
            <label htmlFor="demo-reveal-input" className="rd-label">
              允许查看的成员
            </label>
            <input
              id="demo-reveal-input"
              className="field"
              value={members}
              onChange={(e) => setMembers(e.target.value)}
            />
            <div className="rd-row">
              <button
                type="button"
                className="btn sm"
                onClick={() => setVisibility("all")}
              >
                收起并测试焦点归还
              </button>
            </div>
          </div>
        </div>
      </Reveal>

      <span className="rd-note">
        收起后内部输入框与按钮设为 inert（跳过 Tab 顺序）；若收起时焦点在内部，自动归还到触发单选。
      </span>
    </div>
  );
}

/** 行内对比与变更摘要：支持切换行内/分栏模式、逐条采纳/保留原文/撤销。 */
const SUMMARY_ITEMS: ChangeSummaryItem[] = [
  {
    id: "f1",
    name: "定价说明.md",
    kind: "modified",
    detail: "调整免费试用口径并补充年付退款条款",
    added: 18,
    removed: 6,
  },
  {
    id: "f2",
    name: "PricingTable.tsx",
    kind: "added",
    detail: "新增年付切换与节省提示",
    added: 184,
    removed: 0,
  },
  { id: "m1", name: "免费试用天数", kind: "modified", before: "7 天", after: "14 天" },
  { id: "m2", name: "旧版促销横幅", kind: "removed", detail: "按合规审意见下线" },
];

const BASE_DIFFS: DiffChange[] = [
  {
    id: "d1",
    location: "第 1 段 · 副标题",
    note: "按意见 #3 调整试用口径",
    before: "提供 7 天免费试用，无需绑卡，随时取消。",
    after: "提供 14 天完整功能试用，到期前三天邮件提醒，随时取消。",
  },
  {
    id: "d2",
    location: "第 3 段 · 退款条款",
    note: "合规审建议写明退款时限",
    before: "年付订单开通后不支持中途退款。",
    after: "年付订单开通 14 天内支持全额退款，逾期按剩余整月折算。",
  },
];

function InlineDiffs() {
  const [mode, setMode] = useState<"inline" | "compare">("inline");
  const [resolutions, setResolutions] = useState<Record<string, DiffResolution>>({});
  const [picked, setPicked] = useState("点击摘要行可联动跳转到对应段落");

  const changes = BASE_DIFFS.map((c) => ({
    ...c,
    resolution: resolutions[c.id] ?? "pending",
  }));

  const setOne = (id: string, next: DiffResolution) =>
    setResolutions((prev) => ({ ...prev, [id]: next }));

  return (
    <div className="rd-stack rd-form">
      <ChangeSummary
        items={SUMMARY_ITEMS}
        version="v3 → v4"
        onSelect={(item) => setPicked(`已选中「${item.name}」`)}
      />
      <InlineDiff
        changes={changes}
        mode={mode}
        title="文案变更对照"
        headerEnd={
          <div className="seg" role="tablist" aria-label="对比视图">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "inline"}
              className={mode === "inline" ? "on" : undefined}
              onClick={() => setMode("inline")}
            >
              行内
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "compare"}
              className={mode === "compare" ? "on" : undefined}
              onClick={() => setMode("compare")}
            >
              分栏
            </button>
          </div>
        }
        renderActions={(c) => {
          const state = c.resolution ?? "pending";
          if (state !== "pending") {
            return (
              <button type="button" className="btn ghost sm" onClick={() => setOne(c.id, "pending")}>
                撤销决定
              </button>
            );
          }
          return (
            <>
              <button
                type="button"
                className="btn primary sm"
                onClick={() => setOne(c.id, "accepted")}
              >
                采纳改动
              </button>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => setOne(c.id, "rejected")}
              >
                保留原文
              </button>
            </>
          );
        }}
      />
      <span className="rd-note" aria-live="polite">
        {picked}
      </span>
    </div>
  );
}

/** 决策卡：演示单选分岔 + 自填一句（提交后收束成一行摘要）以及多选确认态。 */
const BRANCH_OPTIONS: DecisionOption[] = [
  {
    id: "annual",
    label: "保留年付切换",
    description: "在现有定价卡上方放月付/年付切换，改动小、不破坏已有对比结构。",
    recommended: true,
    meta: "约 5 分钟",
  },
  {
    id: "split",
    label: "拆成独立价格页",
    description: "个人版与团队版分开展示，信息更舒展，需要重做移动端导航。",
    meta: "约 15 分钟",
  },
  {
    id: "keep",
    label: "维持 v3 结构，仅更新数字",
    description: "不动页面布局，只替换套餐价格与试用天数。",
  },
];

const CHECK_OPTIONS: DecisionOption[] = [
  { id: "mobile", label: "补跑 390px 移动端截图检查", description: "核对无横向滚动" },
  { id: "copy", label: "同步更新对外文案 FAQ", description: "补齐 14 天退款说明" },
  { id: "staging", label: "发布前先部署到预览环境", recommended: true },
];

function DecisionCards() {
  const [resolved, setResolved] = useState<DecisionResolved | undefined>(undefined);
  const [multiLog, setMultiLog] = useState("尚未提交多选");

  return (
    <div className="rd-stack rd-form">
      <DecisionCard
        title="定价页采用哪种结构？"
        badge="方案分岔"
        tone="warn"
        description="两版布局都能兼容移动端，选定后我会直接按对应方案出 v4。"
        options={BRANCH_OPTIONS}
        allowCustom
        customPlaceholder="或者自己写一句方向要求…"
        resolved={resolved}
        resolvedAction={
          <button type="button" className="btn ghost sm" onClick={() => setResolved(undefined)}>
            重新选择
          </button>
        }
        secondaryAction={
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => setResolved({ label: "暂缓决定，稍后再看", by: "刚刚" })}
          >
            稍后再说
          </button>
        }
        onSubmit={({ selectedIds, customText }) => {
          const pickedLabel =
            BRANCH_OPTIONS.find((o) => o.id === selectedIds[0])?.label ?? customText;
          setResolved({
            label: pickedLabel,
            detail: selectedIds[0] && customText ? `补充：${customText}` : undefined,
            by: "你 · 刚刚",
          });
        }}
      />

      <DecisionCard
        title="本轮交付前还要顺手做哪些收尾？"
        badge="多选"
        options={CHECK_OPTIONS}
        multiple
        defaultSelectedIds={["staging"]}
        confirmLabel="加入本轮"
        onSubmit={({ selectedIds }) => {
          const labels = CHECK_OPTIONS.filter((o) => selectedIds.includes(o.id)).map(
            (o) => o.label,
          );
          setMultiLog(`已选：${labels.join("、")}`);
        }}
      />
      <span className="rd-note" aria-live="polite">
        多选结果：{multiLog}
      </span>
    </div>
  );
}

/** 审批与任务收件箱：演示状态筛选、列表/看板切换、原地展开与宿主动作插槽。 */
const INITIAL_INBOX: ApprovalInboxItem[] = [
  {
    id: "in-1",
    title: "合并 PR #482 到 main",
    description: "定价页年付切换与币种格式修复，12/12 回归检查全部通过。",
    status: "waiting",
    source: "PM · 定价页",
    runtime: "Cloud · 4C8G",
    risk: "high",
    time: "2 分钟前",
    metrics: ["4 个文件", "+190 -8"],
    preview: "合并后将自动触发生产环境发布，建议核对年付折扣文案。",
    steps: [
      { label: "完成 checkout.ts 与定价说明修改", time: "09:16" },
      { label: "修复币种格式并重跑回归测试 12/12 通过", time: "09:21" },
    ],
  },
  {
    id: "in-2",
    title: "课件第 3 章合规核查",
    description: "检测到 2 处数据引用未标明出处，已暂停进入终审。",
    status: "failed",
    source: "合规审",
    risk: "medium",
    time: "8 分钟前",
    metrics: ["2 处待补来源"],
    preview: "第 3.2 节引用的行业调研比例缺少原始出处链接，可重试自动溯源或转人工补录。",
  },
  {
    id: "in-3",
    title: "同步 SSH 节点依赖缓存",
    description: "正在更新测试夹具与本地构建缓存。",
    status: "running",
    source: "执行者 · 依赖维护",
    runtime: "SSH · node-2",
    time: "已用 1m 20s",
    steps: [{ label: "拉取最新锁文件并校验依赖树", time: "09:22" }],
  },
  {
    id: "in-4",
    title: "生成讲义 v4 修订版",
    description: "已处理 3 条审校意见并附上逐条回执。",
    status: "done",
    source: "Rondo",
    time: "25 分钟前",
    metrics: ["3 条意见已解决"],
  },
];

function ApprovalInboxes() {
  const [items, setItems] = useState<ApprovalInboxItem[]>(INITIAL_INBOX);
  const [note, setNote] = useState("点击任意一行展开步骤，再试试批准、重试或切换看板");

  const updateStatus = (id: string, status: ApprovalInboxItem["status"], msg: string) => {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, status } : x)));
    setNote(msg);
  };

  return (
    <div className="rd-stack">
      <ApprovalInbox
        items={items}
        defaultExpandedId="in-1"
        renderActions={(item) => {
          if (item.status === "waiting") {
            return (
              <>
                <button
                  type="button"
                  className="btn primary sm"
                  onClick={() => updateStatus(item.id, "done", `已批准「${item.title}」`)}
                >
                  批准执行
                </button>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => updateStatus(item.id, "failed", `已退回「${item.title}」`)}
                >
                  驳回
                </button>
              </>
            );
          }
          if (item.status === "failed") {
            return (
              <button
                type="button"
                className="btn primary sm"
                onClick={() => updateStatus(item.id, "running", `已重新排队「${item.title}」`)}
              >
                重新执行
              </button>
            );
          }
          return (
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => setNote(`查看「${item.title}」详情`)}
            >
              打开详情
            </button>
          );
        }}
      />
      <div className="rd-row">
        <span className="rd-note" aria-live="polite">
          {note}
        </span>
        <button
          type="button"
          className="btn ghost sm"
          onClick={() => {
            setItems(INITIAL_INBOX);
            setNote("已重置演示列表");
          }}
        >
          重置
        </button>
      </div>
    </div>
  );
}

/** 变更账本：演示点击撤销后的级联预演、外部不可逆标示与原地确认。 */
const LEDGER_ENTRIES: LedgerEntry[] = [
  {
    id: "l-post",
    action: "在 #发布通知 发送上线公告",
    system: "通知",
    at: "09:24",
    detail: "已向 18 名团队成员推送消息",
    reversible: false,
    dependsOn: ["l-deploy"],
  },
  {
    id: "l-deploy",
    action: "部署预览环境",
    target: "pricing-v2",
    system: "Cloud",
    at: "09:23",
    change: ["v3.8", "v4.0-rc1"],
    dependsOn: ["l-merge"],
  },
  {
    id: "l-merge",
    action: "合并 PR #482",
    target: "年付切换与币种修复",
    system: "Git",
    at: "09:20",
    change: ["pricing-v2", "main"],
  },
  {
    id: "l-price",
    action: "更新套餐说明草稿",
    target: "定价说明.md",
    system: "文档",
    at: "09:16",
    change: ["7 天试用", "14 天试用"],
  },
];

function ActionLedgers() {
  const [undone, setUndone] = useState<string[]>([]);
  const [note, setNote] = useState("点「合并 PR #482」行的「撤销」，观察连带撤销与外部不可逆提示");

  return (
    <div className="rd-stack rd-form">
      <ActionLedger
        entries={LEDGER_ENTRIES}
        agent="总控助手"
        undoneIds={undone}
        onUndo={(ids) => {
          setUndone((prev) => [...new Set([...prev, ...ids])]);
          setNote(`已撤销 ${ids.length} 项（${ids.join("、")}）`);
        }}
        onRedo={(id) => {
          setUndone((prev) => prev.filter((x) => x !== id));
          setNote(`已重做 ${id}`);
        }}
      />
      <span className="rd-note" aria-live="polite">
        {note}
      </span>
    </div>
  );
}

/** 离席汇总：演示自动优先级排序（需要你 -> 失败 -> 已完成）与折成单行分隔线。 */
const AWAY_ITEMS: AwaySummaryItem[] = [
  { id: "a-done", kind: "done", text: "生成了定价页 v4 修订版", sub: "Rondo · 08:40", actionLabel: "查看" },
  { id: "a-fail", kind: "failed", text: "测试环境部署超时，未完成预检", sub: "Cloud · 09:05", actionLabel: "重试" },
  { id: "a-need", kind: "needs", text: "PR #482 已就绪，等你批准合并", sub: "总控助手 · 09:20", actionLabel: "去确认" },
];

function AwaySummaries() {
  const [picked, setPicked] = useState("点击任意条目跳转到对应位置，或点「知道了」折成一行");
  return (
    <div className="rd-stack rd-form">
      <AwaySummary
        items={AWAY_ITEMS}
        since="过去 3 小时"
        onSelect={(item) => setPicked(`已定位到：「${item.text}」`)}
        onDismissChange={(folded) => setPicked(folded ? "已折成单行分隔线，随时可再展开" : "已重新展开离席汇总")}
      />
      <span className="rd-note" aria-live="polite">
        {picked}
      </span>
    </div>
  );
}

/** 溯源引用与来源列表：演示正文角标与下方来源列表双向联动，以及「原文未提及」警示。 */
const DEMO_SOURCES: CitationSource[] = [
  {
    id: "src-1",
    title: "退款与续费规则.md",
    location: "第 3.2 条",
    excerpt: "年付订单开通 14 天内支持全额退款，逾期按剩余整月折算退还。",
    match: "14 天内支持全额退款",
  },
  {
    id: "src-2",
    title: "定价页需求.md",
    location: "套餐对比",
    excerpt: "专业版与团队版均提供 14 天完整功能试用，到期前三天邮件提醒。",
    match: "14 天完整功能试用",
  },
  {
    id: "src-3",
    title: "价格页草稿.md",
    location: "备注栏",
    excerpt: "未查到关于企业定制版折扣上限的明确约定，请人工复核。",
    status: "missing",
  },
];

function Citations() {
  const [activeId, setActiveId] = useState<string | null>("src-1");
  return (
    <div className="rd-stack rd-form">
      <p style={{ margin: 0, lineHeight: 1.75 }}>
        新版定价方案为所有套餐提供 14 天完整功能试用
        <Citation
          label="2"
          sourceTitle="定价页需求.md"
          active={activeId === "src-2"}
          onClick={() => setActiveId("src-2")}
        />
        ；年付订单开通 14 天内支持全额退款
        <Citation
          label="1"
          sourceTitle="退款与续费规则.md"
          active={activeId === "src-1"}
          onClick={() => setActiveId("src-1")}
        />
        ；企业定制版可提供最高 7 折年付优惠
        <Citation
          label="3"
          sourceTitle="价格页草稿.md"
          missing
          active={activeId === "src-3"}
          onClick={() => setActiveId("src-3")}
        />
        。
      </p>
      <SourceList
        sources={DEMO_SOURCES}
        activeId={activeId}
        onSelect={(s) => setActiveId(s.id)}
      />
    </div>
  );
}

function CopyButtons() {
  return (
    <div className="rd-row">
      <CopyButton value="pnpm --filter band-design test" label="复制命令" />
      <CopyButton value="bd_live_9f2a" label="复制令牌" variant="subtle" />
      <CopyButton value="https://band.example/share/42" ariaLabel="复制链接" />
    </div>
  );
}

function FileReferences() {
  const [picked, setPicked] = useState("点击任意引用芯片查看完整路径");
  return (
    <div className="rd-stack rd-form">
      <p style={{ margin: 0, lineHeight: 1.8 }}>
        已修改{" "}
        <FileReference
          path="src/components/citation/Citation.tsx"
          line={42}
          endLine={68}
          change="modified"
          onClick={() => setPicked("打开 src/components/citation/Citation.tsx:42-68")}
        />
        ，新增{" "}
        <FileReference
          path="src/components/tool-call/ToolCall.tsx"
          line={1}
          change="added"
          onClick={() => setPicked("打开 src/components/tool-call/ToolCall.tsx:1")}
        />
        ，并核对{" "}
        <FileReference
          path="docs/退款与续费规则.md"
          section="第 3.2 条"
          onClick={() => setPicked("打开 docs/退款与续费规则.md · 第 3.2 条")}
        />
        。
      </p>
      <span className="rd-note" aria-live="polite">
        {picked}
      </span>
    </div>
  );
}

function ToolCalls() {
  return (
    <div className="rd-stack rd-form">
      <ToolCall
        name="search_code"
        summary="src/components · Citation"
        status="done"
        duration="84ms"
        defaultOpen
        input={{ query: "Citation", scope: "src/components" }}
        output="命中 4 处：Citation.tsx、citation.css、citation.test.tsx、index.ts"
      />
      <ToolCall
        name="read_file"
        summary="src/styles/tokens.css"
        status="running"
      />
      <ToolCall
        name="fetch_schema"
        summary="https://api.example/schema.json"
        status="error"
        duration="410ms"
        error="请求超时：超过 400ms 未收到响应。"
      />
    </div>
  );
}

function CommandBlocks() {
  return (
    <div className="rd-stack rd-form">
      <CommandBlock
        command="pnpm test"
        cwd="web-app"
        exitCode={0}
        duration="1.4s"
        output={"✓ src/citation/citation.test.tsx (2)\n✓ src/tool-call/tool-call.test.tsx (2)\n全部 12 组测试已通过"}
      />
      <CommandBlock
        command="pnpm check"
        cwd="web-app"
        exitCode={2}
        stderr
        defaultOpen={false}
        output="src/demo.ts 第 18 行：类型不匹配。"
      />
    </div>
  );
}

function ConnectionBanners() {
  const [note, setNote] = useState("点击右侧操作按钮可触发重连或重新验证。");
  return (
    <div className="rd-stack rd-form">
      <ConnectionBanner state="connected" target="本地运行环境" latency="18ms" />
      <ConnectionBanner state="reconnecting" target="远端构建机" message="网络连接已断开，正在第 2 次重试" />
      <ConnectionBanner
        state="auth-expired"
        target="云端沙盒"
        action={{ label: "重新验证", onClick: () => setNote("已打开登录验证流程。") }}
      />
      <ConnectionBanner
        state="offline"
        target="本地运行环境"
        action={{ label: "重新连接", onClick: () => setNote("正在尝试重新连接本地运行环境。") }}
      />
      <span className="rd-note">{note}</span>
    </div>
  );
}

const DEMO_CODE_SNIPPET = `export function splitHighlight(text: string, match?: string) {
  if (!match || !match.trim()) return [{ text, hit: false }];
  const idx = text.indexOf(match);
  if (idx === -1) return [{ text, hit: false }];
  return [
    { text: text.slice(0, idx), hit: false },
    { text: match, hit: true },
    { text: text.slice(idx + match.length), hit: false },
  ];
}`;

function CodeBlocks() {
  return (
    <div className="rd-stack rd-form">
      <CodeBlock
        filename="src/components/Citation.tsx"
        language="ts"
        lineNumbers
        startLine={72}
        highlightLines={[74, 75]}
        collapseAfter={6}
        code={DEMO_CODE_SNIPPET}
      />
    </div>
  );
}

function PromptSuggestionsDemo() {
  const [picked, setPicked] = useState("点击任意建议填入草稿。");
  return (
    <div className="rd-stack rd-form">
      <PromptSuggestions
        title="追问建议"
        layout="chips"
        items={[
          { id: "1", label: "补齐边界单测" },
          { id: "2", label: "检查 390px 窄屏折行" },
          { id: "3", label: "核对无障碍焦点环" },
        ]}
        onSelect={(_item, prompt) => setPicked(`已填入：${prompt}`)}
      />
      <PromptSuggestions
        title="空会话起步"
        layout="list"
        items={[
          {
            id: "a",
            label: "梳理本周变更",
            description: "按模块汇总合并记录与风险项",
            prompt: "请按模块梳理本周所有变更并列出风险项",
          },
          {
            id: "b",
            label: "核查合规条款",
            description: "逐句反连原文依据并标出未提及项",
          },
        ]}
        onSelect={(_item, prompt) => setPicked(`已填入：${prompt}`)}
      />
      <span className="rd-note" aria-live="polite">
        {picked}
      </span>
    </div>
  );
}

function SelectionBars() {
  const [count, setCount] = useState(3);
  const total = 8;
  return (
    <div className="rd-stack rd-form">
      <div className="rd-row">
        <button type="button" className="btn sm" onClick={() => setCount((c) => Math.min(total, c + 1))}>
          多选一条
        </button>
        <button type="button" className="btn sm ghost" onClick={() => setCount(3)}>
          重置为 3 条
        </button>
      </div>
      <SelectionBar
        count={count}
        total={total}
        unit="份稿件"
        onSelectAll={() => setCount(total)}
        onClear={() => setCount(0)}
        actions={
          <>
            <button type="button" className="btn sm">
              导出
            </button>
            <button type="button" className="btn sm danger">
              归档
            </button>
          </>
        }
      />
      {count === 0 && <span className="rd-note">已取消全部选择，浮条自动隐藏。</span>}
    </div>
  );
}

function PropertyLists() {
  return (
    <div className="rd-stack rd-form">
      <PropertyList
        items={[
          { id: "owner", label: "负责人", value: "阿禾" },
          { id: "stage", label: "当前阶段", value: "评审门禁" },
          { id: "branch", label: "工作分支", value: "feat/citation", mono: true },
          { id: "duration", label: "本轮耗时", value: "2 分 17 秒", mono: true },
          { id: "note", label: "备注", value: "" },
        ]}
      />
    </div>
  );
}

function StatTiles() {
  return (
    <div className="rd-stack rd-form">
      <StatGrid>
        <StatTile label="本周交付" value={28} unit="项" delta="+14%" deltaTone="ok" note="较上周同期" />
        <StatTile label="平均首响" value={420} unit="ms" delta="-18%" deltaTone="ok" note="近 7 日中位数" />
        <StatTile label="累计回合" value={146} unit="轮" delta="持平" note="本周运行总数" />
        <StatTile label="失败率" value="0.4" unit="%" delta="+0.1%" deltaTone="bad" note="近 24 小时" />
      </StatGrid>
    </div>
  );
}

function BarLists() {
  const [picked, setPicked] = useState("点击任意一行查看选中回调。");
  return (
    <div className="rd-stack rd-form">
      <BarList
        sort
        items={[
          { id: "review", label: "代码审校", value: 48, displayValue: "48 次", note: "49%", tone: "accent" },
          { id: "doc", label: "文档写作", value: 31, displayValue: "31 次", note: "32%" },
          { id: "data", label: "数据分析", value: 19, displayValue: "19 次", note: "19%" },
        ]}
        onSelect={(item) => setPicked(`已选择：${item.label}（${item.displayValue}）。`)}
      />
      <span className="rd-note" aria-live="polite">
        {picked}
      </span>
    </div>
  );
}

function JsonTrees() {
  return (
    <div className="rd-stack rd-form">
      <JsonTree
        title="任务参数"
        defaultExpandDepth={1}
        data={{
          stage: "review",
          checks: ["syntax", "contrast", "motion"],
          limits: { timeoutMs: 3000, retries: 2 },
          dryRun: false,
        }}
      />
    </div>
  );
}

function FileIcons() {
  const sample = ["Citation.tsx", "config.json", "季度统计.csv", "发布说明.md", "封面.png", "archive.zip", "assets/"];
  return (
    <div className="rd-row">
      {sample.map((name) => (
        <span key={name} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <FileIcon name={name} tile />
          <span className="rd-note">{name}</span>
        </span>
      ))}
    </div>
  );
}

const DEMO_PREVIEW_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270" viewBox="0 0 480 270"><rect width="480" height="270" fill="#f3f3f1"/><rect x="24" y="24" width="110" height="222" rx="10" fill="#ffffff"/><rect x="150" y="24" width="306" height="222" rx="10" fill="#ffffff"/><rect x="174" y="52" width="160" height="14" rx="4" fill="#1b1b1a"/><rect x="174" y="80" width="240" height="10" rx="4" fill="#a8a9ae"/><rect x="174" y="100" width="200" height="10" rx="4" fill="#a8a9ae"/></svg>',
  );

function ImagePreviews() {
  return (
    <div className="rd-stack rd-form">
      <ImagePreview
        src={DEMO_PREVIEW_SVG}
        alt="项目页双栏草图"
        caption="点击缩略图打开灯箱缩放，按 Esc 关闭。"
        width="260px"
      />
    </div>
  );
}

function MemoryChips() {
  const [list, setList] = useState([
    { id: "m1", scope: "工坊", label: "正式书面语规范", detail: "不使用口语与感叹号" },
    { id: "m2", scope: "项目", label: "定价页主色约束", detail: "主按钮保持墨色" },
  ]);
  const [note, setNote] = useState("点击记忆查看详情，或点击关闭图标移除。");
  return (
    <div className="rd-stack rd-form">
      <div className="rd-row">
        {list.map((m) => (
          <MemoryChip
            key={m.id}
            scope={m.scope}
            label={m.label}
            detail={m.detail}
            onClick={() => setNote(`${m.scope}记忆：${m.detail}。`)}
            onRemove={() => setList((prev) => prev.filter((x) => x.id !== m.id))}
          />
        ))}
        {list.length === 0 && (
          <button
            type="button"
            className="btn sm ghost"
            onClick={() =>
              setList([
                { id: "m1", scope: "工坊", label: "正式书面语规范", detail: "不使用口语与感叹号" },
                { id: "m2", scope: "项目", label: "定价页主色约束", detail: "主按钮保持墨色" },
              ])
            }
          >
            恢复示例记忆
          </button>
        )}
      </div>
      <span className="rd-note">{note}</span>
    </div>
  );
}

function SelectionBubbles() {
  const [note, setNote] = useState("点击浮泡内动作按钮触发原地交互。");
  return (
    <div className="rd-stack rd-form">
      <SelectionBubble
        actions={[
          { id: "comment", label: "提意见", primary: true, onSelect: () => setNote("已打开原地意见框。") },
          { id: "quote", label: "引用", onSelect: () => setNote("已将选中片段插入发送框。") },
          { id: "copy", label: "复制", onSelect: () => setNote("已复制选中文本。") },
        ]}
      />
      <span className="rd-note">{note}</span>
    </div>
  );
}

function AgentCards() {
  return (
    <div className="rd-stack rd-form">
      <AgentCard
        id="rondo"
        name="Rondo"
        role="主笔"
        status="working"
        task="正在整理第 2 节发布说明并核对引用来源"
        meta="2 分 10 秒"
        actions={
          <button type="button" className="btn sm ghost">
            查看轨迹
          </button>
        }
      />
      <AgentCard
        id="reviewer"
        name="合规审校"
        role="条款核查"
        status="needs"
        surface="card"
        task="发现 1 处条款缺少原文出处，待确认是否保留"
        meta="待处理"
        actions={
          <button type="button" className="btn sm">
            查看位置
          </button>
        }
      />
    </div>
  );
}

function EditableTexts() {
  const [title, setTitle] = useState("春季发布说明");
  return (
    <div className="rd-stack rd-form">
      <EditableText value={title} ariaLabel="文档标题" onCommit={setTitle} />
      <EditableText value="只读归档标题" ariaLabel="归档标题" disabled onCommit={() => {}} />
      <span className="rd-note">当前标题：{title}</span>
    </div>
  );
}

function Accordions() {
  return (
    <div className="rd-stack rd-form">
      <Accordion
        defaultOpenIds={["scope"]}
        items={[
          {
            id: "scope",
            title: "适用范围",
            meta: "3 条",
            content: "适用于所有公开工坊、内置面板与阅读页，样式严格复用设计令牌。",
          },
          {
            id: "motion",
            title: "动效节拍",
            content: "统一采用 125ms / 250ms / 500ms / 2s 四档节拍与 --ease 缓动。",
          },
          {
            id: "locked",
            title: "已锁定项",
            content: "不可展开",
            disabled: true,
          },
        ]}
      />
    </div>
  );
}

function Timers() {
  return (
    <div className="rd-row">
      <Timer elapsedMs={137_000} format="clock" ariaLabel="钟表耗时" />
      <Timer elapsedMs={137_000} format="zh" running showGlyph ariaLabel="运行耗时" />
      <Timer elapsedMs={3_725_000} format="clock" />
    </div>
  );
}

function Trees() {
  const [selected, setSelected] = useState("app");
  return (
    <div className="rd-stack rd-form">
      <Tree
        showFileIcon
        defaultExpandedIds={["src", "components"]}
        selectedId={selected}
        onSelect={(n) => setSelected(n.id)}
        nodes={[
          {
            id: "src",
            label: "src",
            children: [
              { id: "app", label: "App.tsx", meta: "2.4 KB" },
              {
                id: "components",
                label: "components",
                children: [
                  { id: "header", label: "Header.tsx", meta: "1.8 KB" },
                  { id: "sidebar", label: "Sidebar.tsx", meta: "3.1 KB" },
                ],
              },
              { id: "styles", label: "styles.css", meta: "980 B" },
            ],
          },
          { id: "readme", label: "README.md", meta: "4.2 KB" },
        ]}
      />
      <span className="rd-note">当前选中节点：{selected}</span>
    </div>
  );
}

function Outlines() {
  const [active, setActive] = useState("tokens");
  return (
    <div className="rd-stack rd-form">
      <Outline
        title="本页目录"
        activeId={active}
        onSelect={(item) => setActive(item.id)}
        items={[
          { id: "overview", label: "概览", level: 1 },
          { id: "tokens", label: "设计令牌", level: 2 },
          { id: "colors", label: "语义色彩", level: 3 },
          { id: "motion", label: "动效节拍", level: 2 },
          { id: "examples", label: "交互示例", level: 1 },
        ]}
      />
    </div>
  );
}

function OverflowLists() {
  const tags = ["设计规范", "代码审校", "数据看板", "深色模式", "多端适配", "无障碍"];
  return (
    <div className="rd-stack rd-form">
      <OverflowList
        items={tags}
        maxVisible={3}
        getKey={(t) => t}
        renderItem={(t) => <span className="chip">{t}</span>}
      />
    </div>
  );
}

function Toggles() {
  const [pinned, setPinned] = useState(true);
  const [opts, setOpts] = useState<string[]>(["wrap"]);
  return (
    <div className="rd-stack rd-form">
      <div className="rd-row">
        <Toggle pressed={pinned} onPressedChange={setPinned}>
          置顶此项
        </Toggle>
        <Toggle defaultPressed tone="neutral">
          仅看未处理
        </Toggle>
        <Toggle disabled>不可切换</Toggle>
      </div>
      <ToggleGroup
        ariaLabel="代码显示选项"
        value={opts}
        onChange={setOpts}
        items={[
          { value: "wrap", label: "自动换行" },
          { value: "lines", label: "显示行号" },
          { value: "diff", label: "高亮变更" },
        ]}
      />
    </div>
  );
}

function NumberFields() {
  const [retries, setRetries] = useState(3);
  const [timeout, setTimeoutVal] = useState(30);
  return (
    <div className="rd-row">
      <NumberField
        value={retries}
        min={0}
        max={10}
        step={1}
        unit="次"
        ariaLabel="最大重试次数"
        onChange={setRetries}
      />
      <NumberField
        value={timeout}
        min={5}
        max={120}
        step={5}
        unit="秒"
        ariaLabel="超时时间"
        onChange={setTimeoutVal}
      />
      <NumberField value={2} ariaLabel="锁定并发数" disabled onChange={() => {}} />
    </div>
  );
}

function Sliders() {
  const [temp, setTemp] = useState(0.7);
  const [scale, setScale] = useState(80);
  return (
    <div className="rd-stack rd-form">
      <Slider
        label="采样温度"
        value={temp}
        min={0}
        max={2}
        step={0.1}
        showBounds
        formatValue={(v) => v.toFixed(1)}
        onChange={setTemp}
      />
      <Slider
        label="内容密度"
        value={scale}
        min={50}
        max={120}
        step={5}
        formatValue={(v) => `${v}%`}
        onChange={setScale}
      />
      <Slider label="锁定权重" value={40} disabled formatValue={(v) => `${v}%`} onChange={() => {}} />
    </div>
  );
}

function DisplayOptionsDemo() {
  const [view, setView] = useState("list");
  const [sort, setSort] = useState("updated");
  const [fields, setFields] = useState([
    { key: "owner", label: "负责人", visible: true },
    { key: "stage", label: "当前阶段", visible: true },
    { key: "updated", label: "更新时间", visible: false },
  ]);
  return (
    <div className="rd-stack rd-form" style={{ minHeight: 240 }}>
      <div className="rd-row">
        <DisplayOptions
          align="start"
          views={[
            { value: "list", label: "列表" },
            { value: "grid", label: "网格" },
          ]}
          view={view}
          onViewChange={setView}
          sortOptions={[
            { value: "updated", label: "最近更新" },
            { value: "name", label: "按名称" },
          ]}
          sortBy={sort}
          onSortChange={setSort}
          fields={fields}
          onToggleField={(k, visible) =>
            setFields((prev) => prev.map((f) => (f.key === k ? { ...f, visible } : f)))
          }
          onReset={() => {
            setView("list");
            setSort("updated");
            setFields([
              { key: "owner", label: "负责人", visible: true },
              { key: "stage", label: "当前阶段", visible: true },
              { key: "updated", label: "更新时间", visible: false },
            ]);
          }}
        />
        <span className="rd-note">
          视图：{view === "list" ? "列表" : "网格"} · 排序：{sort === "updated" ? "最近更新" : "按名称"}
        </span>
      </div>
    </div>
  );
}

function UsageForecasts() {
  return (
    <div className="rd-stack rd-form">
      <UsageForecast
        label="本月调用额度"
        used={620}
        projected={180}
        limit={1000}
        formatValue={(v) => `${v} 次`}
        note="距周期重置还有 6 天"
      />
      <UsageForecast
        label="单轮上下文预算"
        used={84}
        projected={28}
        limit={100}
        surface="sunk"
        formatValue={(v) => `${v}k`}
        note="预计超出单轮上限"
      />
    </div>
  );
}

function Blockquotes() {
  return (
    <div className="rd-stack rd-form">
      <Blockquote source="界面边界规范" tone="accent">
        从页面背景往里数，最多出现一圈闭合边框；大框套小框只会增加噪声。
      </Blockquote>
      <Blockquote source="发布审校记录 · 第 2 轮">
        正式文案保持书面语，不在状态标签或提示条里使用口语与感叹号。
      </Blockquote>
    </div>
  );
}

function AsyncStates() {
  const [status, setStatus] = useState<AsyncStatus>("ready");
  return (
    <div className="rd-stack rd-form">
      {/* biome-ignore lint/a11y/useSemanticElements: Band Design 的 .seg 是按钮组 */}
      <div className="seg" role="group" aria-label="切换异步状态">
        {(
          [
            ["ready", "就绪"],
            ["loading", "加载中"],
            ["empty", "空态"],
            ["error", "读取失败"],
          ] as const
        ).map(([k, label]) => (
          <button key={k} type="button" aria-pressed={status === k} onClick={() => setStatus(k)}>
            {label}
          </button>
        ))}
      </div>
      <AsyncState
        status={status}
        emptyTitle="尚无评审记录"
        emptyDescription="发起一次评审后，相关记录会自动出现在这里。"
        emptyAction={
          <button type="button" className="btn sm" onClick={() => setStatus("ready")}>
            载入示例记录
          </button>
        }
        errorMessage="无法读取评审记录，请检查网络连接。"
        onRetry={() => setStatus("ready")}
      >
        <div className="rd-note">已加载 3 条最新评审记录，所有检查项均为通过。</div>
      </AsyncState>
    </div>
  );
}

function CommandPalettes() {
  const [last, setLast] = useState("点击或按 Enter 执行一条命令。");
  return (
    <div className="rd-stack rd-form">
      <CommandPalette
        onSelect={(item) => setLast(`已执行命令：${item.label}（${item.id}）。`)}
        items={[
          { id: "new-doc", label: "新建发布说明", group: "文档", shortcut: "⌘N", icon: <Icon icon={FileText} size={16} /> },
          { id: "review-diff", label: "查看待审变更", group: "文档", shortcut: "G D", icon: <Icon icon={GitPullRequest} size={16} /> },
          { id: "project-settings", label: "打开项目设置", group: "导航", keywords: "config", shortcut: "⌘,", icon: <Icon icon={SlidersHorizontal} size={16} /> },
          { id: "archived", label: "清空历史归档", group: "导航", disabled: true },
        ]}
      />
      <span className="rd-note">{last}</span>
    </div>
  );
}

function DatePickers() {
  const [date, setDate] = useState<string | null>("2026-10-16");
  return (
    <div className="rd-stack rd-form">
      <DatePicker value={date} onChange={setDate} ariaLabel="截止日期" />
      <Calendar value={date} onChange={setDate} />
      <span className="rd-note">已选 ISO 日期：{date ?? "未选择"}</span>
    </div>
  );
}

function ScrollAreas() {
  const rows = Array.from({ length: 18 }, (_, i) => `修订记录 #${18 - i} · 调整组件动效节拍与焦点环`);
  return (
    <div className="rd-stack rd-form">
      <ScrollArea maxHeight="168px" ariaLabel="修订记录列表">
        <div style={{ display: "grid", gap: 6, paddingRight: 12 }}>
          {rows.map((text) => (
            <div key={text} className="rd-note" style={{ color: "var(--ink)" }}>
              {text}
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

function Listboxes() {
  const [selected, setSelected] = useState<string[]>(["comment", "mention"]);
  return (
    <div className="rd-stack rd-form">
      <Listbox
        multiple
        ariaLabel="通知订阅事件"
        value={selected}
        onChange={setSelected}
        options={[
          { value: "comment", label: "新增评审意见", meta: "实时" },
          { value: "mention", label: "提及我时提醒", meta: "实时" },
          { value: "approve", label: "文档批准通过", meta: "汇总" },
          { value: "archive", label: "项目归档通知", disabled: true },
        ]}
      />
      <span className="rd-note">已选：{selected.join("、") || "无"}</span>
    </div>
  );
}

function EmptyValues() {
  return (
    <div className="rd-stack rd-form">
      <PropertyList
        items={[
          { id: "owner", label: "负责人", value: "王敏" },
          { id: "due", label: "截止日期", value: <EmptyValue label="未设置截止日期" /> },
          { id: "milestone", label: "关联里程碑", value: <EmptyValue label="暂无关联里程碑" /> },
        ]}
      />
    </div>
  );
}

function DateTimeInputs() {
  const [date, setDate] = useState<string | null>("2026-10-16");
  const [time, setTime] = useState<string | null>("14:30");
  return (
    <div className="rd-stack rd-form">
      <div className="rd-row">
        <DateInput value={date} onChange={setDate} ariaLabel="发布日期" />
        <TimeInput value={time} onChange={setTime} ariaLabel="发布时刻" />
      </div>
      <DateTimeInput
        date={date}
        onDateChange={setDate}
        time={time}
        onTimeChange={setTime}
        ariaLabel="定时发布时间"
      />
      <span className="rd-note">
        当前值：{date ?? "未填日期"} {time ?? "未填时刻"}
      </span>
    </div>
  );
}

function Toolbars() {
  const [note, setNote] = useState("使用 ← / → 方向键在工具栏按钮间移动。");
  return (
    <div className="rd-stack rd-form">
      <Toolbar ariaLabel="文档操作工具栏" surface="sunk">
        <ToolbarGroup ariaLabel="常用编辑">
          <ToolbarButton onClick={() => setNote("已复制正文内容。")}>
            <Icon icon={Copy} size={16} />
            复制
          </ToolbarButton>
          <ToolbarButton onClick={() => setNote("已打开审校记录。")}>
            <Icon icon={FileText} size={16} />
            审校
          </ToolbarButton>
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarGroup ariaLabel="状态与清理">
          <ToolbarButton variant="primary" onClick={() => setNote("已提交当前版本。")}>
            <Icon icon={Check} size={16} />
            提交
          </ToolbarButton>
          <ToolbarButton ariaLabel="删除草稿" onClick={() => setNote("已请求删除草稿。")}>
            <Icon icon={Trash2} size={16} />
          </ToolbarButton>
        </ToolbarGroup>
      </Toolbar>
      <span className="rd-note">{note}</span>
    </div>
  );
}

function NavMenus() {
  const [picked, setPicked] = useState("悬停或按回车展开分级导航面板。");
  return (
    <div className="rd-stack rd-form">
      <NavMenu
        ariaLabel="示例顶栏导航"
        items={[
          {
            id: "guide",
            label: "规范",
            links: [
              {
                label: "颜色与表面",
                href: "#color",
                description: "白页、浅灰托底与单层边界的配比。",
                onSelect: () => setPicked("已前往「颜色与表面」"),
              },
              {
                label: "动效节拍",
                href: "#motion",
                description: "基于 120 BPM 的十六分音符与八分音符时长。",
                onSelect: () => setPicked("已前往「动效节拍」"),
              },
            ],
          },
          {
            id: "plugins",
            label: "插件指南",
            links: [
              {
                label: "视图与面板",
                href: "#panels",
                description: "三栏排布、栏缝拖拽与窄屏折叠约定。",
                onSelect: () => setPicked("已前往「视图与面板」"),
              },
              {
                label: "浮层与层级",
                href: "#layers",
                description: "顶层弹窗、焦点回归与 Esc 收起顺序。",
                onSelect: () => setPicked("已前往「浮层与层级」"),
              },
            ],
          },
          {
            id: "changelog",
            label: "更新日志",
            href: "#changelog",
            onSelect: () => setPicked("已直达「更新日志」"),
          },
        ]}
      />
      <span className="rd-note">{picked}</span>
    </div>
  );
}

function Questionnaires() {
  const [result, setResult] = useState("尚未提交回答。");
  return (
    <div className="rd-stack rd-form">
      <Questionnaire
        title="动手前确认两件事"
        description="确认发布范围与验证项后，将自动生成修改方案。"
        questions={[
          {
            id: "scope",
            prompt: "本次重构覆盖哪些模块？",
            kind: "single",
            required: true,
            options: [
              { value: "design", label: "仅组件库与样式令牌", note: "不影响现有文档站路由" },
              { value: "all", label: "组件库与文档站同步更新" },
            ],
          },
          {
            id: "checks",
            prompt: "提交前自动执行哪些检查？",
            kind: "multiple",
            options: [
              { value: "type", label: "类型检查与单元测试" },
              { value: "dist", label: "构建产物与泄露扫描" },
            ],
          },
          {
            id: "note",
            prompt: "补充约束（可选）",
            kind: "text",
            placeholder: "例如：保持旧版导出名不变",
          },
        ]}
        defaultAnswers={{ scope: "design", checks: ["type"] }}
        onSubmit={(ans) => setResult(`已提交：${JSON.stringify(ans)}`)}
        onSkip={() => setResult("已跳过，按默认配置继续。")}
      />
      <span className="rd-note">{result}</span>
    </div>
  );
}

interface DemoReleaseRow {
  id: string;
  pkg: string;
  version: string;
  sizeKb: number;
  owner: string | null;
}

const DEMO_TABLE_ROWS: DemoReleaseRow[] = [
  { id: "r1", pkg: "band-tokens", version: "0.1.12", sizeKb: 18, owner: "王敏" },
  { id: "r2", pkg: "band-design", version: "0.1.10", sizeKb: 142, owner: "陈一" },
  { id: "r3", pkg: "band-cli", version: "0.4.2", sizeKb: 64, owner: null },
];

function DataTables() {
  const [selected, setSelected] = useState<string[]>(["r2"]);
  const [clicked, setClicked] = useState("点击列头可按升序 / 降序 / 默认排序。");
  return (
    <div className="rd-stack rd-form">
      <DataTable
        caption="发布包清单"
        rows={DEMO_TABLE_ROWS}
        getRowKey={(r) => r.id}
        selectedKeys={selected}
        onSelectedKeysChange={setSelected}
        onRowClick={(r) => setClicked(`已选中行：${r.pkg}@${r.version}`)}
        columns={[
          { key: "pkg", header: "包名", cell: (r) => r.pkg, sortValue: (r) => r.pkg, mono: true },
          { key: "version", header: "版本", cell: (r) => r.version, sortValue: (r) => r.version, mono: true },
          {
            key: "size",
            header: "体积 (KB)",
            cell: (r) => `${r.sizeKb}`,
            sortValue: (r) => r.sizeKb,
            align: "end",
            mono: true,
          },
          { key: "owner", header: "维护者", cell: (r) => r.owner, sortValue: (r) => r.owner },
        ]}
      />
      <span className="rd-note">
        已勾选 {selected.length} 项 · {clicked}
      </span>
    </div>
  );
}

export const DEMOS = {
  avatars: Avatars,
  glyphs: Glyphs,
  notes: Notes,
  icons: Icons,
  "line-icons": LineIcons,
  marks: Marks,
  "settings-list": SettingsList,
  "settings-detail": SettingsDetail,
  "settings-new": SettingsNew,
  "settings-states": SettingsStates,
  "settings-extras": SettingsExtras,
  "form-fields": FormFields,
  "form-save": FormSave,
  "form-dialogs": FormDialogs,
  comboboxes: Comboboxes,
  "tag-inputs": TagInputs,
  "person-pickers": PersonPickers,
  composers: Composers,
  "prompt-inputs": PromptInputs,
  "markdown-display": MarkdownDisplays,
  "markdown-inputs": MarkdownInputs,
  "markdown-host": MarkdownHost,
  "filter-menus": FilterMenus,
  toasts: Toasts,
  tooltips: Tooltips,
  menus: Menus,
  dialogs: Dialogs,
  messages: Messages,
  "say-messages": SayMessages,
  attachments: Attachments,
  "segmented-controls": SegmentedControls,
  popovers: Popovers,
  "app-headers": AppHeaders,
  "collection-pages": CollectionPages,
  "notice-stacks": NoticeStacks,
  "version-pagers": VersionPagers,
  "hover-cards": HoverCards,
  sheets: Sheets,
  "search-fields": SearchFields,
  skeletons: Skeletons,
  "file-cards": FileCards,
  "item-cards": ItemCards,
  "stage-tracks": StageTracks,
  "model-configs": ModelConfigs,
  "turn-strips": TurnStrips,
  "live-statuses": LiveStatuses,
  "wait-games": WaitGames,
  "external-documents": ExternalDocuments,
  reveals: Reveals,
  "agent-runs": AgentRuns,
  "agent-traces": AgentTraces,
  "activity-logs": ActivityLogs,
  "inline-diffs": InlineDiffs,
  "decision-cards": DecisionCards,
  "approval-inboxes": ApprovalInboxes,
  "action-ledgers": ActionLedgers,
  "away-summaries": AwaySummaries,
  citations: Citations,
  "copy-buttons": CopyButtons,
  "file-references": FileReferences,
  "tool-calls": ToolCalls,
  "command-blocks": CommandBlocks,
  "connection-banners": ConnectionBanners,
  "code-blocks": CodeBlocks,
  "prompt-suggestions": PromptSuggestionsDemo,
  "selection-bars": SelectionBars,
  "property-lists": PropertyLists,
  "stat-tiles": StatTiles,
  "bar-lists": BarLists,
  "json-trees": JsonTrees,
  "file-icons": FileIcons,
  "image-previews": ImagePreviews,
  "memory-chips": MemoryChips,
  "selection-bubbles": SelectionBubbles,
  "agent-cards": AgentCards,
  "editable-texts": EditableTexts,
  accordions: Accordions,
  timers: Timers,
  trees: Trees,
  outlines: Outlines,
  "overflow-lists": OverflowLists,
  toggles: Toggles,
  "number-fields": NumberFields,
  sliders: Sliders,
  "display-options": DisplayOptionsDemo,
  "usage-forecasts": UsageForecasts,
  blockquotes: Blockquotes,
  "async-states": AsyncStates,
  "command-palettes": CommandPalettes,
  "date-pickers": DatePickers,
  "scroll-areas": ScrollAreas,
  listboxes: Listboxes,
  "empty-values": EmptyValues,
  "date-time-inputs": DateTimeInputs,
  toolbars: Toolbars,
  "nav-menus": NavMenus,
  questionnaires: Questionnaires,
  "data-tables": DataTables,
  "error-notes": ErrorNotes,
  "workshop-emblems": WorkshopEmblems,
};

export type DemoName = keyof typeof DEMOS;

/** 把一个 demo 挂进宿主要的一块元素。样式由 ReactStage 抄进 shadow root。 */
export function mountDemo(name: DemoName, into: HTMLElement): Root {
  const Demo = DEMOS[name];
  if (!Demo)
    throw new Error(`没有名为「${name}」的 demo，可用的是 ${Object.keys(DEMOS).join("、")}`);
  const root = createRoot(into);
  root.render(<Demo />);
  return root;
}
