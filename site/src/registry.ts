/**
 * 组件注册表：每个有页面的组件一行，路由、总览卡片墙、侧栏、⌘K、components.json 都读它。纯数据，构建配置也引。
 * 页面内容（导语、各节、演示）在 `components/<slug>.md`，由 `doc-plugin.ts` 构建期解析；这里只放 md 里没有的：
 * 分组、英文名、对应的 React 导出（props 表从 TS 类型生成，见 `scripts/gen-props.mjs`）。
 * 分组 id 与中文名就是组件覆盖规划的十五类（`gaps.ts` 的 `GAP_GROUPS`，一致由 `gaps.test.mjs` 核）；没有组件的类不列，加组件时放进最贴近的一类。
 * 加组件：写 md、在这里加一行；还没有页面的件不进表（缺口清单在 `gaps.ts` 里）。
 */
export interface Entry {
  /** 路由与 md 文件名 */
  slug: string;
  /** 英文名，⌘K 也按它搜 */
  name: string;
  /** 类名组件写主要类名；React 组件留空，看 `exports` */
  classes?: string;
  /** `band-design` 根入口里的导出，props 表、import 行按它取 */
  exports?: readonly string[];
}

/**
 * 页面上的 import 行、「复制给 agent」、components.json 一律写这个模块名：只从 `band-design` 根入口引，
 * 不写子路径，也不写旧包 `@kanyun-ai-infra/band-plugin-react`（免得用户引错包）。
 * `scripts/check-imports.mjs` 在源码与构建产物里守着。
 */
export const IMPORT_FROM = "band-design";

export interface Group {
  id: string;
  zh: string;
  items: readonly Entry[];
}

export const GROUPS: readonly Group[] = [
  {
    id: "session",
    zh: "会话与流",
    items: [
      { slug: "message", name: "Message", exports: ["Message", "SayMessage", "AttachmentList"] },
      { slug: "thread", name: "Thread", classes: ".thread .receipt" },
      { slug: "away-summary", name: "AwaySummary", exports: ["AwaySummary"] },
      { slug: "prompt-suggestions", name: "PromptSuggestions", exports: ["PromptSuggestions"] },
      { slug: "memory-chip", name: "MemoryChip", exports: ["MemoryChip"] },
      { slug: "selection-bubble", name: "SelectionBubble", exports: ["SelectionBubble"] },
    ],
  },
  {
    id: "compose",
    zh: "发送框",
    items: [
      {
        slug: "composer",
        name: "Composer",
        classes: ".composer",
        exports: ["Composer", "PromptInput", "ExternalImportPanel"],
      },
      { slug: "turn-strip", name: "TurnStrip", exports: ["TurnStrip", "PlanList"] },
      {
        slug: "model-config",
        name: "ModelConfig",
        exports: [
          "ModelConfig",
          "ModelConfigButton",
          "ModelConfigPanel",
          "ModelConfigPopover",
          "ModelConfigSheet",
        ],
      },
      { slug: "queue", name: "Queue", classes: ".qlist .qt" },
    ],
  },
  {
    id: "tools",
    zh: "工具与执行",
    items: [
      { slug: "agent-run", name: "AgentRun", exports: ["AgentRun", "LiveStatus"] },
      { slug: "agent-trace", name: "AgentTrace", exports: ["AgentTrace"] },
      { slug: "activity-log", name: "ActivityLog", exports: ["ActivityLog"] },
      { slug: "tool-call", name: "ToolCall", exports: ["ToolCall"] },
      { slug: "command-block", name: "CommandBlock", exports: ["CommandBlock"] },
      { slug: "decision-card", name: "DecisionCard", exports: ["DecisionCard"] },
      { slug: "questionnaire", name: "Questionnaire", exports: ["Questionnaire"] },
      { slug: "approval-inbox", name: "ApprovalInbox", exports: ["ApprovalInbox"] },
      { slug: "action-ledger", name: "ActionLedger", exports: ["ActionLedger"] },
    ],
  },
  {
    id: "context",
    zh: "上下文与用量",
    items: [
      { slug: "connection-banner", name: "ConnectionBanner", exports: ["ConnectionBanner"] },
      { slug: "usage", name: "Usage meter", classes: ".usage" },
      { slug: "usage-forecast", name: "UsageForecast", exports: ["UsageForecast"] },
    ],
  },
  {
    id: "files",
    zh: "文件与代码",
    items: [
      { slug: "file-card", name: "FileCard", exports: ["FileCard", "FolderCard", "ProjectCard"] },
      { slug: "file-icon", name: "FileIcon", exports: ["FileIcon"] },
      { slug: "file-reference", name: "FileReference", exports: ["FileReference"] },
      { slug: "code-block", name: "CodeBlock", exports: ["CodeBlock"] },
      { slug: "json-tree", name: "JsonTree", exports: ["JsonTree"] },
      { slug: "image-preview", name: "ImagePreview", exports: ["ImagePreview"] },
      {
        slug: "external-document",
        name: "ExternalDocument",
        exports: [
          "ExternalDocumentDialog",
          "ExternalLocationPicker",
          "ExternalDocumentDetails",
          "ExternalDocumentProgress",
          "ExternalDocumentLogo",
        ],
      },
      {
        slug: "inline-diff",
        name: "InlineDiff",
        exports: ["InlineDiff", "ChangeSummary"],
      },
    ],
  },
  {
    id: "rich",
    zh: "回答与富文本",
    items: [
      {
        slug: "markdown",
        name: "Markdown",
        exports: ["Markdown", "markdownPlainText", "MarkdownInput", "useMarkdownPreview"],
      },
      { slug: "citation", name: "Citation", exports: ["Citation", "SourceList"] },
      { slug: "blockquote", name: "Blockquote", exports: ["Blockquote"] },
      { slug: "copy-button", name: "CopyButton", exports: ["CopyButton"] },
    ],
  },
  {
    id: "tasks",
    zh: "任务与协作",
    items: [
      {
        slug: "item-card",
        name: "ItemCard",
        exports: ["ItemCard", "ItemCardDetail", "ItemCardList", "ItemCardActions"],
      },
      { slug: "agent-card", name: "AgentCard", exports: ["AgentCard"] },
      { slug: "stage-track", name: "StageTrack", exports: ["StageTrack", "StageWord"] },
      { slug: "filter-menu", name: "FilterMenu", exports: ["FilterMenu"] },
      { slug: "display-options", name: "DisplayOptions", exports: ["DisplayOptions"] },
      { slug: "selection-bar", name: "SelectionBar", exports: ["SelectionBar"] },
      { slug: "property-list", name: "PropertyList", exports: ["PropertyList"] },
      { slug: "empty-value", name: "EmptyValue", exports: ["EmptyValue"] },
      { slug: "pin", name: "Pin", classes: ".pin" },
    ],
  },
  {
    id: "forms",
    zh: "表单与操作",
    items: [
      { slug: "button", name: "Button", classes: ".btn .iconbtn" },
      { slug: "toggle", name: "Toggle", exports: ["Toggle", "ToggleGroup"] },
      { slug: "seg", name: "Segmented", classes: ".seg", exports: ["SegmentedControl"] },
      { slug: "field", name: "Input", classes: ".field" },
      { slug: "number-field", name: "NumberField", exports: ["NumberField"] },
      { slug: "slider", name: "Slider", exports: ["Slider"] },
      { slug: "date-picker", name: "Calendar & DatePicker", exports: ["Calendar", "DatePicker"] },
      {
        slug: "date-time-input",
        name: "DateTimeInput",
        exports: ["DateInput", "TimeInput", "DateTimeInput"],
      },
      { slug: "editable-text", name: "EditableText", exports: ["EditableText"] },
      { slug: "search-field", name: "SearchField", exports: ["SearchField"] },
      { slug: "select", name: "Select", classes: ".select" },
      { slug: "checkbox", name: "Checkbox", classes: ".checkbox .choice" },
      { slug: "radio", name: "Radio", classes: ".radio .choice" },
      { slug: "switch", name: "Switch", classes: ".switch" },
      { slug: "combobox", name: "Combobox", exports: ["Combobox"] },
      { slug: "tag-input", name: "TagInput", exports: ["TagInput"] },
      { slug: "person-picker", name: "PersonPicker", exports: ["PersonPicker", "PersonSearch"] },
      {
        slug: "form",
        name: "Settings form",
        exports: [
          "SettingsLayout",
          "SettingsHead",
          "SettingsBack",
          "SettingsRows",
          "SettingsRow",
          "SettingsFacts",
          "SettingsSection",
          "SettingsSingle",
          "SettingsChoices",
          "SettingsPicks",
          "SettingsDanger",
          "SettingsDangerRow",
          "SettingsLoading",
          "SettingsLoadingRows",
          "SettingsLoadingStatic",
          "SettingsEmpty",
          "SettingsReadError",
          "SettingsNoAccess",
          "SettingsNotice",
          "SettingsSwitch",
          "SettingsSaved",
          "SettingsDialog",
          "SettingsForm",
          "SettingsField",
          "SettingsActions",
          "SettingsSaveState",
        ],
      },
      { slug: "menu", name: "Menu", exports: ["Menu"] },
      { slug: "command-palette", name: "CommandPalette", exports: ["CommandPalette"] },
      { slug: "chip", name: "Chip & tag", classes: ".chip .tag" },
      { slug: "overflow-list", name: "OverflowList", exports: ["OverflowList"] },
    ],
  },
  {
    id: "nav",
    zh: "导航",
    items: [
      { slug: "link", name: "Link", classes: ".link" },
      { slug: "tabs", name: "Tabs", classes: ".tabs" },
      { slug: "nav-menu", name: "NavMenu", exports: ["NavMenu"] },
      { slug: "crumbs", name: "Breadcrumb", classes: ".crumbs" },
      { slug: "outline", name: "Outline", exports: ["Outline"] },
      { slug: "version-pager", name: "VersionPager", exports: ["VersionPager"] },
    ],
  },
  {
    id: "overlays",
    zh: "浮层",
    items: [
      { slug: "popover", name: "Popover", classes: ".pop", exports: ["Popover"] },
      { slug: "hover-card", name: "HoverCard", exports: ["HoverCard"] },
      { slug: "tooltip", name: "Tooltip", exports: ["Tooltip"] },
      { slug: "dialog", name: "Dialog", exports: ["Dialog", "ConfirmDialog"] },
      { slug: "sheet", name: "Sheet", exports: ["Sheet"] },
      { slug: "toast", name: "Toast", exports: ["ToastHost"] },
    ],
  },
  {
    id: "data",
    zh: "列表与数据",
    items: [
      { slug: "rows", name: "Rows", classes: ".srow .ib" },
      { slug: "tbl", name: "Table & DataTable", classes: "table.tbl .tbl-wrap", exports: ["DataTable"] },
      { slug: "listbox", name: "Listbox", exports: ["Listbox"] },
      { slug: "tree", name: "Tree", exports: ["Tree"] },
      { slug: "accordion", name: "Accordion", exports: ["Accordion"] },
      { slug: "divider", name: "Divider", classes: ".divider" },
    ],
  },
  {
    id: "feedback",
    zh: "反馈",
    items: [
      { slug: "async-state", name: "AsyncState", exports: ["AsyncState"] },
      { slug: "badge", name: "Badge", classes: ".badge" },
      { slug: "progress", name: "Progress", classes: ".progress" },
      { slug: "error-note", name: "ErrorNote", exports: ["ErrorNote"] },
      { slug: "notice-stack", name: "NoticeStack", exports: ["NoticeStack"] },
      { slug: "empty", name: "Empty & loading", classes: ".rest .tuning" },
      {
        slug: "skeleton",
        name: "Skeleton",
        exports: [
          "Skeleton",
          "SkeletonLines",
          "SkeletonListItem",
          "SkeletonRegion",
          "Pending",
          "PlaceholderSkeleton",
          "PageHeadSkeleton",
          "SlotPlaceholder",
          "LayoutSkeleton",
        ],
      },
      {
        slug: "wait-game",
        name: "WaitGame",
        exports: ["WaitGame", "LazyWaitGame", "WaitGameEntry"],
      },
    ],
  },
  {
    id: "charts",
    zh: "图表",
    items: [
      { slug: "stat-tile", name: "StatTile", exports: ["StatTile", "StatGrid"] },
      { slug: "bar-list", name: "BarList", exports: ["BarList"] },
    ],
  },
  {
    id: "layout",
    zh: "布局与基础件",
    items: [
      { slug: "app-header", name: "AppHeader", exports: ["AppHeader"] },
      { slug: "collection-page", name: "CollectionPage", exports: ["CollectionPage"] },
      {
        slug: "toolbar",
        name: "Toolbar",
        exports: ["Toolbar", "ToolbarButton", "ToolbarGroup", "ToolbarSeparator"],
      },
      { slug: "scroll-area", name: "ScrollArea", exports: ["ScrollArea"] },
      { slug: "reveal", name: "Reveal", exports: ["Reveal"] },
      { slug: "surface", name: "Card", classes: ".surface" },
      { slug: "ratio", name: "Aspect ratio", classes: ".ratio" },
    ],
  },
  {
    id: "identity",
    zh: "身份",
    items: [
      { slug: "avatar", name: "Avatar", classes: ".av", exports: ["Avatar", "AgentAvatar"] },
      { slug: "kbd", name: "Kbd", classes: ".kbd" },
      { slug: "icon", name: "Icon", exports: ["Icon"] },
      { slug: "timer", name: "Timer", exports: ["Timer"] },
      { slug: "workshop-emblem", name: "WorkshopEmblem", exports: ["WorkshopEmblem"] },
      {
        slug: "react",
        name: "Glyphs & marks",
        exports: ["Glyph", "InfoNote", "PaneHeader", "WorkshopIcon", "BandMark"],
      },
    ],
  },
];

export type Listed = Entry & { group: Group };

export const ENTRIES: readonly Listed[] = GROUPS.flatMap((g) =>
  g.items.map((e) => ({ ...e, group: g })),
);

export const SLUGS: readonly string[] = ENTRIES.map((e) => e.slug);
