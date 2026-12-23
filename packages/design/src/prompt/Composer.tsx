import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CornerDownLeft,
  FileText,
  FileUp,
  LoaderCircle,
  Plus,
  Route,
  Search,
  Square,
  X,
} from "lucide-react";
import {
  type CSSProperties,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { errorText, failedBecause, isNetworkLost } from "../errors";
import { ExternalDocumentLogo } from "../external-document";
import { Icon } from "../icon";
/**
 * 输入框组件（prompt-input）：首页需求框、chat 发送框、新意见、回复都用它。
 *
 * 只画界面、管草稿：不认识 `collab`，不发网络请求。上传、候选数据、发送由宿主插件传进来，
 * 所以锁定插件、官方插件、工坊插件都能用；用它的插件能不能写协作状态，取决于它自己的 ctx。
 *
 * 交互蓝本是 Claude app 的输入框：附件托盘在正文上方，「+」菜单里上传文件、插件来源与连接器开关，
 * `/` 选能力、`@` 提及、`#` 引用；拖拽与粘贴都能加附件。
 */
import { withImeGuard } from "../ime";
import type { MarkdownPreview, UseMarkdownPreviewOptions } from "../markdown/use-markdown-preview";
import { mentionCandidates } from "../mention-candidates";
import { useComposition } from "../settled-text";
import type { Capability, Connector, MemberView } from "../types";
import { Avatar, memberOrder } from "../ui";
import { ExternalImportPanel, type ExternalImportSource, importFrom } from "./ExternalImport";
import { attachmentFingerprint } from "./attachment-fingerprint";
import {
  type Draft,
  type DraftItem,
  type FileItem,
  type FileLimits,
  PASTE_FOLD_CHARS,
  type Trigger,
  afterSend,
  beforeSend,
  checkFiles,
  draftFileBytes,
  emptyDraft,
  failed,
  fileExt,
  filterByQuery,
  formatBytes,
  hasContent,
  itemKey,
  refTargets,
  rejectionText,
  replaceRange,
  triggerAt,
  uploadFailureLines,
  uploading,
} from "./draft";
import { fitTextarea } from "./fit-textarea";
import {
  ATTACHMENT_LIMITS,
  MESSAGE_REF_TEXT_MAX,
  RELAY_UPLOAD_MAX_BYTES,
  attachmentKind,
} from "./limits";
import "./prompt.css";

/**
 * `/` 菜单里的能力与「+」菜单里的连接器直接用协议类型（`ctx.agent.capabilities()` /
 * `connectors()` 的返回值原样传进来），不另起一套：`authorized: false` 的连接器开关不可用。
 */
/**
 * 提示里的单个上限：现在单个文件上限与一条消息的合计同值（20,000,000 字节），`min` 只是保守兜底：
 * 万一哪天单个大于合计，托盘仍按合计拦，提示取较小的，别让人读到「单个比合计还大」。
 */
function singleLimitShown(l: FileLimits): number {
  return Math.min(l.maxFileBytes, l.maxTotalBytes);
}

function sameAttachmentNotice(name: string): string {
  return `已有同一份：${name}，发送时用原来那份，不再上传`;
}

export type { Capability, Connector };

/** `#` 引用的候选：线程、产物、版本、实体。 */
export interface RefCandidate {
  key: string;
  label: string;
  detail?: string;
  anchor?: Extract<DraftItem, { kind: "ref" }>["anchor"];
  entityRef?: string;
  threadId?: string;
  versionId?: string;
}

/** 插件往草稿里加的东西（`composer.attach` 的 `add`）。 */
export type AddableItem =
  | { kind: "file"; file: File }
  | {
      kind: "ref";
      label: string;
      anchor?: RefCandidate["anchor"];
      entityRef?: string;
      threadId?: string;
      versionId?: string;
    }
  | { kind: "text"; label: string; text: string };

/** 「+」菜单里一条插件来源：选中后在输入框上方挂它的选择器。 */
export interface AttachSource {
  id: string;
  label: string;
  /** 来源插件包名，加进草稿的条目带上它，界面上标出来。 */
  source: string;
  mount(el: HTMLElement, owner: { add(items: AddableItem[]): number; close(): void }): () => void;
}

export interface Uploader {
  upload(
    file: File,
    o: { signal: AbortSignal; onProgress(p: number): void },
  ): Promise<{
    attachmentId: string;
    size?: number;
    name?: string;
    mime?: string;
    /** 暂存超过这个时刻要允许重新上传。 */
    reuseUntil?: number;
    /** 项目里已有同一份字节：回的是那一条，`name` 是回包给的名字（通常是那一条原来的，被别的素材占了就已加「 (n)」），框上提示「已有同一份：<回包的名字>」。 */
    existing?: boolean;
  }>;
  limits: FileLimits;
  /** 重复选到托盘中已有的字节时保留原条目，省掉这次上传。 */
  dedupeInTray?: boolean;
  /** 已传完的附件（例如草稿恢复后）的预览地址；不给就只显示文件卡片。 */
  previewUrl?(attachmentId: string): string | undefined;
}

/**
 * 「写 / 预览」的接入口：一个 hook，收正文与文本框 ref，回切换按钮、预览区与快捷键（形状同 `useMarkdownPreview`）。
 * Composer 不自己 import Markdown（`./components` 子路径不许带解析），由包入口的 `PromptInput` 传进来；
 * 不传就没有预览，底栏也不画切换按钮。它是 hook：挂载期间要么始终传同一个函数、要么始终不传，
 * 要切换就给 Composer 换 `key` 让它重新挂载（hook 数量变了 React 会抛错）；别传内联箭头函数。
 */
export type UseComposerPreview = (o: UseMarkdownPreviewOptions) => MarkdownPreview | null;

const noPreview: UseComposerPreview = () => null;

/** 框上方的提醒（第 2 区）：不处理就发不了、或刚才没发成的事。一次一条，带修复按钮。 */
export interface ComposerNotice {
  text: ReactNode;
  /** `warn` 琥珀（快用完、没配好），`bad` 红（用完、失败）；不给是中性灰 */
  tone?: "warn" | "bad";
  /** 修复按钮：「换成工坊的 key」「去配置」 */
  action?: { label: string; onClick(): void };
  /** 进行中（工坊在准备）：前面画转圈 */
  pending?: boolean;
}

/** 去向菜单里的一项。 */
export interface ComposerRouteItem {
  id: string;
  label: string;
  detail?: string;
  /** 前面的图（工坊图标）；不给就留空位对齐 */
  icon?: ReactNode;
  checked?: boolean;
  /** 右边的小字（「推荐」） */
  badge?: string;
  /** 分组标题：和上一项不同就在它前面起一组 */
  group?: string;
  /** 和上一项之间空一档（「全部工坊」「新建工坊」这类收尾项） */
  separated?: boolean;
  disabled?: boolean;
  onSelect(): void;
}

/**
 * 去向（第 7 区左）：这条话去哪。每个场景最多一个，形状统一成「透明底 + 名字 + 下拉箭头」：首页的工坊、提意见交不交给 Rondo、
 * 试用项目改内容还是改工坊、新建工坊从哪开始。菜单给 `items`；要搜索这类自定义内容给 `panel`。
 */
export interface ComposerRoute {
  /** 按钮的无障碍名与悬停说明：「用哪个工坊」 */
  label: string;
  /** 按钮上的名字 */
  name: string;
  /** 名字前的图（工坊图标）；手机档只留它 */
  icon?: ReactNode;
  /** 名字后的小字（「推荐」）；紧凑尺寸不画 */
  badge?: string;
  items?: readonly ComposerRouteItem[];
  /** 自定义菜单内容（首页工坊的搜索与列表）；`close` 关菜单并把焦点还给正文 */
  panel?(close: () => void): ReactNode;
  disabled?: boolean;
  /** 挂在按钮上的 `data-*`（新用户指引的锚点）：键不带 `data-` 前缀 */
  data?: Readonly<Record<string, string>>;
}

/**
 * 交不交给 Agent（第 7 区左，「+」之后、去向之前）：只有交与不交两种时用勾选框，比下拉少一步、状态一眼可见；
 * 不勾就是只发给同事讨论。
 */
export interface ComposerHandoff {
  /** 勾选框后面的字：「交给 Rondo」 */
  label: string;
  checked: boolean;
  /** 正文 @ 定了交不交时锁住；悬停写原因（`title`） */
  disabled?: boolean;
  /** 悬停说明：勾上会怎样，或锁住的原因 */
  title?: string;
  onChange(checked: boolean): void;
  /** 挂在勾选框标签上的 `data-*`（新用户指引的锚点）：键不带 `data-` 前缀 */
  data?: Readonly<Record<string, string>>;
}

/** 一个 key 能用的一个模型。 */
export interface ComposerModelOption {
  id: string;
  name: string;
  /** 手机档写的短名 */
  short?: string;
  /** 悬停说明（不占行，菜单一项一行） */
  detail?: string;
  /** 名字后的类型标签：「文本」「多模态」；读不到就不给 */
  tag?: string;
  /** 行尾的倍率：「0.5×」；读不到就不给，不写猜的 */
  rate?: string;
  /** 这个 key 的默认模型：名字后写淡色「默认」 */
  isDefault?: boolean;
  /** 列出来但选不了：写原因，行灰着、点不动、不占数字键；原因在悬停说明里 */
  unavailable?: string;
}

/** 一个 key 的用量。`ratio` 为 null 是读不到，写「暂不支持查看用量」。 */
export interface ComposerQuota {
  /** 已用，写好的金额：「$74」 */
  used?: string;
  /** 总共：「$200」 */
  total?: string;
  /** 已用比例 0–1；null 读不到 */
  ratio: number | null;
  /** 右边一行小字：哪天重置 */
  note?: string;
}

/**
 * 输入框里能换的一个 key。key 只在设置里配（个人、工坊、项目设置），输入框里不加 key；名字照设置里起的名字。
 */
export interface ComposerKey {
  id: string;
  /** 设置里起的名字：「海报工坊的 key」「我的模型网关」 */
  name: string;
  /** 从哪来：「工坊提供」「项目设置」「Band 开通」「外部订阅」 */
  from: string;
  /** 这一行的费用句（宿主按真实生效计划给：`工坊的 key（王敏填写）`）；不给用名字 */
  payer?: string;
  /** 这个 key 能用的模型；菜单下半段只列选中那个的 */
  models: readonly ComposerModelOption[];
  /** 用量：只有读得到的 key 给（例如托管模型网关）；不给写「暂不支持查看用量」 */
  usage?: ComposerQuota;
  /** 给了就灰掉、点不动，原因在悬停说明里 */
  unavailable?: string;
}

/** 菜单上半段的一组 key：「这个项目的 key」「只这次用我自己的」。 */
export interface ComposerKeyGroup {
  /** 组标题 */
  title: string;
  keys: readonly ComposerKey[];
  /** 整组用不了（功能还没上线）：标题后写原因，组里每行灰掉 */
  unavailable?: string;
}

export interface ComposerModelValue {
  key: string;
  model: string;
}

/**
 * 模型与 key（第 7 区右，发送键左边）：按钮写「模型 · key 名」，菜单上半段按组列 key，下半段列选中那个 key 能用的模型；
 * 按钮右边一个用量圆环，点开看每把 key 的用量。选中那个 key 用到 80% 起模型名变琥珀，用完变红、发送键不能按
 * （提醒由宿主写在 `notice`，它知道能改用哪一个）。
 */
export interface ComposerModel {
  groups: readonly ComposerKeyGroup[];
  value: ComposerModelValue;
  onChange(next: ComposerModelValue): void;
  /** 菜单最下面一句：用这个 key 意味着什么（「用「X」，花这个 key 的额度。」） */
  foot?: ReactNode;
  /** 用量浮层底下的说明（「只有平台托管的网关 key 看得到用量。」） */
  usageNote?: ReactNode;
  /** 用量浮层最下面的去处（「去个人设置看完整用量」） */
  usageLink?: { label: string; onClick(): void };
  /** 暂时按不了（宿主在刷新、在提交）：额度用完照样拦，等附件也不自动发 */
  disabled?: boolean;
  /**
   * key 换不了（没有别的可选）：额度用完也不拦发送，交服务端判，否则用户被卡在一个解不开的框里。
   * 与 `disabled` 分开：暂时禁用不能放开拦截。
   */
  locked?: boolean;
}

/** 全部组里的 key 摊平。 */
export function composerKeys(model: Pick<ComposerModel, "groups">): ComposerKey[] {
  // 共享模块：按旧形状（`options` / `quota`）传进来的插件没有 `groups`，当没有模型按钮，不让整个框崩掉
  const groups: unknown = (model as { groups?: unknown }).groups;
  if (!Array.isArray(groups)) return [];
  return (groups as ComposerKeyGroup[]).flatMap((g) => (Array.isArray(g?.keys) ? g.keys : []));
}

/** 选中的那个 key；不在组里时为 undefined。 */
export function selectedKey(
  model: Pick<ComposerModel, "groups" | "value">,
): ComposerKey | undefined {
  return composerKeys(model).find((k) => k.id === model.value.key);
}

/** 选中那份额度的状态：琥珀（≥ 80%）、红（用完）。 */
export function quotaTone(q: ComposerQuota | undefined): "warn" | "out" | undefined {
  if (!q || q.ratio === null) return undefined;
  if (q.ratio >= 1) return "out";
  if (q.ratio >= 0.8) return "warn";
  return undefined;
}

export interface ComposerProps {
  /**
   * 写 / 预览。包入口的 `PromptInput` 传 `useMarkdownPreview`；不传则没有预览。
   * @default noPreview
   */
  usePreview?: UseComposerPreview;
  draft: Draft;
  onDraft(next: Draft): void;
  /**
   * 发送。成功后输入框清空草稿。抛错：错误写在框上方，草稿留着。返回 `false`：宿主没发出去、自己已经说明了原因（首页把焦点移到没填的仓库那一格），
   * 草稿和附件原样留着，不写错误。返回值只认 `false`（或兑现成 false 的 Promise），别的都当发出去了；类型写成
   * unknown，返回 void、Promise<void> 或带 false 的回调都能直接传。
   */
  onSubmit(draft: Draft): unknown;
  /** 发送成功、草稿更新交给宿主后调用。需要切页的宿主在这里跳转。 */
  onSubmitted?(): void;
  /**
   * 按下发送就清空框，不等 `onSubmit` 兑现；没发成（抛错或兑现成 false）再把发出的那份放回来（{@link beforeSend}），
   * 发送途中新敲的字接在后面。给发完留在原地、要连着说的框（对话框、常驻评论框）；发完就跳走或收起的框不用。
   */
  clearOnSend?: boolean;
  /**
   * 只决定外观（`prompt` 是页面上的大框，`comment` / `reply` 是弹层里的小框），按键全站一致：
   * Enter 发送、Shift+Enter 换行。
   */
  variant: "prompt" | "comment" | "reply";
  label: string;
  placeholder?: string;
  /**
   * 后果行（第 8 区，框外下方）：现在按下会怎样、还差什么，如「Enter 用 教具 新建「分数教具」」。键上动词已说清时不给。
   * @deprecated 用 `consequence`；两者都给时用 `consequence`
   */
  hint?: ReactNode;
  /** 后果行（第 8 区，框外下方）：现在按下会怎样、还差什么；键上动词已说清时不给 */
  consequence?: ReactNode;
  /** 框上方的提醒（第 2 区）：一次一条。输入框自己的错误（发送失败、附件没传上）优先。 */
  notice?: ReactNode | ComposerNotice;
  /** 对象（第 1 区，框外上方）：这条话针对什么，评论锚点与截图、首条需求的标题、「上一轮没做完」。 */
  object?: ReactNode;
  /** 去向（第 7 区左，「+」之后）。 */
  route?: ComposerRoute;
  /** 交不交给 Agent 的勾选框（第 7 区左，「+」之后、去向之前）。给了它，去向只放「交给之后做什么」这类细分 */
  handoff?: ComposerHandoff;
  /**
   * 工具栏里「＋」与去向之后的一句例外（第 7 区，回合条与发送框规范「发送框规则」）：只在例外时给（「带附件，发出后排队」
   * 「只 @ 了成员，不交给 Rondo」），照常的去向不写。灰字、单行，放不下截断。框外的后果行（`consequence`）是另一回事。
   */
  note?: ReactNode;
  /**
   * 回合在跑时的「停止」（轨迹稿 v7「停止在输入框里」）：给了它、框又是空的（没字、没附件），
   * 发送键换成方块停止键，点了调 `onStop`；一打字就变回发送键。确认由宿主在框上方原地问（停下前先问一句），这里只报一声。
   * 不给就没有停止键（没有提交修改权限、没有在跑的回合）。不和 `required` 或 `allowEmpty` 同用：空框时停止键占了发送键的位，按不出「必填」提示或空草稿提交。给了它时框的根节点带 `data-band-stop-host`（不论此刻是停止键还是发送键），
   * 页面上别处的「停止」看它让位：人在框里打字、发送中那几拍停止键暂时变回发送键，别处不该趁机冒出一个「停止」。
   */
  stop?: { onStop(): void; label?: string; title?: string };
  /** 模型与 key（第 7 区右，发送键左边）。没有一个 key 时不画。 */
  model?: ComposerModel;
  /**
   * 换掉模型按钮本身（工坊有生成步骤时的「模型配置」按钮与面板，`band-design` 的 `ModelConfigButton`）：
   * `model` 照给，用量圆环与「额度用完不让发」仍按它算，只是不画模型按钮与它的菜单。
   */
  modelControl?: ReactNode;
  /**
   * 尺寸跟宿主走：页面里用 `standard`（圆角 20、15 号字），面板和弹层里用 `compact`（圆角 16、14 号字）。
   * 缺省 `prompt` 是标准，`comment` / `reply` 是紧凑。
   * @default variant === "prompt" ? "standard" : "compact"
   */
  size?: "standard" | "compact";
  /** 页面在手机档（主区 < 600）：模型写短名、先让宽度（去向照写图与名）。宿主用 `isNarrow` 判，框自己不另写断点。 */
  narrow?: boolean;
  /** 给了就不画输入框，只画这句话（没权限、看着旧版本）。 */
  disabledReason?: string;
  /** 外部的忙（例如回合状态在读）；发送键禁用但能继续打字。 */
  busy?: boolean;
  /**
   * 框里还有别的必填格（首页选了要填仓库的工坊），整个框当表单用：正文空着（只带附件也算）发送键也能按，按了不发，正文标红
   * （`aria-invalid`）、焦点回到正文，再调 `onMissing` 让宿主把自己没填的格一起标红。填上字就消。缺省关：
   * 发送框的惯例是空着就灰。
   */
  required?: boolean;
  onMissing?(): void;
  /**
   * 允许空草稿提交：当外挂 `fields` 已有有效选择、允许不输入文字/附件即可提交时传入；
   * 仍受 `disabledReason`、`busy`（及内部提交/导入中）、`quotaOut`、`required` 门禁约束；不与 `stop` 同用。
   * @default false
   */
  allowEmpty?: boolean;
  /**
   * 不画发送键（新建工坊页的流程描述：提交交给页头的「新建」）。这时 Enter 照常换行，不发送。
   * @default true
   */
  submitKey?: boolean;
  /** 宿主判正文不合格（页头「新建」时没写流程）：正文标红（`aria-invalid`），与 `required` 的标红同一种样子。 */
  invalid?: boolean;
  /** 正文的行数（不含自动长高）；缺省 prompt 两行、其余三行。 */
  rows?: number;
  mentions?: { members: readonly MemberView[] };
  references?: { search(q: string): Promise<RefCandidate[]> };
  capabilities?: { list: readonly Capability[] };
  connectors?: { list: readonly Connector[]; manageHref?: string };
  attach?: Uploader;
  /** 「+」菜单里插件来源。
   * @default []
   */
  sources?: readonly AttachSource[];
  /** 「+」菜单里的「从 X 导入」：一个或几个来源（docz、石墨），各占一项。 */
  externalImport?: ExternalImportSource | readonly ExternalImportSource[];
  /**
   * 底栏「+」之后的自定义件。
   * @deprecated 去向用 `route`；没换过来的宿主还画在这里
   */
  footerStart?: ReactNode;
  /** 框里、底栏之上的附加字段（首页的目标仓库地址）：和输入框同在一圈里。 */
  fields?: ReactNode;
  /**
   * 长粘贴折成「粘贴的文本」条目（缺省开）。条目要由宿主发出去（`toMessageExtras` 把它当带 `text` 的引用）；
   * `onSubmit` 不把 `text` 条目发出去的入口一律传 false（首页的首条需求只有正文和附件；对话框「发送并重新开始」的补发只收正文和附件，同理），
   * 粘贴照普通输入框留在正文里。开着却不发条目，粘的那段会静默丢掉。
   * @default true
   */
  foldPaste?: boolean;
  /**
   * 发送键的无障碍名称：发送 / 开始 / 发布 / 回复。
   * @default "发送"
   */
  submitLabel?: string;
  /** 发送键用文字按钮而不是圆形箭头（浮层里的「发布」「回复」）。 */
  submitText?: string;
  /** 文字发送键悬停时的说明（键上只写短动词，整句放这里） */
  submitTitle?: string;
  autoFocus?: boolean;
  /** 底栏右侧、发送键之前：取消按钮这类。 */
  footerEnd?: ReactNode;
  /**
   * 附件托盘最前面、宿主自己的卡片（评论框的标注截图）：一个或几个 `<li className="band-plugin-react-prompt-card">`，
   * 和上传的附件同一种卡。给了它，没有上传附件时托盘也画
   */
  trayLead?: ReactNode;
  /**
   * 「+」菜单末尾的宿主自带项（评论框的「在对话里引用」：底栏放不下，收进这里）。
   * @default []
   */
  plusMenuItems?: readonly PromptPlusMenuItem[];
  /** 用宿主的附件面板替换「+」菜单，上传与导入仍走同一个附件托盘。 */
  attachmentPanel?(controls: {
    anchor: HTMLButtonElement | null;
    open: boolean;
    close(): void;
    chooseFiles(): void;
    addFiles(files: readonly File[]): void;
    imports: readonly { label: string; logo?: string; select(): void }[];
  }): ReactNode;
  /** 单落点的提示，缺省写上传上限。 */
  dropHint?: ReactNode;
  /** 发送键保留向上箭头，桌面仍支持按回车发送。 */
  arrowSubmit?: boolean;
  /** 已上传的文件画成紧凑的 chip；失败和上传中的文件仍画状态。 */
  attachmentChips?: boolean;
  /**
   * 拖入文件时分几个落点（首页：「交给 Rondo 接着做」「发起讨论」）：给了两个以上，拖进来时框里按左右分块，松在哪块走哪块。
   * 不写 `onDrop` 的那块照常加成附件（要有 `attach`）；写了的把文件交给宿主，不进附件。不给时照旧整块「松开添加」。
   * @default []
   */
  dropTargets?: readonly ComposerDropTarget[];
}

export interface ComposerDropTarget {
  id: string;
  label: string;
  /** 块里第二行小字：松在这里会怎样。 */
  detail?: string;
  icon?: ReactNode;
  /** 不写就是加成附件。 */
  onDrop?(files: File[]): void;
}

export interface PromptPlusMenuItem {
  id: string;
  label: string;
  /** 项下面的小字（说明为什么现在点不了也写这里） */
  detail?: string;
  /** 点了不动作；菜单项仍显示 */
  disabled?: boolean;
  onSelect(): void;
}

const MOD =
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";

/** 输入框卸载时没传完的附件：上传已中止，`File` 也没留下，只能移除后重新添加。 */
const UPLOAD_CUT = "上传没完成，请移除后重新添加";

/** 没传上去的那几项该怎么办：有一项还留着 `File`（`files`）就能重试；都没有（卸载时被中止的）只能移除后重新添加。 */
function failedNotice(bad: readonly FileItem[], files: ReadonlyMap<string, File>): string {
  const next = bad.some((i) => files.has(i.key)) ? "重试或移除后再发" : "移除后重新添加";
  return `${bad.length} 个附件没传上去：${next}`;
}

type Panel =
  | null
  | "plus"
  | "route"
  | "model"
  | "usage"
  | { importFrom: number }
  | { source: string };

type Candidate =
  | { kind: "member"; key: string; member: MemberView }
  | { kind: "ref"; key: string; ref: RefCandidate }
  | { kind: "cap"; key: string; cap: Capability };

export function Composer(props: ComposerProps) {
  const {
    draft,
    variant,
    label,
    placeholder,
    hint,
    consequence,
    // 宿主给的提醒；输入框自己的（发送失败、附件没加上）在 state 里，优先
    notice: hostNotice,
    object,
    route,
    handoff,
    note,
    stop,
    model,
    size = variant === "prompt" ? "standard" : "compact",
    narrow,
    disabledReason,
    mentions,
    references,
    capabilities,
    connectors,
    attach,
    externalImport: importProp,
    sources = [],
    footerStart,
    fields,
    foldPaste = true,
    footerEnd,
    trayLead,
    plusMenuItems = [],
    attachmentPanel,
    dropHint,
    arrowSubmit,
    attachmentChips,
    dropTargets = [],
    submitLabel = "发送",
    submitKey = true,
    submitText,
    submitTitle,
    autoFocus,
    usePreview = noPreview,
  } = props;
  const imports: readonly ExternalImportSource[] =
    importProp === undefined ? [] : Array.isArray(importProp) ? importProp : [importProp];

  const uid = useId();
  const textRef = useRef<HTMLTextAreaElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  // 有「交给 …」与去向，或有「交给 …」与模型配置按钮时，底栏放不下要先量一遍再决定收哪一项
  const fitsBar = !!handoff && (!!route || !!props.modelControl);
  // 勾选框所在的底栏放不下时，半句例外与去向名要么完整、要么收起，不留半截字：
  // 先量半句例外（被压过就整句藏起来，悬停读不到也无妨，勾选框与发送键已说明去向），再量去向名（被压过就收成图标，
  // 名字在 title 与 aria-label 里）。每次渲染与底栏改宽后重量；先清掉上一轮的标记，量的是自然排版。
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar || !fitsBar) return;
    const fit = () => {
      const note = bar.querySelector<HTMLElement>(".band-plugin-react-prompt-bar-note");
      const ctl = bar.querySelector<HTMLElement>('[data-kind="route"]');
      const name = ctl?.querySelector<HTMLElement>(".band-plugin-react-prompt-ctl-name");
      const handoffLabel = bar.querySelector<HTMLElement>(".band-plugin-react-prompt-handoff");
      const handoffText = handoffLabel?.querySelector<HTMLElement>(
        ".band-plugin-react-prompt-handoff-t",
      );
      note?.removeAttribute("data-fit-hidden");
      ctl?.removeAttribute("data-collapsed");
      handoffLabel?.removeAttribute("data-collapsed");
      handoffText?.classList.remove("sr-only");
      bar.removeAttribute("data-tight");
      if (note && note.scrollWidth > note.clientWidth) note.setAttribute("data-fit-hidden", "");
      if (ctl && name && name.scrollWidth > name.clientWidth)
        ctl.setAttribute("data-collapsed", "");
      // 模型配置按钮在场时，「交给 …」的标签文字先收成只剩勾选框（不放省略号）：
      // 文字被裁就整句藏起来（读屏名照念），宽度留给模型名，名字最后才省略。见 model-config.css。
      if (
        handoffLabel &&
        handoffText &&
        bar.querySelector(".band-mc-ctl") &&
        handoffText.scrollWidth > handoffText.clientWidth
      ) {
        handoffLabel.setAttribute("data-collapsed", "");
        handoffText.classList.add("sr-only");
      }
      // 去向名都收成图标了，说明这一行已经极窄：发送键前的间距从 12px 降到 4px（只剩底栏的 flex 间距）
      bar.toggleAttribute("data-tight", !!ctl?.hasAttribute("data-collapsed"));
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(fit);
    ro.observe(bar);
    return () => ro.disconnect();
  });
  // 写 / 预览：预览与对话、评论的显示处同参（breaks），存的仍是原文
  const md = usePreview({ value: draft.text, breaks: true, inputRef: textRef });
  // 「预览」在空输入时藏起来（见底栏）：焦点正好在它上面时（预览中清空了、点「继续写」回来），把焦点交回输入框，别掉到 body
  const previewIdle = !!md && !md.previewing && draft.text.trim() === "";
  // 按钮一禁用，浏览器可能先把焦点挪到 body，effect 里再看 activeElement 就晚了：自己记着焦点在不在它上面
  // （离开时只在焦点去了别的元素才清掉；禁用造成的失焦没有去处，记号留着）
  const previewFocused = useRef(false);
  useEffect(() => {
    if (!previewIdle || !previewFocused.current) return;
    previewFocused.current = false;
    textRef.current?.focus();
  }, [previewIdle]);
  // 与「预览」按钮同口径：空输入不进预览（⌘⇧P 也一样）；其余照 `useMarkdownPreview` 返回的处理函数
  const previewKeyDown: ((e: KeyboardEvent<HTMLElement>) => void) | undefined = md
    ? (e) => {
        if (
          !md.previewing &&
          draft.text.trim() === "" &&
          (e.metaKey || e.ctrlKey) &&
          e.shiftKey &&
          e.key.toLowerCase() === "p"
        ) {
          // 与 `md.onKeyDown` 同口径：吞掉这个组合键，不落到浏览器默认行为（如 Firefox 的新建隐私窗口）
          e.preventDefault();
          return;
        }
        md.onKeyDown(e);
      }
    : undefined;
  const mdRef = useRef(md);
  mdRef.current = md;
  const plusRef = useRef<HTMLButtonElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // 异步回调（上传进度、插件 add）要基于最新草稿改，不能用闭包里那一份。
  const latest = useRef(draft);
  latest.current = draft;
  const onDraftRef = useRef(props.onDraft);
  onDraftRef.current = props.onDraft;
  const apply = useCallback((fn: (d: Draft) => Draft) => {
    const next = fn(latest.current);
    latest.current = next;
    onDraftRef.current(next);
  }, []);

  /** 本页加的文件留着 `File`，给重试与缩略图用；恢复的草稿没有。 */
  const files = useRef(new Map<string, File>());
  const uploads = useRef(new Map<string, AbortController>());
  const selectionTail = useRef<Promise<void> | undefined>(undefined);
  const pendingSelections = useRef(new Set<string>());
  useEffect(
    () => () => {
      // 卸载时上传跟着中止，留着的 `File` 也一并没了。草稿在宿主手里，会留到下一个实例（比如对话框在普通模式和
      // 补发模式之间切换）：没传完的条目（还在传的和已经失败的）一律标成失败「移除后重新添加」，重新挂上后不会
      // 一直「上传中」卡住发送，也不会有哪一行还叫人去点没有的「重试」。传完的不动
      for (const c of uploads.current.values()) c.abort();
      if (latest.current.items.some((i) => i.kind === "file" && i.state !== "done"))
        apply((d) => ({
          ...d,
          items: d.items.map((i) =>
            i.kind === "file" && i.state !== "done"
              ? { ...i, state: "failed" as const, error: UPLOAD_CUT }
              : i,
          ),
        }));
    },
    [apply],
  );

  const [cand, setCand] = useState<{ trigger: Trigger; query: string; start: number } | null>(null);
  const [candIdx, setCandIdx] = useState(0);
  const [refs, setRefs] = useState<{ q: string; list: RefCandidate[] } | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [importing, setImporting] = useState(false);
  const [dragging, setDragging] = useState(false);
  // 分落点时松手前悬在哪一块（id）；没分落点时不用
  const [dropOver, setDropOver] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const selectionRejection = useRef<string | null>(null);
  // 「已有同一份」是哪一项引出的：移掉那一项时提示跟着清（别的提示不动）
  const sameAs = useRef<{ key: string; text: string } | null>(null);
  const noticeSame = useCallback((key: string, name: string) => {
    const text = sameAttachmentNotice(name);
    const rejected = selectionRejection.current;
    sameAs.current = { key, text };
    setNotice((current) => (rejected && current === rejected ? current : text));
  }, []);
  const [error, setError] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [posting, setPosting] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  // `required` 时按了发送但正文空着：标红，填上字就消（再删空又标红，同表单）
  const [flagged, setFlagged] = useState(false);

  const triggers: Trigger[] = [
    ...(mentions ? (["@"] as const) : []),
    ...(references ? (["#"] as const) : []),
    ...(capabilities && capabilities.list.length > 0 ? (["/"] as const) : []),
  ];

  // ── 上传 ──────────────────────────────────────────────────────────
  const startUpload = useCallback(
    (key: string, file: File) => {
      if (!attach) return;
      const ctl = new AbortController();
      uploads.current.set(key, ctl);
      const patch = (p: Partial<FileItem>) =>
        apply((d) => ({
          ...d,
          items: d.items.map((i) => (i.key === key && i.kind === "file" ? { ...i, ...p } : i)),
        }));
      const discard = (discarded: string) => {
        files.current.delete(discarded);
        apply((d) => ({ ...d, items: d.items.filter((i) => i.key !== discarded) }));
      };
      const reuse = (item: FileItem) => {
        discard(key);
        noticeSame(item.key, item.name);
      };
      let last = 0;
      const upload = () =>
        attach.upload(file, {
          signal: ctl.signal,
          onProgress: (progress) => {
            last = progress;
            if (!ctl.signal.aborted) patch({ progress });
          },
        });
      const beforeSelection = selectionTail.current;
      const checkSelection = async () => {
        // 按选取顺序判重和占用托盘名额，只等本机读文件，不等先选文件的网络上传。
        await beforeSelection;
        ctl.signal.throwIfAborted();
        const current = latest.current.items.find((i) => i.key === key);
        if (current?.kind !== "file") return false;
        const selectedSha256 =
          current.selectedSha256 ?? (await attachmentFingerprint(file, ctl.signal));
        ctl.signal.throwIfAborted();
        const liveItems = latest.current.items;
        const liveIndex = liveItems.findIndex((i) => i.key === key);
        if (liveIndex < 0) return false;
        const matches = liveItems
          .slice(0, liveIndex)
          .filter((i): i is FileItem => i.kind === "file" && i.selectedSha256 === selectedSha256);
        const now = Date.now();
        const original = matches.find(
          (i) => i.state !== "failed" && (i.reuseUntil === undefined || i.reuseUntil > now),
        );
        if (original) {
          reuse(original);
          return false;
        }
        // 失败或超过暂存期的同字节卡片由新选取替换，仍只占一个名额。
        const replaced = matches[0];
        const accepted = liveItems.filter(
          (i, position) =>
            i.key !== key &&
            i.key !== replaced?.key &&
            (position < liveIndex || !pendingSelections.current.has(i.key)),
        );
        const { rejected } = checkFiles(
          [file],
          accepted.length,
          attach.limits,
          draftFileBytes(accepted),
        );
        if (rejected.length > 0) {
          // 用户可能已点发送、在等这项。拒绝后停下，让用户看到提示再决定是否发送。
          setWaiting(false);
          discard(key);
          const text = rejectionText(rejected);
          selectionRejection.current = text;
          setNotice(text);
          return false;
        }
        if (replaced) discard(replaced.key);
        patch({ selectedSha256 });
        return true;
      };
      const begin = () => {
        if (!attach.dedupeInTray) return upload();
        pendingSelections.current.add(key);
        const pending = checkSelection().finally(() => pendingSelections.current.delete(key));
        selectionTail.current = pending.then(
          () => undefined,
          () => undefined,
        );
        return pending.then((accepted) => (accepted && !ctl.signal.aborted ? upload() : undefined));
      };
      begin()
        .then(
          (result) => {
            if (!result || ctl.signal.aborted) return;
            const { attachmentId, size, name, mime, existing, reuseUntil } = result;
            // 旧草稿或导入的附件可能没有本机哈希。服务端确认为同一条时，仍复用草稿里已经传完的卡片。
            const original =
              attach.dedupeInTray &&
              existing &&
              latest.current.items.find(
                (i): i is FileItem =>
                  i.kind === "file" &&
                  i.key !== key &&
                  i.state === "done" &&
                  i.attachmentId === attachmentId,
              );
            if (original) {
              const selected = latest.current.items.find((i) => i.key === key);
              if (selected?.kind === "file") {
                // 旧草稿只需走一次登记回退，以后可以直接按本机哈希判重。
                apply((d) => ({
                  ...d,
                  items: d.items.map((item) =>
                    item.key === original.key && item.kind === "file"
                      ? {
                          ...item,
                          selectedSha256: item.selectedSha256 ?? selected.selectedSha256,
                          reuseUntil,
                        }
                      : item,
                  ),
                }));
              }
              reuse(original);
              return;
            }
            // 同一份字节项目里已经有了：引用那一条，不新存（规格 agent-io §1.2）。名字以服务端回包为准：通常是那条的
            // 原名，它的名字这期间被别的素材占了就会改名。字节在项目里已经有，上传时服务端直接回已有对象，
            // 不再 PUT；发送时消息带的是原来那条的 id
            if (existing) noticeSame(key, name ?? file.name);
            else {
              const same = sameAs.current;
              if (name && same?.key === key) {
                const text = sameAttachmentNotice(name);
                sameAs.current = { key, text };
                setNotice((cur) => (cur === same.text ? text : cur));
              }
            }
            patch({
              state: "done",
              attachmentId,
              progress: 1,
              ...(reuseUntil !== undefined ? { reuseUntil } : {}),
              ...(size !== undefined
                ? { size, ...(size < file.size ? { originalSize: file.size } : {}) }
                : {}),
              ...(name ? { name } : {}),
              ...(mime ? { mime } : {}),
            });
          },
          (e: unknown) => {
            if (ctl.signal.aborted) return;
            // 大文件是分片传的：断网时已传的分片留在存储里，再传从那里接着来（成员大文件分片 note 决定 12）
            if (file.size > RELAY_UPLOAD_MAX_BYTES && isNetworkLost(e) && last > 0) {
              patch({
                state: "failed",
                progress: last,
                resumable: true,
                error: `已传 ${Math.floor(last * 100)}%，可继续`,
              });
              return;
            }
            patch({ state: "failed", error: failedBecause(e, "点重试"), resumable: undefined });
          },
        )
        .finally(() => uploads.current.delete(key));
    },
    [attach, apply, noticeSame],
  );

  const addFiles = useCallback(
    (list: readonly File[], source?: string): number => {
      if (!attach || list.length === 0) return 0;
      // 去重后才知道实际会占几格、几字节。单文件校验仍在算哈希前做。
      const limits = attach.dedupeInTray
        ? {
            ...attach.limits,
            maxPerMessage: Number.POSITIVE_INFINITY,
            maxTotalBytes: Number.POSITIVE_INFINITY,
          }
        : attach.limits;
      const { accepted, rejected } = checkFiles(
        list,
        latest.current.items.length,
        limits,
        draftFileBytes(latest.current.items),
      );
      const text = rejectionText(rejected);
      selectionRejection.current = attach.dedupeInTray ? text : null;
      setNotice(text);
      const added: FileItem[] = accepted.map((f) => ({
        kind: "file",
        key: itemKey("f"),
        name: f.name || "粘贴的图片",
        size: f.size,
        mime: f.type,
        state: "uploading",
        progress: 0,
        ...(source ? { source } : {}),
      }));
      added.forEach((it, i) => {
        const f = accepted[i];
        if (f) files.current.set(it.key, f);
      });
      apply((d) => ({ ...d, items: [...d.items, ...added] }));
      for (const it of added) {
        const f = files.current.get(it.key);
        if (f) startUpload(it.key, f);
      }
      return added.length;
    },
    [attach, apply, startUpload],
  );

  const removeItem = (key: string) => {
    uploads.current.get(key)?.abort();
    uploads.current.delete(key);
    files.current.delete(key);
    apply((d) => ({ ...d, items: d.items.filter((i) => i.key !== key) }));
    const same = sameAs.current;
    if (same?.key === key) {
      sameAs.current = null;
      setNotice((cur) => (cur === same.text ? null : cur));
    }
    textRef.current?.focus();
  };

  const retry = (key: string) => {
    const f = files.current.get(key);
    if (!f) return;
    apply((d) => ({
      ...d,
      items: d.items.map((i) =>
        i.key === key && i.kind === "file"
          ? {
              ...i,
              state: "uploading" as const,
              // 能接着传的进度不归零：服务端按已收的分片接着来
              progress: i.resumable ? (i.progress ?? 0) : 0,
              error: undefined,
              resumable: undefined,
            }
          : i,
      ),
    }));
    startUpload(key, f);
  };

  /**
   * 插件来源的 `add`：只追加，带来源。超过上限截断；引用不是恰好一个目标、文本超长的不收。
   * 没收的都提示用户（插件的错不能变成「界面上有、发出去没有」）。
   */
  const addFromSource = useCallback(
    (items: readonly AddableItem[], source: string): number => {
      const max = attach?.limits.maxPerMessage ?? ATTACHMENT_LIMITS.maxPerMessage;
      const plain: DraftItem[] = [];
      const fileList: File[] = [];
      let invalid = 0;
      for (const it of items) {
        if (it.kind === "file") {
          fileList.push(it.file);
          continue;
        }
        if (
          (it.kind === "ref" && refTargets(it) !== 1) ||
          (it.kind === "text" && (it.text.length === 0 || it.text.length > MESSAGE_REF_TEXT_MAX))
        ) {
          invalid += 1;
          continue;
        }
        if (latest.current.items.length + plain.length >= max) continue;
        plain.push(
          it.kind === "ref"
            ? {
                kind: "ref",
                key: itemKey("r"),
                label: it.label,
                source,
                ...(it.anchor ? { anchor: it.anchor } : {}),
                ...(it.entityRef ? { entityRef: it.entityRef } : {}),
                ...(it.threadId ? { threadId: it.threadId } : {}),
                ...(it.versionId ? { versionId: it.versionId } : {}),
              }
            : { kind: "text", key: itemKey("t"), label: it.label, text: it.text, source },
        );
      }
      if (plain.length > 0) apply((d) => ({ ...d, items: [...d.items, ...plain] }));
      const n = plain.length + addFiles(fileList, source);
      const dropped = items.length - n - invalid;
      if (invalid > 0) {
        setNotice(`${source} 给的 ${invalid} 项格式不对，没有加上`);
      } else if (dropped > 0) {
        setNotice(`有 ${dropped} 项没加上：一条消息最多 ${max} 个附件`);
      }
      return n;
    },
    [apply, addFiles, attach],
  );

  // ── 候选 ─────────────────────────────────────────────────────────
  const refQuery = cand?.trigger === "#" ? cand.query : null;
  useEffect(() => {
    if (refQuery === null || !references) return;
    let live = true;
    references.search(refQuery).then(
      (list) => live && setRefs({ q: refQuery, list }),
      () => live && setRefs({ q: refQuery, list: [] }),
    );
    return () => {
      live = false;
    };
  }, [refQuery, references]);

  const order = useMemo(() => memberOrder(mentions?.members ?? []), [mentions]);
  const candidates: Candidate[] = useMemo(() => {
    if (!cand) return [];
    if (cand.trigger === "@" && mentions) {
      return mentionCandidates(mentions.members, cand.query).map((m) => ({
        kind: "member",
        key: m.actor.id,
        member: m,
      }));
    }
    if (cand.trigger === "#") {
      return (refs?.q === cand.query ? refs.list : []).map((r) => ({
        kind: "ref",
        key: r.key,
        ref: r,
      }));
    }
    if (cand.trigger === "/" && capabilities) {
      return filterByQuery(capabilities.list, cand.query, (c) => [c.name, c.id]).map((c) => ({
        kind: "cap",
        key: c.id,
        cap: c,
      }));
    }
    return [];
  }, [cand, mentions, refs, capabilities]);
  const candOpen = !!cand && (candidates.length > 0 || cand.trigger === "#");

  const syncTrigger = (text: string, caret: number) => {
    setCand(triggerAt(text, caret, triggers));
    setCandIdx(0);
  };
  // 组字期间不按半截拼音找 @、# 候选（「@zh」会把候选关掉、「#luod」会闪「没有匹配」），选成字再找
  const ime = useComposition((el) => syncTrigger(el.value, el.selectionStart ?? el.value.length));

  const pick = (c: Candidate) => {
    if (!cand) return;
    const caret = textRef.current?.selectionStart ?? draft.text.length;
    let next: { text: string; caret: number };
    if (c.kind === "member") {
      next = replaceRange(draft.text, cand.start, caret, `@${c.member.displayName} `);
      apply((d) => ({ ...d, text: next.text }));
    } else {
      next = replaceRange(draft.text, cand.start, caret, "");
      if (c.kind === "ref") {
        const item: DraftItem = {
          kind: "ref",
          key: itemKey("r"),
          label: c.ref.label,
          ...(c.ref.anchor ? { anchor: c.ref.anchor } : {}),
          ...(c.ref.entityRef ? { entityRef: c.ref.entityRef } : {}),
          ...(c.ref.threadId ? { threadId: c.ref.threadId } : {}),
          ...(c.ref.versionId ? { versionId: c.ref.versionId } : {}),
        };
        apply((d) => ({ ...d, text: next.text, items: [...d.items, item] }));
      } else {
        apply((d) => ({
          ...d,
          text: next.text,
          capabilities: d.capabilities.includes(c.cap.id)
            ? d.capabilities
            : [...d.capabilities, c.cap.id],
        }));
      }
    }
    setCand(null);
    requestAnimationFrame(() => {
      textRef.current?.focus();
      textRef.current?.setSelectionRange(next.caret, next.caret);
    });
  };

  // ── 发送 ─────────────────────────────────────────────────────────
  const doSubmit = useCallback(async () => {
    const sent = latest.current;
    setPosting(true);
    setError(null);
    const early = !!props.clearOnSend;
    // 先清空：人按下就看到框空了，不等几次往返（否则输入框要卡一两秒内容才消失）
    if (early) apply((cur) => afterSend(sent, cur));
    let ok = false;
    try {
      if ((await props.onSubmit(sent)) === false) return;
      ok = true;
      // 发送途中新敲的字、新加的附件留下，只去掉发出去的那份
      for (const i of sent.items) files.current.delete(i.key);
      if (!early) apply((cur) => afterSend(sent, cur));
      setNotice(null);
      // 发出去了：框清空后不再按「没填」标红（发完不跳走的宿主）
      setFlagged(false);
      // 预览态照常可发，发出的是原文；发送后回写态
      mdRef.current?.setPreviewing(false);
      props.onSubmitted?.();
    } catch (e) {
      setError(errorText(e));
    } finally {
      // 没发成：发出的那份放回框里（先清空时）
      if (early && !ok) apply((cur) => beforeSend(sent, cur));
      setPosting(false);
      setWaiting(false);
    }
  }, [props.onSubmit, props.onSubmitted, props.clearOnSend, apply]);

  const blocked = !!props.busy || posting || importing;
  // 必填的是正文：只带了附件也算没填（首页的项目名取自正文）
  const missing = !!props.required && draft.text.trim() === "";
  const hasModel = !!model && composerKeys(model).length > 0;
  // 用量圆环只在有 key 读得到用量时画：都读不到时它只是个空灰圈，点开也全是「暂不支持查看用量」
  const hasUsage = !!model && composerKeys(model).some((k) => k.usage !== undefined);
  const currentKey = model ? selectedKey(model) : undefined;
  const selectedQuota = currentKey?.usage;
  // 选中的那份额度用完了：发不了（提醒里由宿主给「换成工坊的 key」）
  // 只在换得了额度时拦：没有模型按钮、或额度锁死（`locked`）就没处换，拦了也解不开；暂时禁用照样拦
  const quotaOut = hasModel && !model?.locked && quotaTone(selectedQuota) === "out";
  const showStop = !!(stop && !hasContent(draft) && !waiting && !posting);
  const canAllowEmpty = !!props.allowEmpty && !showStop;
  const canSend =
    (hasContent(draft) || canAllowEmpty || !!props.required) && !blocked && !quotaOut;
  // 发送键：没字时灰的向上箭头；桌面上一有字（或允许空发且非必填缺字）换成墨色回车图标，提示按回车就能发。
  // 粗指针或窄屏（手机键盘的回车是换行）一直用箭头。只换形状，按钮尺寸和位置不变
  // 预览中 Enter 不发送，按钮也不画回车
  const enterKey =
    canSend &&
    (hasContent(draft) || (canAllowEmpty && !missing)) &&
    !narrow &&
    !md?.previewing &&
    !arrowSubmit;
  const submit = () => {
    if (!canSend) return;
    if (missing) {
      setFlagged(true);
      textRef.current?.focus();
      props.onMissing?.();
      return;
    }
    const bad = failed(draft);
    if (bad.length > 0) {
      setNotice(failedNotice(bad, files.current));
      return;
    }
    if (uploading(draft).length > 0) {
      setWaiting((w) => !w);
      return;
    }
    void doSubmit();
  };
  // 等附件：传完自动发；中途有失败就停下来说清楚。
  const pending = uploading(draft).length;
  const failures = failed(draft).length;
  useEffect(() => {
    if (!waiting) return;
    if (failures > 0) {
      setWaiting(false);
      setNotice(failedNotice(failed(latest.current), files.current));
    } else if (pending === 0) {
      // 等的过程中用户可能把东西都删了；宿主忙就接着等，忙完再发
      if (!hasContent(latest.current) && !props.allowEmpty) setWaiting(false);
      else if (!props.busy && !importing && !quotaOut) void doSubmit();
    }
  }, [waiting, pending, failures, doSubmit, props.busy, importing, quotaOut, props.allowEmpty]);
  // 等附件时额度用完了（换了额度或宿主刷新了用量）：不再自动发，发送键已按不了，等待也得停
  useEffect(() => {
    if (waiting && quotaOut) setWaiting(false);
  }, [waiting, quotaOut]);

  // ── 正文自动长高（不支持 field-sizing 的浏览器） ──────────────────
  // 空着时按提示语量：field-sizing 会把 placeholder 算进高度，这里不算的话窄屏上两三行的提示语被底栏盖住（外屏截图）
  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el || CSS?.supports?.("field-sizing", "content")) return;
    fitTextarea(el);
  });
  useEffect(() => {
    const el = textRef.current;
    if (!el || CSS?.supports?.("field-sizing", "content")) return;
    // 栏宽变了（窗口缩放、收起侧栏、拖栏缝）提示语换行数会变：只看宽度，长高自己引起的尺寸变化不再触发
    if (typeof ResizeObserver === "undefined") return;
    let width = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fitTextarea(el);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 点到菜单锚点之外收起弹出菜单（含点同一输入框正文区），点到组件之外收起内联面板与候选
  useEffect(() => {
    if (!panel && !cand) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (cand && rootRef.current && !rootRef.current.contains(target)) {
        setCand(null);
      }
      if (panel && !importing) {
        const menuAnchor = rootRef.current?.querySelector(
          ".band-plugin-react-prompt-menu",
        )?.parentElement;
        if (menuAnchor) {
          if (!menuAnchor.contains(target)) setPanel(null);
        } else if (rootRef.current && !rootRef.current.contains(target)) {
          setPanel(null);
        }
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [panel, cand, importing]);

  // 拖入层兜底复位：拖到窗口外松手、按 Esc 取消、或在框外别处松手时，框上不一定收得到 dragleave，
  // 遮罩会一直盖着输入框。拖着的时候在 window 上听结束信号，收到就收起（框内的松手照常由 onDrop 先处理）。
  useEffect(() => {
    if (!dragging) return;
    const end = () => {
      setDragging(false);
      setDropOver(null);
    };
    window.addEventListener("dragend", end);
    window.addEventListener("drop", end);
    window.addEventListener("blur", end);
    return () => {
      window.removeEventListener("dragend", end);
      window.removeEventListener("drop", end);
      window.removeEventListener("blur", end);
    };
  }, [dragging]);

  if (disabledReason) {
    return <div className="band-plugin-react-prompt-note">{disabledReason}</div>;
  }

  const onKeyDown = withImeGuard((e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (candOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const n = candidates.length || 1;
        setCandIdx((i) => (i + (e.key === "ArrowDown" ? 1 : n - 1)) % n);
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        const c = candidates[candIdx];
        if (c) {
          e.preventDefault();
          pick(c);
          return;
        }
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setCand(null);
        return;
      }
    }
    if (e.key === "Escape" && panel) {
      e.preventDefault();
      e.stopPropagation();
      if (!importing) setPanel(null);
      return;
    }
    const mod = e.metaKey || e.ctrlKey;
    // Enter 发送、Shift+Enter 换行，三种 variant 一样（走查 B6）：同屏两个框的 Enter 意思相同，
    // 习惯换行的人按一下不会误发。带 ⌘ / Ctrl 的 Enter 也照发（老习惯），不发别的东西。
    if (e.key === "Enter" && !e.shiftKey && submitKey) {
      e.preventDefault();
      // 预览是发前核对：预览中 Enter 不发送（底栏写着），要发点发送按钮
      if (md?.previewing) return;
      submit();
      return;
    }
    if (mod && (e.key === "u" || e.key === "U") && attach) {
      e.preventDefault();
      fileRef.current?.click();
    }
  });

  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = Array.from(e.clipboardData.files);
    if (pasted.length > 0 && attach) {
      e.preventDefault();
      addFiles(pasted);
      return;
    }
    // 不折：多长都照普通输入框粘进正文，长短由宿主自己判
    if (!foldPaste) return;
    const text = e.clipboardData.getData("text/plain");
    if (text.length > MESSAGE_REF_TEXT_MAX) {
      // 超过引用能内联的长度：能上传就转成 .txt 文件附件，不能就说清楚
      e.preventDefault();
      if (attach) {
        addFiles([new File([text], "粘贴的文本.txt", { type: "text/plain" })]);
      } else {
        setNotice(`粘贴的文本太长（超过 ${MESSAGE_REF_TEXT_MAX / 10_000} 万字），请改成文件发送`);
      }
      return;
    }
    if (text.length > PASTE_FOLD_CHARS) {
      e.preventDefault();
      const max = attach?.limits.maxPerMessage ?? ATTACHMENT_LIMITS.maxPerMessage;
      if (draft.items.length >= max) {
        setNotice(`一条消息最多 ${max} 个附件`);
        return;
      }
      const lines = text.split("\n").length;
      apply((d) => ({
        ...d,
        items: [
          ...d.items,
          { kind: "text", key: itemKey("t"), label: `粘贴的文本 · ${lines} 行`, text },
        ],
      }));
    }
  };

  const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes("Files");
  // 分落点：两块以上才分；只有宿主自己接的块（没有 attach）也能拖
  const split = dropTargets.length >= 2 ? dropTargets.filter((t) => t.onDrop || attach) : [];
  const dropOn = (files: File[]) => {
    const target = split.find((t) => t.id === dropOver) ?? split[0];
    setDropOver(null);
    if (target?.onDrop) target.onDrop(files);
    else {
      addFiles(files);
      textRef.current?.focus();
    }
  };
  const dropProps =
    attach || split.length >= 2
      ? {
          onDragEnter: (e: DragEvent) => {
            if (hasFiles(e)) {
              e.preventDefault();
              setDragging(true);
            }
          },
          onDragOver: (e: DragEvent) => {
            if (hasFiles(e)) e.preventDefault();
          },
          onDragLeave: (e: DragEvent) => {
            if (!rootRef.current?.contains(e.relatedTarget as Node | null)) {
              setDragging(false);
              setDropOver(null);
            }
          },
          onDrop: (e: DragEvent) => {
            if (!hasFiles(e)) return;
            e.preventDefault();
            setDragging(false);
            const files = Array.from(e.dataTransfer.files);
            if (split.length >= 2) return dropOn(files);
            addFiles(files);
            textRef.current?.focus();
          },
        }
      : {};

  // 带原文的引用（「在对话里引用」、Option+点击元素）画成卡片和附件排在一起，别的引用是 `#` 胶囊
  const tray = draft.items.filter((i) => i.kind !== "ref" || i.detail !== undefined);
  const chips = draft.items.filter((i) => i.kind === "ref" && i.detail === undefined);
  const selectedCaps = draft.capabilities
    .map((id) => capabilities?.list.find((c) => c.id === id) ?? { id, name: id })
    .filter(Boolean);
  const selectedConns = (connectors?.list ?? []).filter(
    (c) => c.builtIn || (c.authorized && draft.connectors.includes(c.id)),
  );
  const showPlus =
    imports.length > 0 ||
    !!attach ||
    sources.length > 0 ||
    plusMenuItems.length > 0 ||
    (capabilities?.list.length ?? 0) > 0 ||
    (connectors?.list.length ?? 0) > 0;
  // 「+」的可及名跟着菜单里真实有的段走：只说「添加」，读屏与页面快照里都看不出加的是文件、来源还是能力
  const plusSections = attachmentPanel
    ? [attach ? "文件" : "", imports.length > 0 ? "来源" : ""]
    : [
        attach ? "文件" : "",
        imports.length > 0 || sources.length > 0 ? "来源" : "",
        (capabilities?.list.length ?? 0) > 0 ? "能力" : "",
        (connectors?.list.length ?? 0) > 0 ? "连接器" : "",
        ...plusMenuItems.map((item) => item.label),
      ];
  const plusParts = plusSections.filter(Boolean);
  const plusList = (parts: readonly string[]) =>
    parts.length > 1 ? `${parts.slice(0, -1).join("、")}与${parts[parts.length - 1]}` : (parts[0] ?? "");
  // 附件面板由宿主画，Composer 只知道文件与导入
  const plusLabel = plusParts.length > 0 ? `添加${plusList(plusParts)}` : "打开附件面板";
  const plusTitle =
    plusParts.length > 0
      ? `添加${plusList(attach ? [`文件（${MOD}U）`, ...plusParts.slice(1)] : plusParts)}`
      : plusLabel;
  // 上传、导入带图标时，同一菜单里其余项留同宽空位
  const iconSlot = !!attach || imports.length > 0;
  const listId = `${uid}-cands`;
  const activeSource =
    panel && typeof panel === "object" && "source" in panel
      ? sources.find((s) => s.id === panel.source)
      : undefined;
  const activeImport =
    panel && typeof panel === "object" && "importFrom" in panel
      ? imports[panel.importFrom]
      : undefined;
  const previewItem = preview ? draft.items.find((i) => i.key === preview) : undefined;
  const sendState = waiting
    ? `等 ${pending} 个附件传完就发送，再点一次取消`
    : posting
      ? // 可见字由宿主给（「发布中…」「打回中…」）时可及名跟着它，不读成另一句「发送中」
        (submitText?.replace(/…$/, "") ?? "发送中")
      : quotaOut
        ? `${currentKey?.name ?? "这个 key"}的额度用完了，换一个 key 再发`
        : submitLabel;
  // 动词跟着按钮走：打回框的按钮写「打回」，底栏不能还写「发送」
  const previewHint = "预览中，Enter 不发送";
  // 旧宿主（没给 consequence、route、model 任何一个）：照旧画在底栏、缺省写按键说明。
  // 用了框架的宿主（给了其中任何一个）走第 8 区后果行，底栏不再写字；不给 consequence 就没有这一行
  const legacyHint = consequence === undefined && !route && !handoff && !hasModel;
  const keyHint = `Enter ${submitText ?? "发送"}，Shift+Enter 换行`;
  // 用了框架却只给了旧的 `hint`：当作后果行，免得它悄悄没了
  const below = consequence !== undefined || legacyHint ? consequence : hint;
  const hasConsequence = !isEmptyNode(below);
  // 宿主的提醒：结构化的（ComposerNotice）和用了框架的宿主画在框上方；旧宿主给的一句话照旧占底栏提示的位置
  const hasHostNotice = isComposerNotice(hostNotice)
    ? !isEmptyNode(hostNotice.text) || !!hostNotice.action
    : !isEmptyNode(hostNotice);
  const bannerNotice = hasHostNotice && (!legacyHint || isComposerNotice(hostNotice));
  const inlineNotice = hasHostNotice && !bannerNotice ? (hostNotice as ReactNode) : null;
  // 托盘里的图片卡片只有缩略图，没传上去的原因（配额哪项满了、上限、网络断了）只能写在上方提示里
  const failedLines = uploadFailureLines(draft.items);

  return (
    <div
      ref={rootRef}
      className="band-plugin-react-prompt"
      data-variant={variant}
      data-size={size}
      data-narrow={narrow || undefined}
      data-dragging={dragging || undefined}
      data-band-stop-host={stop && submitKey ? "" : undefined}
      {...dropProps}
    >
      {!isEmptyNode(object) && <div className="band-plugin-react-prompt-object">{object}</div>}
      {!(error || notice || failedLines.length > 0) && bannerNotice && (
        <HostNotice notice={hostNotice} />
      )}
      {(error || notice || failedLines.length > 0) && (
        // 同一时刻只有这一处提示（同队列的「没撤成」，#393）：发送失败、没加上的文件、没传上去的文件
        <div
          className="band-plugin-react-prompt-notice"
          data-tone={error || failedLines.length > 0 ? "bad" : undefined}
          role={error || failedLines.length > 0 ? "alert" : "status"}
        >
          <Icon icon={CircleAlert} className="band-plugin-react-prompt-notice-ico" />
          <span className="band-plugin-react-prompt-notice-lines">
            {(error ?? notice) && <span>{error ?? notice}</span>}
            {failedLines.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </span>
          {(error || notice) && (
            // 没传上去的那几行不在这里关：重试或移掉那个文件，它自己就没了
            <button
              type="button"
              className="band-plugin-react-prompt-x"
              aria-label="知道了"
              onClick={() => {
                setError(null);
                setNotice(null);
              }}
            >
              <Icon icon={X} />
            </button>
          )}
        </div>
      )}
      {/* data-band-guide-keep：新用户指引的卡片不压住输入框 */}
      <div
        className="composer band-plugin-react-prompt-box"
        data-band-guide-keep=""
        data-attachment-panel-open={(attachmentPanel && panel === "plus") || undefined}
      >
        {(tray.length > 0 || trayLead) && (
          <ul className="band-plugin-react-prompt-tray" aria-label="附件">
            {trayLead}
            {tray.map((it) => (
              <TrayItem
                key={it.key}
                item={it}
                compact={attachmentChips && it.kind === "file" && it.state === "done"}
                file={files.current.get(it.key)}
                previewUrl={
                  it.kind === "file" && it.attachmentId
                    ? attach?.previewUrl?.(it.attachmentId)
                    : undefined
                }
                onRemove={() => removeItem(it.key)}
                onRetry={files.current.has(it.key) ? () => retry(it.key) : undefined}
                onOpen={() => setPreview(it.key)}
              />
            ))}
          </ul>
        )}
        {/* 文本框与预览叠在同一格：预览时文本框只是看不见，选区与撤销历史不丢 */}
        <div
          {...md?.stackProps}
          // 撑满一格的规则挂在这个类上，与有没有预览无关（不传 usePreview 时没有 stackProps）
          className={["band-plugin-react-prompt-stack", md?.stackProps.className]
            .filter(Boolean)
            .join(" ")}
          onKeyDown={previewKeyDown}
        >
          {!md?.previewing && (
            <MentionMirror text={draft.text} members={mentions?.members} textRef={textRef} />
          )}
          <textarea
            ref={textRef}
            data-mirrored={hasMention(draft.text, mentions?.members) || undefined}
            rows={props.rows ?? (variant === "prompt" ? 2 : 3)}
            aria-label={label}
            placeholder={placeholder}
            value={draft.text}
            aria-invalid={(flagged && missing) || props.invalid ? true : undefined}
            // biome-ignore lint/a11y/noAutofocus: 浮层里的输入框是用户点开的，打开即输入。
            autoFocus={autoFocus}
            role={triggers.length > 0 ? "combobox" : undefined}
            aria-expanded={triggers.length > 0 ? candOpen : undefined}
            aria-controls={candOpen ? listId : undefined}
            aria-autocomplete={triggers.length > 0 ? "list" : undefined}
            aria-activedescendant={
              candOpen && candidates[candIdx] ? `${listId}-${candIdx}` : undefined
            }
            onChange={(e) => {
              const text = e.target.value;
              apply((d) => ({ ...d, text }));
              if (!ime.composing.current) syncTrigger(text, e.target.selectionStart);
            }}
            {...ime.imeProps}
            onSelect={(e) => {
              const t = e.currentTarget;
              if (cand && !ime.composing.current) syncTrigger(t.value, t.selectionStart);
            }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
          />
          {md?.preview}
        </div>
        {candOpen && cand && (
          // biome-ignore lint/a11y/useSemanticElements: 焦点留在输入框（combobox + aria-activedescendant），候选列表不取焦点，不能用 select
          // biome-ignore lint/a11y/useFocusableInteractive: 同上，键盘经输入框的上下键操作
          <div className="mention band-plugin-react-prompt-cands" id={listId} role="listbox">
            <div className="band-plugin-react-prompt-cands-h">
              {cand.trigger === "@" ? "提到成员" : cand.trigger === "#" ? "引用" : "能力"}
            </div>
            {candidates.length === 0 && (
              <div className="band-plugin-react-prompt-empty">
                {refs?.q === cand.query ? "没有匹配的对象" : "查找中…"}
              </div>
            )}
            {candidates.map((c, i) => (
              <button
                key={c.key}
                id={`${listId}-${i}`}
                type="button"
                // biome-ignore lint/a11y/useSemanticElements: 见上，listbox 的选项
                role="option"
                aria-selected={i === candIdx}
                className="band-plugin-react-prompt-option"
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(c);
                }}
                onMouseEnter={() => setCandIdx(i)}
              >
                <CandidateRow c={c} order={order} />
              </button>
            ))}
          </div>
        )}
        {(chips.length > 0 || selectedCaps.length > 0 || selectedConns.length > 0) && (
          <ul className="band-plugin-react-prompt-chips" aria-label="引用、能力与连接器">
            {chips.map((c) => (
              <li
                key={c.key}
                className="chip plain band-plugin-react-prompt-chip"
                title={c.source ? `来自 ${c.source}` : undefined}
              >
                <span className="band-plugin-react-prompt-sigil">#</span>
                {c.kind === "ref" ? c.label : ""}
                <ChipX label={c.kind === "ref" ? c.label : ""} onClick={() => removeItem(c.key)} />
              </li>
            ))}
            {selectedCaps.map((c) => (
              <li
                key={`cap:${c.id}`}
                className="chip plain band-plugin-react-prompt-chip"
                data-kind="cap"
              >
                <span className="band-plugin-react-prompt-sigil">/</span>
                {c.name}
                <ChipX
                  label={c.name}
                  onClick={() =>
                    apply((d) => ({ ...d, capabilities: d.capabilities.filter((x) => x !== c.id) }))
                  }
                />
              </li>
            ))}
            {selectedConns.map((c) => (
              <li
                key={`conn:${c.id}`}
                className="chip plain band-plugin-react-prompt-chip"
                data-kind="conn"
              >
                {c.name}
                {!c.builtIn && (
                  <ChipX
                    label={c.name}
                    onClick={() =>
                      apply((d) => ({ ...d, connectors: d.connectors.filter((x) => x !== c.id) }))
                    }
                  />
                )}
              </li>
            ))}
          </ul>
        )}
        {activeSource && (
          <SourcePanel
            key={activeSource.id}
            source={activeSource}
            onAdd={(items) => addFromSource(items, activeSource.source)}
            onClose={() => {
              setPanel(null);
              textRef.current?.focus();
            }}
          />
        )}
        {activeImport && (
          <ExternalImportPanel
            key={activeImport.label}
            source={activeImport}
            narrow={narrow}
            onBusy={setImporting}
            onClose={() => {
              setPanel(null);
              textRef.current?.focus();
            }}
            onAdd={(a) => {
              const key = itemKey("external");
              apply((d) => {
                const rejection = checkFiles(
                  [{ name: a.name, size: a.size, type: a.mime }],
                  d.items.filter((i) => i.kind === "file").length,
                  attach?.limits ?? ATTACHMENT_LIMITS,
                  draftFileBytes(d.items),
                  true,
                );
                if (rejection.rejected.length) {
                  setNotice("附件数量或总大小超过上限，请先移除一些附件");
                  return d;
                }
                // 导入的那份字节已经有了：引用那一条，提示同上传（规格 agent-io §1.2）；新导入的清掉上一条提示，
                // 同上传每加一批先清（addFiles）
                if (a.existing) noticeSame(key, a.name);
                else setNotice(null);
                return {
                  ...d,
                  items: [
                    ...d.items,
                    {
                      kind: "file",
                      key,
                      name: a.name,
                      size: a.size,
                      mime: a.mime,
                      state: "done",
                      attachmentId: a.id,
                    },
                  ],
                };
              });
            }}
          />
        )}
        {fields}
        <div ref={barRef} className="composer-bar band-plugin-react-prompt-bar">
          {showPlus && (
            <div className="band-plugin-react-prompt-anchor">
              <button
                type="button"
                className="band-plugin-react-prompt-ctl"
                data-icon=""
                disabled={importing}
                ref={plusRef}
                aria-label={plusLabel}
                aria-haspopup={attachmentPanel ? "dialog" : "menu"}
                aria-expanded={panel === "plus"}
                title={plusTitle}
                onClick={() => setPanel(panel === "plus" ? null : "plus")}
              >
                <Icon icon={Plus} />
              </button>
              {attachmentPanel?.({
                anchor: plusRef.current,
                open: panel === "plus",
                close: () => setPanel((current) => (current === "plus" ? null : current)),
                chooseFiles: () => {
                  fileRef.current?.click();
                  setPanel(null);
                },
                addFiles: (files) => {
                  addFiles(files);
                  setPanel(null);
                },
                imports: imports.map((source, index) => ({
                  label: importFrom(source.label),
                  ...(source.logo ? { logo: source.logo } : {}),
                  select: () => setPanel({ importFrom: index }),
                })),
              })}
              {!attachmentPanel && panel === "plus" && (
                <Menu label={plusLabel} onClose={() => setPanel(null)}>
                  {attach && (
                    <MenuItem
                      icon={<Icon icon={FileUp} />}
                      onSelect={() => {
                        setPanel(null);
                        fileRef.current?.click();
                      }}
                    >
                      <span>上传文件</span>
                      <span className="band-plugin-react-prompt-d">
                        单个 {formatBytes(singleLimitShown(attach.limits))}、合计{" "}
                        {formatBytes(attach.limits.maxTotalBytes)} 以内
                      </span>
                    </MenuItem>
                  )}
                  {imports.map((source, index) => (
                    <MenuItem
                      key={source.label}
                      icon={<ExternalDocumentLogo {...(source.logo ? { src: source.logo } : {})} />}
                      onSelect={() => setPanel({ importFrom: index })}
                    >
                      <span>{importFrom(source.label)}</span>
                    </MenuItem>
                  ))}
                  {sources.map((s) => (
                    <MenuItem
                      key={s.id}
                      {...(iconSlot ? { icon: null } : {})}
                      onSelect={() => setPanel({ source: s.id })}
                    >
                      <span>{s.label}</span>
                    </MenuItem>
                  ))}
                  {capabilities && capabilities.list.length > 0 && (
                    <>
                      {(attach || imports.length > 0 || sources.length > 0) && (
                        <hr className="band-plugin-react-prompt-sep" />
                      )}
                      <div className="band-plugin-react-prompt-group">能力 · 也可以在行首打 /</div>
                      {capabilities.list.map((c) => {
                        const on = draft.capabilities.includes(c.id);
                        return (
                          <MenuItem
                            key={c.id}
                            checked={on}
                            onSelect={() =>
                              apply((d) => ({
                                ...d,
                                capabilities: on
                                  ? d.capabilities.filter((x) => x !== c.id)
                                  : [...d.capabilities, c.id],
                              }))
                            }
                          >
                            <span>/{c.name}</span>
                            {c.description && (
                              <span className="band-plugin-react-prompt-d">{c.description}</span>
                            )}
                          </MenuItem>
                        );
                      })}
                    </>
                  )}
                  {connectors && connectors.list.length > 0 && (
                    <>
                      <hr className="band-plugin-react-prompt-sep" />
                      <div className="band-plugin-react-prompt-group">连接器</div>
                      {connectors.list.map((c) => (
                        <ConnectorRow
                          key={c.id}
                          c={c}
                          iconSlot={iconSlot}
                          on={c.builtIn || draft.connectors.includes(c.id)}
                          onToggle={(on) =>
                            apply((d) => ({
                              ...d,
                              connectors: on
                                ? [...d.connectors, c.id]
                                : d.connectors.filter((x) => x !== c.id),
                            }))
                          }
                        />
                      ))}
                      {connectors.manageHref && (
                        <a
                          className="band-plugin-react-prompt-item"
                          role="menuitem"
                          href={connectors.manageHref}
                        >
                          {iconSlot && <MenuIcon />}
                          管理连接器
                        </a>
                      )}
                    </>
                  )}
                  {plusMenuItems.length > 0 && (
                    <>
                      {(attach ||
                        imports.length > 0 ||
                        sources.length > 0 ||
                        (capabilities && capabilities.list.length > 0) ||
                        (connectors && connectors.list.length > 0)) && (
                        <hr className="band-plugin-react-prompt-sep" />
                      )}
                      {plusMenuItems.map((m) => (
                        <MenuItem
                          key={m.id}
                          {...(iconSlot ? { icon: null } : {})}
                          disabled={m.disabled}
                          onSelect={() => {
                            setPanel(null);
                            m.onSelect();
                          }}
                        >
                          <span>{m.label}</span>
                          {m.detail && (
                            <span className="band-plugin-react-prompt-d">{m.detail}</span>
                          )}
                        </MenuItem>
                      ))}
                    </>
                  )}
                </Menu>
              )}
            </div>
          )}
          {handoff && (
            <label
              className="choice sm band-plugin-react-prompt-handoff"
              title={handoff.title}
              {...dataAttrs(handoff.data)}
            >
              <input
                type="checkbox"
                className="checkbox"
                checked={handoff.checked}
                disabled={importing || handoff.disabled}
                onChange={(e) => handoff.onChange(e.target.checked)}
              />
              <span className="band-plugin-react-prompt-handoff-t">{handoff.label}</span>
            </label>
          )}
          {route && (
            <div className="band-plugin-react-prompt-anchor">
              <button
                type="button"
                className="band-plugin-react-prompt-ctl"
                {...dataAttrs(route.data)}
                data-kind="route"
                disabled={importing || route.disabled}
                aria-label={`${route.label}：${route.name}`}
                aria-haspopup="menu"
                aria-expanded={panel === "route"}
                title={`${route.label}：${route.name}`}
                onClick={() => setPanel(panel === "route" ? null : "route")}
              >
                {route.icon}
                {!route.icon && fitsBar && (
                  <Icon icon={Route} className="band-plugin-react-prompt-route-fallback" />
                )}
                <span
                  className="band-plugin-react-prompt-ctl-name"
                  data-has-icon={route.icon ? "" : undefined}
                >
                  {route.name}
                </span>
                {route.badge && (
                  <span className="band-plugin-react-prompt-ctl-badge">{route.badge}</span>
                )}
                <Icon icon={ChevronDown} className="band-plugin-react-prompt-chev" />
              </button>
              {panel === "route" && (
                <Menu label={route.label} onClose={() => setPanel(null)}>
                  {route.panel
                    ? route.panel(() => {
                        setPanel(null);
                        textRef.current?.focus();
                      })
                    : (route.items ?? []).map((it, i, all) => {
                        const prev = all[i - 1];
                        const head = it.group !== undefined && it.group !== prev?.group;
                        return (
                          <RouteRow
                            key={it.id}
                            item={it}
                            head={head ? it.group : undefined}
                            separated={!!it.separated && i > 0}
                            onPick={() => {
                              setPanel(null);
                              it.onSelect();
                              textRef.current?.focus();
                            }}
                          />
                        );
                      })}
                </Menu>
              )}
            </div>
          )}
          {note != null && note !== "" && (
            // 第 7 区「＋」（与去向）之后的半句例外：不另起一行，放不下截断，悬停读全句
            <span
              className="band-plugin-react-prompt-bar-note"
              title={typeof note === "string" ? note : undefined}
            >
              {note}
            </span>
          )}
          {footerStart}
          <span className="grow" />
          {legacyHint && (
            <span
              className="band-plugin-react-prompt-hint"
              {...(inlineNotice ? { "data-notice": "", role: "status" } : {})}
            >
              {inlineNotice ??
                (!submitKey ? (
                  // 没有发送键：Enter 换行，不写「Enter 发送」与「预览中不发送」
                  hint
                ) : md?.previewing ? (
                  hint != null && !(typeof hint === "string" && hint.trim() === "") ? (
                    <>
                      {hint} · {previewHint}
                    </>
                  ) : (
                    previewHint
                  )
                ) : (
                  (hint ?? keyHint)
                ))}
            </span>
          )}
          {model && hasModel && (
            <>
              {props.modelControl ?? (
                <div className="band-plugin-react-prompt-anchor">
                  <ModelButton
                    model={model}
                    narrow={narrow}
                    open={panel === "model"}
                    disabled={importing || model.disabled}
                    onToggle={() => setPanel(panel === "model" ? null : "model")}
                  />
                  {panel === "model" && (
                    <ModelMenu
                      model={model}
                      narrow={narrow}
                      onClose={() => setPanel(null)}
                      onDone={() => {
                        setPanel(null);
                        textRef.current?.focus();
                      }}
                    />
                  )}
                </div>
              )}
              {hasUsage && (
                <div className="band-plugin-react-prompt-anchor">
                  <UsageButton
                    current={currentKey}
                    disabled={importing || model.disabled}
                    open={panel === "usage"}
                    onToggle={() => setPanel(panel === "usage" ? null : "usage")}
                  />
                  {panel === "usage" && (
                    <Menu label="用量" kind="dialog" align="end" onClose={() => setPanel(null)}>
                      <UsagePanel
                        model={model}
                        onDone={() => {
                          setPanel(null);
                        }}
                      />
                    </Menu>
                  )}
                </div>
              )}
            </>
          )}
          {footerEnd}
          {md && (
            // 空输入没有可预览的：不显示（此刻没用的不出现），宽度收到零、不留空洞（走查 R4 回归-1 的 42px）；
            // 打第一个字时按尺寸变化那一档展开，左边的按钮滑过去让位。隐藏时读屏与 Tab 都跳过它。title 挂在外包的 span 上
            <span
              title={md.previewing ? "回到编辑" : "预览排版"}
              className="band-plugin-react-prompt-mdtoggle"
              data-idle={previewIdle || undefined}
              aria-hidden={previewIdle ? true : undefined}
              onFocus={() => {
                previewFocused.current = true;
              }}
              onBlur={(e) => {
                if (e.relatedTarget) previewFocused.current = false;
              }}
            >
              <button
                {...md.toggleProps}
                disabled={previewIdle}
                tabIndex={previewIdle ? -1 : undefined}
              />
            </span>
          )}
          {!submitKey ? null : showStop ? (
            <button
              type="button"
              className="send band-plugin-react-prompt-send"
              data-stop=""
              data-band-stop-key=""
              aria-label={stop.label ?? "停止"}
              title={stop.title ?? "停下这一回合"}
              onClick={() => stop.onStop()}
            >
              <Icon icon={Square} />
            </button>
          ) : submitText ? (
            <button
              type="button"
              className="btn primary sm band-plugin-react-prompt-submit"
              aria-label={sendState}
              title={quotaOut ? sendState : submitTitle}
              disabled={!canSend}
              data-waiting={waiting || undefined}
              onClick={submit}
            >
              {waiting ? "等附件… 取消" : submitText}
            </button>
          ) : (
            <button
              type="button"
              className="send band-plugin-react-prompt-send"
              aria-label={sendState}
              title={
                enterKey && !waiting && !posting
                  ? `${sendState}（回车，Shift+回车换行）`
                  : sendState
              }
              disabled={!canSend}
              data-waiting={waiting || undefined}
              data-out={quotaOut || undefined}
              onClick={submit}
            >
              {waiting ? (
                <Ring value={progressOf(draft)} />
              ) : enterKey ? (
                <Icon icon={CornerDownLeft} />
              ) : (
                <Icon icon={ArrowUp} />
              )}
            </button>
          )}
        </div>
        {attach && (
          <input
            ref={fileRef}
            type="file"
            multiple
            hidden
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              addFiles(Array.from(e.target.files ?? []));
              e.target.value = "";
              textRef.current?.focus();
            }}
          />
        )}
        {dragging && split.length >= 2 && (
          <div className="band-plugin-react-prompt-drop is-split" aria-hidden>
            {split.map((t) => (
              <div
                key={t.id}
                className="band-plugin-react-prompt-drop-target"
                data-on={(dropOver ?? split[0]?.id) === t.id || undefined}
                onDragEnter={() => setDropOver(t.id)}
                onDragOver={() => setDropOver(t.id)}
              >
                {t.icon}
                <b>{t.label}</b>
                {t.detail && <span>{t.detail}</span>}
              </div>
            ))}
          </div>
        )}
        {dragging && attach && split.length < 2 && (
          <div className="band-plugin-react-prompt-drop" aria-hidden>
            {dropHint ?? (
              <>
                松开添加 · 单个 {formatBytes(singleLimitShown(attach.limits))}、合计{" "}
                {formatBytes(attach.limits.maxTotalBytes)} 以内，最多 {attach.limits.maxPerMessage}{" "}
                个
              </>
            )}
          </div>
        )}
      </div>
      {!legacyHint && (hasConsequence || (md?.previewing && submitKey)) && (
        // 第 8 区：现在按下会怎样、还差什么。键上动词已说清时宿主不给，这一行就不画
        // 不设 aria-live：后果行跟着正文变（标题取自正文），逐字播报会盖过打字回声
        <div className="band-plugin-react-prompt-below">
          {md?.previewing && submitKey ? (
            hasConsequence ? (
              <>
                {below} · {previewHint}
              </>
            ) : (
              previewHint
            )
          ) : (
            below
          )}
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {pending > 0 ? `${pending} 个附件上传中` : ""}
      </span>
      {previewItem && (
        <Preview
          item={previewItem}
          file={files.current.get(previewItem.key)}
          previewUrl={
            previewItem.kind === "file" && previewItem.attachmentId
              ? attach?.previewUrl?.(previewItem.attachmentId)
              : undefined
          }
          onClose={() => setPreview(null)}
          onInline={
            previewItem.kind === "text" && !previewItem.source
              ? () => {
                  const t = previewItem.text;
                  apply((d) => ({
                    ...d,
                    text: d.text ? `${d.text}\n${t}` : t,
                    items: d.items.filter((i) => i.key !== previewItem.key),
                  }));
                  setPreview(null);
                }
              : undefined
          }
        />
      )}
    </div>
  );
}

function progressOf(d: Draft): number {
  const fs = uploading(d);
  if (fs.length === 0) return 1;
  return fs.reduce((s, f) => s + (f.progress ?? 0), 0) / fs.length;
}

function CandidateRow({ c, order }: { c: Candidate; order: readonly string[] }) {
  if (c.kind === "member") {
    const m = c.member;
    const bot = m.actor.kind === "agent";
    const role = (m.roles ?? []).map((r) => m.roleLabels?.[r] ?? r).join("、");
    return (
      <>
        <Avatar id={m.actor.id} name={m.displayName} agent={bot} order={order} decorative />
        <span>{m.displayName}</span>
        <span className="d">{bot ? "Agent" : role}</span>
      </>
    );
  }
  if (c.kind === "ref") {
    return (
      <>
        <span className="band-plugin-react-prompt-sigil">#</span>
        <span>{c.ref.label}</span>
        <span className="d">{c.ref.detail ?? ""}</span>
      </>
    );
  }
  return (
    <>
      <span className="band-plugin-react-prompt-sigil">/</span>
      <span>{c.cap.name}</span>
      <span className="d">{c.cap.description ?? ""}</span>
    </>
  );
}

function ChipX({ label, onClick }: { label: string; onClick(): void }) {
  return (
    <button
      type="button"
      className="band-plugin-react-prompt-x"
      aria-label={`移除 ${label}`}
      onClick={onClick}
    >
      ×
    </button>
  );
}

/** 小圆环：附件上传进度、用量。`null` 只画底圈（读不到用量）。 */
function Ring({ value }: { value: number | null }) {
  const r = 7;
  const c = 2 * Math.PI * r;
  return (
    <svg
      className="band-plugin-react-prompt-ring"
      viewBox="0 0 18 18"
      width="18"
      height="18"
      aria-hidden="true"
    >
      <circle cx="9" cy="9" r={r} fill="none" strokeWidth="2" opacity="0.3" stroke="currentColor" />
      {value !== null && (
        <circle
          cx="9"
          cy="9"
          r={r}
          fill="none"
          strokeWidth="2"
          stroke="currentColor"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0.04, Math.min(1, value)))}
          transform="rotate(-90 9 9)"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/** 本页加的图片用本机地址画缩略图，移除或卸载时释放。 */
/** 本地图片的预览地址：在 effect 里建、在同一个 effect 的清理里收，StrictMode 重跑也成对。 */
function useObjectUrl(file: File | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!file?.type.startsWith("image/") || typeof URL.createObjectURL !== "function") {
      setUrl(undefined);
      return;
    }
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url;
}

function TrayItem({
  item,
  compact,
  file,
  previewUrl,
  onRemove,
  onRetry,
  onOpen,
}: {
  item: DraftItem;
  compact: boolean | undefined;
  file: File | undefined;
  previewUrl: string | undefined;
  onRemove(): void;
  onRetry: (() => void) | undefined;
  onOpen(): void;
}) {
  const local = useObjectUrl(file);
  if (item.kind === "ref") {
    return (
      <li
        className="band-plugin-react-prompt-card"
        data-kind="quote"
        title={item.source ? `来自 ${item.source}` : undefined}
      >
        <span className="band-plugin-react-prompt-open">
          <span className="band-plugin-react-prompt-icon" aria-hidden>
            ❝
          </span>
          <span className="band-plugin-react-prompt-meta">
            {/* 有原文就只画原文，没有才回落到标签（标签是原文的截断或带记号的写法） */}
            {item.detail ? (
              <span
                className="band-plugin-react-prompt-d band-plugin-react-prompt-quote"
                title={item.label}
              >
                {item.detail}
              </span>
            ) : (
              <span className="band-plugin-react-prompt-name">{item.label}</span>
            )}
          </span>
        </span>
        <ChipX label={item.label} onClick={onRemove} />
      </li>
    );
  }
  if (item.kind === "text") {
    return (
      <li className="band-plugin-react-prompt-card" data-kind="text">
        <button
          type="button"
          className="band-plugin-react-prompt-open"
          onClick={onOpen}
          title="查看"
        >
          <span className="band-plugin-react-prompt-icon" aria-hidden>
            ¶
          </span>
          <span className="band-plugin-react-prompt-meta">
            <span className="band-plugin-react-prompt-name">{item.label}</span>
            <span className="band-plugin-react-prompt-d">
              {item.text.length} 字{item.source ? ` · 来自 ${item.source}` : ""}
            </span>
          </span>
        </button>
        <ChipX label={item.label} onClick={onRemove} />
      </li>
    );
  }
  const thumb =
    attachmentKind(item.name, item.mime) === "image" ? (local ?? previewUrl) : undefined;
  const status =
    item.state === "uploading"
      ? `上传中 ${Math.round((item.progress ?? 0) * 100)}%`
      : item.state === "failed"
        ? item.resumable && item.error
          ? item.error
          : `没传上去${item.error ? `：${item.error}` : ""}`
        : item.versionRef !== undefined
          ? "来自资料库"
          : item.originalSize !== undefined
            ? `已压缩 ${formatBytes(item.originalSize)} → ${formatBytes(item.size)}`
            : formatBytes(item.size);
  return (
    <li
      className="band-plugin-react-prompt-card"
      data-kind={thumb ? "image" : "file"}
      data-state={item.state}
      data-compact={compact || undefined}
      data-compressed={item.originalSize !== undefined || undefined}
    >
      <button
        type="button"
        className="band-plugin-react-prompt-open"
        onClick={onOpen}
        disabled={!thumb}
        title={thumb ? "查看大图" : item.name}
        aria-label={`${item.name}，${status}`}
      >
        {thumb ? (
          <img className="band-plugin-react-prompt-thumb" src={thumb} alt={item.name} />
        ) : (
          <span className="band-plugin-react-prompt-icon" aria-hidden>
            {item.versionRef ? <Icon icon={FileText} size={16} /> : fileExt(item.name)}
          </span>
        )}
        {(!thumb || item.originalSize !== undefined) && (
          <span className="band-plugin-react-prompt-meta">
            {/* 文件名整串照原样排（关自动间距，走查 C6） */}
            <span className="band-plugin-react-prompt-name band-plugin-react-prompt-file">
              {item.name}
            </span>
            <span className="band-plugin-react-prompt-d">
              {status}
              {item.source ? ` · 来自 ${item.source}` : ""}
            </span>
          </span>
        )}
        {item.state === "uploading" && (
          <span className="band-plugin-react-prompt-progress" aria-hidden="true">
            <Ring value={item.progress ?? 0} />
          </span>
        )}
      </button>
      {item.state === "failed" && onRetry && (
        <button
          type="button"
          className="band-plugin-react-prompt-retry"
          onClick={onRetry}
          title={status}
        >
          {item.resumable ? "继续" : "重试"}
        </button>
      )}
      <ChipX label={item.name} onClick={onRemove} />
    </li>
  );
}

// 输入框自己的轻量菜单：早于 overlays/Menu（UI SDK）就在，路由与模型菜单沿用它，免得同一个底栏两套焦点规则。
// TODO: 「+」、路由、模型三个菜单一起换到 overlays/Menu，行为归 UI SDK
/** 打开时优先落焦点的项：跳过 disabled 与 aria-disabled（额度不可用、工坊不可选的行）；全都不可用时退回第一项 */
const ACTIVE_ITEM = '[role^=menuitem]:not([disabled]):not([aria-disabled="true"])';

/**
 * 能摆菜单的视口高度：手机浏览器的底栏会盖住 `innerHeight` 的下沿，有 `visualViewport` 就按看得见的那块算，
 * 免得菜单最后几行落在底栏后面。
 */
function viewHeight(): number {
  return Math.min(window.innerHeight, window.visualViewport?.height ?? window.innerHeight);
}

/** fixed 浮层只在打开期间跟随布局；ResizeObserver 无法发现尺寸不变的纯平移。 */
function followLayout(measure: () => void): () => void {
  let frame = 0;
  const follow = () => {
    measure();
    frame = requestAnimationFrame(follow);
  };
  measure();
  frame = requestAnimationFrame(follow);
  return () => cancelAnimationFrame(frame);
}

function Menu({
  label,
  onClose,
  children,
  align = "start",
  kind = "menu",
  onKey,
  page,
}: {
  label: string;
  onClose(): void;
  children: ReactNode;
  /** 贴着按钮哪一边：工具栏右边的件（模型）右对齐，免得菜单伸出框外 */
  align?: "start" | "end";
  /** 用量浮层只是看，不是菜单：`dialog` */
  kind?: "menu" | "dialog";
  /** 菜单自己的快捷键（模型菜单的数字键）；返回 true 表示已处理 */
  onKey?(e: KeyboardEvent<HTMLDivElement>): boolean;
  /** 菜单里换了一页（手机档翻到「更多模型」）：内容高度变了，重摆一次（向上还是向下、限多高） */
  page?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // 位置：按钮所在的锚点（菜单的父元素）用 fixed 摆，不靠 absolute。发送框放在评论框这类自己滚动、overflow 裁剪的
  // 卡里时，absolute 的菜单会被卡的边裁掉（走查 r2 S5：「从石墨导入」被挡）；fixed 不受祖先 overflow 约束。
  // 默认向上弹，上面放不下而下面更宽时改向下，并按剩余空间限高
  const [place, setPlace] = useState<CSSProperties | undefined>();
  // biome-ignore lint/correctness/useExhaustiveDependencies: page 是菜单里换页的信号，换页内容高度变了要重摆
  useLayoutEffect(() => {
    const el = ref.current;
    const anchor = el?.parentElement;
    if (!el || !anchor) return;
    const GAP = 6;
    const EDGE = 8;
    let previous = "";
    const measure = () => {
      const a = anchor.getBoundingClientRect();
      const vh = viewHeight();
      const width = el.offsetWidth;
      const height = el.scrollHeight;
      // 相邻面板撤下、字体到达等布局变化不一定触发 resize / scroll。只在几何变化时提交位置。
      const geometry = [
        a.top,
        a.bottom,
        a.left,
        a.right,
        width,
        height,
        window.innerWidth,
        window.innerHeight,
        vh,
      ].join(",");
      if (geometry === previous) return;
      previous = geometry;
      const above = a.top - EDGE - GAP;
      const below = vh - a.bottom - EDGE - GAP;
      const up = height <= above || above >= below;
      const want = align === "end" ? a.right - width : a.left;
      const left = Math.max(EDGE, Math.min(want, window.innerWidth - width - EDGE));
      // 进场从按钮那一角放大（prompt.css 的 band-pop）：向上弹从底边长出来，向下弹从顶边
      const transformOrigin = `${align === "end" ? "right" : "left"} ${up ? "bottom" : "top"}`;
      setPlace(
        up
          ? {
              left,
              bottom: window.innerHeight - a.top + GAP,
              top: "auto",
              maxHeight: above,
              transformOrigin,
            }
          : { left, top: a.bottom + GAP, bottom: "auto", maxHeight: below, transformOrigin },
      );
    };
    const stop = followLayout(measure);
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    // 评论框这类卡自己会滚：菜单跟着按钮走
    window.addEventListener("scroll", measure, true);
    return () => {
      stop();
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [align, page]);
  useEffect(() => {
    const el = ref.current;
    // 宿主的面板自己定了焦点（比如搜索框 autoFocus）就不抢；否则落在选中的那项，没有选中的落在第一项可用的
    if (!el || el.contains(document.activeElement)) return;
    // 模型菜单里先落在选中的模型（额度行在上面，但换模型更常用）
    (
      el.querySelector<HTMLElement>(
        `${ACTIVE_ITEM}[role=menuitemradio][aria-checked="true"][data-model]`,
      ) ??
      el.querySelector<HTMLElement>(`${ACTIVE_ITEM}[role=menuitemradio][aria-checked="true"]`) ??
      el.querySelector<HTMLElement>(ACTIVE_ITEM) ??
      el.querySelector<HTMLElement>("[role^=menuitem]:not([disabled])") ??
      // 用量浮层没有菜单项：落在浮层自己（不落在「去个人设置」上，免得再按一下回车就离开页面），Esc 照样关
      el
    ).focus();
  }, []);
  const onMenuKey = withImeGuard((e: KeyboardEvent<HTMLDivElement>) => {
    // 面板里的输入框（搜索）：方向键归它自己；Esc、Tab 照旧关菜单
    const typing =
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      e.target instanceof HTMLSelectElement;
    if (typing && e.key !== "Escape" && e.key !== "Tab") return;
    if (onKey?.(e)) return;
    // 方向键能停在 aria-disabled 的项上：读屏要读出它为什么不能选（MenuItem 的约定）
    const items = Array.from(
      ref.current?.querySelectorAll<HTMLElement>("[role^=menuitem]:not([disabled])") ?? [],
    );
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = items.length;
      items[(i + (e.key === "ArrowDown" ? 1 : n - 1) + n) % n]?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      // 焦点回到打开它的按钮，不掉到 body
      ref.current?.parentElement?.querySelector<HTMLElement>(":scope > button")?.focus();
      onClose();
    } else if (e.key === "Tab") {
      onClose();
    }
  });
  return (
    <div
      ref={ref}
      className="band-plugin-react-prompt-menu"
      role={kind}
      aria-label={label}
      tabIndex={-1}
      style={place}
      onKeyDown={onMenuKey}
    >
      {children}
    </div>
  );
}

function MenuItem({
  children,
  icon,
  onSelect,
  checked,
  disabled,
}: {
  children: ReactNode;
  /** 文字前的 16px 图标位：`null` 只占位，让没图标的项和有图标的项文字对齐；不给就不占。勾选项用勾的那一格。 */
  icon?: ReactNode;
  onSelect(): void;
  checked?: boolean;
  /** 用 aria-disabled 而不是 disabled：键盘焦点还能落上去，读屏能读到「不可用」，点击不触发 onSelect、菜单也不关。 */
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="band-plugin-react-prompt-item"
      role={checked === undefined ? "menuitem" : "menuitemcheckbox"}
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onSelect}
    >
      {checked !== undefined && (
        <span className="band-plugin-react-prompt-check" aria-hidden>
          {checked ? <Icon icon={Check} /> : null}
        </span>
      )}
      {icon !== undefined && <MenuIcon>{icon}</MenuIcon>}
      <span className="band-plugin-react-prompt-meta">{children}</span>
    </button>
  );
}

function MenuIcon({ children }: { children?: ReactNode }) {
  return (
    <span className="band-plugin-react-prompt-ico" aria-hidden>
      {children}
    </span>
  );
}

function ConnectorRow({
  c,
  on,
  onToggle,
  iconSlot,
}: { c: Connector; on: boolean; onToggle(on: boolean): void; iconSlot: boolean }) {
  const meta = (
    <span className="band-plugin-react-prompt-meta">
      <span>{c.name}</span>
      <span className="band-plugin-react-prompt-d">
        {c.builtIn
          ? (c.description ?? "工坊的连接")
          : !c.authorized
            ? "要先授权"
            : (c.description ?? "")}
      </span>
    </span>
  );
  if (!c.builtIn && !c.authorized && c.authorizeUrl) {
    return (
      <a
        className="band-plugin-react-prompt-item"
        role="menuitem"
        href={c.authorizeUrl}
        target="_blank"
        rel="noreferrer"
      >
        {iconSlot && <MenuIcon />}
        {meta}
        <span className="band-plugin-react-prompt-d">去授权</span>
      </a>
    );
  }
  return (
    <button
      type="button"
      className="band-plugin-react-prompt-item"
      role="menuitemcheckbox"
      aria-checked={on}
      disabled={c.builtIn || !c.authorized}
      onClick={() => onToggle(!on)}
    >
      {iconSlot && <MenuIcon />}
      {meta}
      <span className="band-plugin-react-prompt-switch" data-on={on || undefined} aria-hidden />
    </button>
  );
}

function SourcePanel({
  source,
  onAdd,
  onClose,
}: {
  source: AttachSource;
  onAdd(items: AddableItem[]): number;
  onClose(): void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState<string | null>(null);
  const addRef = useRef(onAdd);
  addRef.current = onAdd;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  // 按来源 id 挂一次：宿主每次渲染新建 sources 数组也不会把插件的选择器拆了重挂
  const mountRef = useRef(source.mount);
  mountRef.current = source.mount;
  const { id, source: owner } = source;
  useEffect(() => {
    const el = ref.current;
    if (!el || !id) return;
    try {
      // 挂载出错只影响这个来源（协议 §3.5 的隔离）
      return mountRef.current(el, {
        add: (items) => addRef.current(items),
        close: () => closeRef.current(),
      });
    } catch (e) {
      setErr(`${owner} 的选择器没打开：${errorText(e)}`);
      return undefined;
    }
  }, [id, owner]);
  return (
    <section className="band-plugin-react-prompt-source" aria-label={source.label}>
      <div className="band-plugin-react-prompt-source-h">
        <span>{source.label}</span>
        <span className="band-plugin-react-prompt-d">{source.source}</span>
        <span className="grow" />
        <button
          type="button"
          className="band-plugin-react-prompt-x"
          aria-label="关闭"
          onClick={onClose}
        >
          ×
        </button>
      </div>
      {err && <div className="band-plugin-react-error">{err}</div>}
      <div ref={ref} />
    </section>
  );
}

function Preview({
  item,
  file,
  previewUrl,
  onClose,
  onInline,
}: {
  item: DraftItem;
  file: File | undefined;
  previewUrl: string | undefined;
  onClose(): void;
  onInline: (() => void) | undefined;
}) {
  const local = useObjectUrl(file);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d || d.open) return;
    // 不支持模态对话框的环境（老浏览器、jsdom）退回成普通打开
    if (typeof d.showModal === "function") d.showModal();
    else d.setAttribute("open", "");
  }, []);
  const name = item.kind === "file" ? item.name : item.label;
  return (
    <dialog
      ref={ref}
      className="band-plugin-react-prompt-preview"
      aria-label={name}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={withImeGuard((e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      })}
    >
      <div className="band-plugin-react-prompt-preview-h">
        <span className="band-plugin-react-prompt-name band-plugin-react-prompt-file">{name}</span>
        <span className="grow" />
        {onInline && (
          <button type="button" className="btn sm" onClick={onInline}>
            放回正文
          </button>
        )}
        <button
          type="button"
          className="band-plugin-react-prompt-x"
          aria-label="关闭预览"
          onClick={onClose}
        >
          ×
        </button>
      </div>
      {item.kind === "text" ? (
        <pre className="band-plugin-react-prompt-pre">{item.text}</pre>
      ) : (
        <img className="band-plugin-react-prompt-big" src={local ?? previewUrl} alt={name} />
      )}
    </dialog>
  );
}

/** 空值（null、false、空串、只有空白）不画：宿主常把提醒存成 `useState("")` */
function isEmptyNode(n: unknown): boolean {
  return n == null || n === false || n === true || (typeof n === "string" && n.trim() === "");
}

function isComposerNotice(n: unknown): n is ComposerNotice {
  return typeof n === "object" && n !== null && !isValidElement(n) && "text" in n;
}

function HostNotice({ notice }: { notice: ReactNode | ComposerNotice }) {
  const n: ComposerNotice = isComposerNotice(notice) ? notice : { text: notice as ReactNode };
  return (
    <div
      className="band-plugin-react-prompt-notice"
      data-tone={n.tone}
      role={n.tone === "bad" ? "alert" : "status"}
    >
      <Icon
        icon={n.pending ? LoaderCircle : CircleAlert}
        className="band-plugin-react-prompt-notice-ico"
        data-spin={n.pending || undefined}
      />
      <span>{n.text}</span>
      {n.action && (
        <button
          type="button"
          className="btn sm band-plugin-react-prompt-notice-act"
          onClick={n.action.onClick}
        >
          {n.action.label}
        </button>
      )}
    </div>
  );
}

function RouteRow({
  item,
  head,
  separated,
  onPick,
}: {
  item: ComposerRouteItem;
  head?: string;
  separated: boolean;
  onPick(): void;
}) {
  return (
    <>
      {separated && <hr className="band-plugin-react-prompt-sep" />}
      {head && <div className="band-plugin-react-prompt-group">{head}</div>}
      <button
        type="button"
        className="band-plugin-react-prompt-item"
        role={item.checked === undefined ? "menuitem" : "menuitemradio"}
        aria-checked={item.checked}
        aria-disabled={item.disabled || undefined}
        onClick={item.disabled ? undefined : onPick}
      >
        <span className="band-plugin-react-prompt-lead" aria-hidden>
          {item.icon}
        </span>
        <span className="band-plugin-react-prompt-meta">
          <span>{item.label}</span>
          {item.detail && <span className="band-plugin-react-prompt-d">{item.detail}</span>}
        </span>
        {item.checked ? (
          <Icon icon={Check} className="band-plugin-react-prompt-ok" />
        ) : item.badge ? (
          <span className="band-plugin-react-prompt-ctl-badge">{item.badge}</span>
        ) : null}
      </button>
    </>
  );
}

/** 模型菜单下半段直接摆几个；多的收进「更多模型」，向右展开（手机档翻到第二层）。 */
const TOP_MODELS = 4;
/** 「更多模型」超过这么多才给搜索框 */
const SEARCH_FROM = 8;
/** 「更多模型」桌面子菜单最高多少（同主菜单 prompt.css 的 max-height）：再多就在里面滚 */
const SUB_MAX_H = 360;

/** 换 key 时模型怎么跟：原模型那个也有就保留，没有就换成它的默认模型（没标默认取第一个）。 */
function keepModel(k: ComposerKey, model: string): string {
  if (k.models.some((m) => m.id === model && !m.unavailable)) return model;
  return (k.models.find((m) => m.isDefault) ?? k.models[0])?.id ?? "";
}

/** 一个 key 的用量写成一句短话：「已用 37%」「$74 / $200」「暂不支持查看用量」。 */
function usageText(u: ComposerQuota | undefined): string {
  if (!u || u.ratio === null) return "暂不支持查看用量";
  if (u.used && u.total) return `${u.used} / ${u.total}`;
  return `已用 ${Math.round(u.ratio * 100)}%`;
}

/** 直接摆出来的几个：默认模型、当前选的，再按原顺序补满；其余进「更多模型」。 */
function splitModels(
  models: readonly ComposerModelOption[],
  current: string,
): { top: ComposerModelOption[]; rest: ComposerModelOption[] } {
  const picked: ComposerModelOption[] = [];
  const add = (m: ComposerModelOption | undefined) => {
    if (m && !picked.includes(m) && picked.length < TOP_MODELS) picked.push(m);
  };
  add(models.find((m) => m.isDefault));
  add(models.find((m) => m.id === current));
  for (const m of models) add(m);
  return { top: picked, rest: models.filter((m) => !picked.includes(m)) };
}

function ModelButton({
  model,
  open,
  disabled,
  narrow,
  onToggle,
}: {
  model: ComposerModel;
  open: boolean;
  disabled?: boolean;
  narrow?: boolean;
  onToggle(): void;
}) {
  const key = selectedKey(model);
  // 当前值不在选项里（模型下架了、key 被删了）：不冒充第一个，写「选模型」
  const current = key?.models.find((o) => o.id === model.value.model);
  const tone = quotaTone(key?.usage);
  const name = current?.name ?? "选模型";
  const label = key ? `${name} · ${key.name}` : name;
  // 按钮上只写模型名（手机档写短名）；花哪把 key 在悬停提示、读屏名与菜单里
  const shown = narrow ? (current?.short ?? name) : name;
  return (
    <button
      type="button"
      className="band-plugin-react-prompt-ctl"
      data-kind="model"
      data-tone={tone}
      disabled={disabled}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-label={label}
      title={label}
      onClick={onToggle}
    >
      <span className="band-plugin-react-prompt-ctl-name">{shown}</span>
      <Icon icon={ChevronDown} className="band-plugin-react-prompt-chev" />
    </button>
  );
}

const CheckSlot = ({ on }: { on: boolean }) =>
  on ? (
    <Icon icon={Check} className="band-plugin-react-prompt-ok" />
  ) : (
    <span className="band-plugin-react-prompt-ok" aria-hidden />
  );

function ModelRow({
  o,
  on,
  digit,
  onPick,
  onEnter,
}: {
  o: ComposerModelOption;
  on: boolean;
  digit?: number | undefined;
  onPick(): void;
  onEnter?(): void;
}) {
  const tip = o.unavailable ?? o.detail;
  return (
    <button
      type="button"
      className="band-plugin-react-prompt-item"
      role="menuitemradio"
      data-model=""
      aria-checked={on}
      aria-disabled={o.unavailable ? true : undefined}
      aria-keyshortcuts={digit ? String(digit) : undefined}
      title={tip ? `${o.name} · ${tip}` : o.name}
      onMouseEnter={onEnter}
      onClick={o.unavailable ? undefined : onPick}
    >
      <span className="band-plugin-react-prompt-line">
        <span className="band-plugin-react-prompt-n">{o.name}</span>
        {o.tag && <span className="tag">{o.tag}</span>}
        {o.isDefault && <span className="band-plugin-react-prompt-soft">默认</span>}
      </span>
      {o.rate && <span className="band-plugin-react-prompt-rate">{o.rate}</span>}
      <CheckSlot on={on} />
    </button>
  );
}

/** 「更多模型」：桌面向右弹一层（右边放不下向左），手机档整块翻到第二层；超过 8 个带搜索框。 */
function MoreModels({
  models,
  current,
  narrow,
  anchor,
  onPick,
  onBack,
}: {
  models: readonly ComposerModelOption[];
  current: string;
  narrow?: boolean;
  anchor: HTMLElement | null;
  onPick(id: string): void;
  /** 收回：焦点还给「更多模型」那一行 */
  onBack(): void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [place, setPlace] = useState<CSSProperties | undefined>();
  const search = models.length > SEARCH_FROM;
  const hits = q.trim()
    ? models.filter((m) => m.name.toLowerCase().includes(q.trim().toLowerCase()))
    : models;
  useLayoutEffect(() => {
    if (narrow) return;
    const el = ref.current;
    const menu = anchor?.closest<HTMLElement>(".band-plugin-react-prompt-menu");
    if (!el || !anchor || !menu) return;
    const EDGE = 8;
    const GAP = 4;
    // 搜索筛短列表时保留初始高度，顶边（搜索框）不跳；布局移动仍跟随父菜单和「更多模型」那一行。
    const contentHeight = el.scrollHeight;
    let previous = "";
    return followLayout(() => {
      const m = menu.getBoundingClientRect();
      const a = anchor.getBoundingClientRect();
      const w = el.offsetWidth;
      const vh = viewHeight();
      const geometry = [m.left, m.right, a.bottom, w, window.innerWidth, vh].join(",");
      if (geometry === previous) return;
      previous = geometry;
      const left = m.right + GAP + w <= window.innerWidth - EDGE ? m.right + GAP : m.left - GAP - w;
      // 底边对齐触发项，往上长；顶上放不下就下移，矮窗口再按可用高度收。
      const h = Math.min(contentHeight, SUB_MAX_H, vh - EDGE * 2);
      const top = Math.max(EDGE, Math.min(a.bottom - h, vh - EDGE - h));
      setPlace({ left: Math.max(EDGE, left), top, maxHeight: h });
    });
  }, [anchor, narrow]);
  useEffect(() => {
    const el = ref.current;
    (
      el?.querySelector<HTMLElement>("input") ??
      el?.querySelector<HTMLElement>(`${ACTIVE_ITEM}[aria-checked="true"]`) ??
      el?.querySelector<HTMLElement>(ACTIVE_ITEM)
    )?.focus();
  }, []);
  const onSubKey = withImeGuard((e: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(ref.current?.querySelectorAll<HTMLElement>("[role^=menuitem]") ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    const typing = e.target instanceof HTMLInputElement;
    if (e.key === "ArrowDown" || (e.key === "ArrowUp" && !typing)) {
      e.preventDefault();
      e.stopPropagation();
      const n = items.length;
      if (n === 0) return;
      items[i < 0 ? 0 : (i + (e.key === "ArrowDown" ? 1 : n - 1)) % n]?.focus();
    } else if (e.key === "Escape" || (e.key === "ArrowLeft" && !typing)) {
      e.preventDefault();
      e.stopPropagation();
      onBack();
    } else if (e.key === "Enter" && typing && hits[0] && !hits[0].unavailable) {
      e.preventDefault();
      e.stopPropagation();
      onPick(hits[0].id);
    } else if (e.key !== "Tab") {
      // 菜单自己的方向键与数字键不管这一层
      e.stopPropagation();
    }
  });
  return (
    <div
      ref={ref}
      className="band-plugin-react-prompt-sub"
      data-narrow={narrow || undefined}
      role="menu"
      aria-label="更多模型"
      style={place}
      onKeyDown={onSubKey}
    >
      {narrow && (
        <button
          type="button"
          className="band-plugin-react-prompt-item band-plugin-react-prompt-back"
          role="menuitem"
          onClick={onBack}
        >
          <Icon icon={ChevronLeft} className="band-plugin-react-prompt-ok" />
          <span className="band-plugin-react-prompt-meta">更多模型</span>
        </button>
      )}
      {search && (
        <label className="band-plugin-react-prompt-find">
          <Icon icon={Search} />
          <input
            value={q}
            placeholder="找模型"
            aria-label="找模型"
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
      )}
      <div className="band-plugin-react-prompt-subs">
        {hits.map((o) => (
          <ModelRow key={o.id} o={o} on={o.id === current} onPick={() => onPick(o.id)} />
        ))}
        {hits.length === 0 && (
          <p className="band-plugin-react-prompt-mfoot">没有叫「{q.trim()}」的模型</p>
        )}
      </div>
    </div>
  );
}

function ModelMenu({
  model,
  narrow,
  onClose,
  onDone,
}: {
  model: ComposerModel;
  narrow?: boolean;
  onClose(): void;
  onDone(): void;
}) {
  const [more, setMore] = useState(false);
  const [moreRow, setMoreRow] = useState<HTMLButtonElement | null>(null);
  const focusOnBack = useRef(false);
  // 窄屏会卸载父菜单行，等返回后的新节点挂好再归还焦点；悬停收起不抢焦点。
  useLayoutEffect(() => {
    if (!more && moreRow && focusOnBack.current) {
      focusOnBack.current = false;
      moreRow.focus();
    }
  }, [more, moreRow]);
  // 点 key 就换（模型照 keepModel 跟），菜单不关；宿主回写前先按点的那把画
  const [browse, setBrowse] = useState(model.value.key);
  const keys = composerKeys(model);
  const key = keys.find((k) => k.id === browse) ?? selectedKey(model);
  const models = key?.models ?? [];
  // 看的是别的 key 时，「当前」按换过去会落到的那个算（同 keepModel），只用来排前几个，不画勾
  const current = !key
    ? model.value.model
    : key.id === model.value.key
      ? model.value.model
      : keepModel(key, model.value.model);
  const { top, rest } = splitModels(models, current);
  // 数字键只给选得了的那几个；菜单里不画数字（不显示快捷键）
  const picks = top.filter((o) => !o.unavailable);
  const commit = (value: ComposerModelValue) => {
    model.onChange(value);
    onDone();
  };
  const pickModel = (id: string) => {
    if (!key) return;
    commit({ key: key.id, model: id });
  };
  const back = () => {
    focusOnBack.current = true;
    setMore(false);
  };
  return (
    <Menu
      label="模型与 key"
      align="end"
      page={narrow && more ? "more" : "main"}
      onClose={onClose}
      onKey={(e) => {
        if (e.key === "ArrowRight" && document.activeElement === moreRow) {
          e.preventDefault();
          setMore(true);
          return true;
        }
        // 数字键直接选前几个模型（菜单里不画出来）
        if (e.metaKey || e.ctrlKey || e.altKey) return false;
        const n = Number(e.key);
        const hit = Number.isInteger(n) && n >= 1 ? picks[n - 1] : undefined;
        if (!hit) return false;
        e.preventDefault();
        pickModel(hit.id);
        return true;
      }}
    >
      {narrow && more && key ? (
        <MoreModels
          models={rest}
          current={current}
          narrow
          anchor={moreRow}
          onPick={pickModel}
          onBack={back}
        />
      ) : (
        <>
          {model.groups.map((g, gi) =>
            g.keys.length === 0 ? null : (
              <div key={`${g.title}-${gi}`} className="band-plugin-react-prompt-keys">
                <div className="band-plugin-react-prompt-group">
                  {g.unavailable ? `${g.title} · ${g.unavailable}` : g.title}
                </div>
                {g.keys.map((k) => {
                  const off = !!(g.unavailable || k.unavailable);
                  const on = k.id === key?.id;
                  const why = g.unavailable ?? k.unavailable;
                  return (
                    <button
                      key={k.id}
                      type="button"
                      className="band-plugin-react-prompt-item"
                      role="menuitemradio"
                      data-key=""
                      aria-checked={on}
                      aria-disabled={off || undefined}
                      title={why ? `${k.name} · ${why}` : k.name}
                      onMouseEnter={() => setMore(false)}
                      onClick={
                        off || on
                          ? undefined
                          : () => {
                              setMore(false);
                              setBrowse(k.id);
                              model.onChange({ key: k.id, model: keepModel(k, model.value.model) });
                            }
                      }
                    >
                      <span className="band-plugin-react-prompt-line">
                        <span className="band-plugin-react-prompt-n">{k.name}</span>
                        <span className="tag">{k.from}</span>
                      </span>
                      <CheckSlot on={on} />
                    </button>
                  );
                })}
              </div>
            ),
          )}
          {key && (
            <div className="band-plugin-react-prompt-keys">
              <div className="band-plugin-react-prompt-group">模型</div>
              {models.length === 0 ? (
                <p className="band-plugin-react-prompt-mfoot">这个 key 没有可选的模型</p>
              ) : (
                top.map((o) => {
                  const at = picks.indexOf(o);
                  return (
                    <ModelRow
                      key={o.id}
                      o={o}
                      on={o.id === current && key.id === model.value.key}
                      digit={at >= 0 ? at + 1 : undefined}
                      onPick={() => pickModel(o.id)}
                      onEnter={() => setMore(false)}
                    />
                  );
                })
              )}
              {rest.length > 0 && (
                <button
                  ref={setMoreRow}
                  type="button"
                  className="band-plugin-react-prompt-item"
                  role="menuitem"
                  aria-haspopup="menu"
                  aria-expanded={more}
                  data-hot={more || undefined}
                  onMouseEnter={narrow ? undefined : () => setMore(true)}
                  onClick={() => setMore(true)}
                >
                  <span className="band-plugin-react-prompt-line">
                    <span className="band-plugin-react-prompt-n">更多模型</span>
                    <span className="band-plugin-react-prompt-soft">{rest.length}</span>
                  </span>
                  <Icon icon={ChevronRight} className="band-plugin-react-prompt-ok" />
                </button>
              )}
            </div>
          )}
          {!isEmptyNode(model.foot) && (
            <p className="band-plugin-react-prompt-mfoot">{model.foot}</p>
          )}
          {!narrow && more && key && (
            <MoreModels
              models={rest}
              current={key.id === model.value.key ? current : ""}
              anchor={moreRow}
              onPick={pickModel}
              onBack={back}
            />
          )}
        </>
      )}
    </Menu>
  );
}

/** 用量圆环：选中那个 key 用了多少；读不到是空灰圈。 */
function UsageButton({
  current,
  open,
  disabled,
  onToggle,
}: {
  current: ComposerKey | undefined;
  open: boolean;
  disabled?: boolean | undefined;
  onToggle(): void;
}) {
  const u = current?.usage;
  const known = !!u && u.ratio !== null;
  const pct = known ? Math.min(100, Math.max(0, Math.round((u.ratio ?? 0) * 100))) : 0;
  const tone = quotaTone(u);
  const label = current
    ? known
      ? `${current.name} 已用 ${pct}%`
      : `${current.name} 暂不支持查看用量`
    : "用量";
  return (
    <button
      type="button"
      className="band-plugin-react-prompt-ctl"
      data-icon=""
      data-kind="usage"
      data-tone={tone}
      disabled={disabled}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={label}
      title={label}
      onClick={onToggle}
    >
      <Ring value={known ? pct / 100 : null} />
    </button>
  );
}

/** 用量浮层：菜单里出现的每把 key 一行，读得到的画进度条；只看不选。 */
function UsagePanel({ model, onDone }: { model: ComposerModel; onDone(): void }) {
  const seen = new Set<string>();
  const keys = composerKeys(model).filter((k) => !seen.has(k.id) && seen.add(k.id));
  return (
    <>
      <div className="band-plugin-react-prompt-group">用量</div>
      {keys.map((k) => {
        const u = k.usage;
        const known = !!u && u.ratio !== null;
        const tone = quotaTone(u);
        const cls = tone === "out" ? " bad" : tone === "warn" ? " warn" : "";
        const on = k.id === model.value.key;
        return (
          <div
            key={k.id}
            className="band-plugin-react-prompt-use"
            data-on={on || undefined}
            data-tone={tone}
          >
            <span className="band-plugin-react-prompt-use-h">
              <span className="band-plugin-react-prompt-use-n">{k.name}</span>
              {on && <span className="badge sm">在用</span>}
              <span className="band-plugin-react-prompt-use-d">
                {known ? (u?.note ?? usageText(u)) : `${k.from} · 暂不支持查看用量`}
              </span>
              <span className="band-plugin-react-prompt-use-v">
                {known ? `${Math.round((u?.ratio ?? 0) * 100)}%` : "—"}
              </span>
            </span>
            {known && (
              <span
                className={`progress thin${cls}`}
                style={
                  {
                    "--p": `${Math.min(100, Math.round((u?.ratio ?? 0) * 100))}%`,
                  } as CSSProperties
                }
              />
            )}
          </div>
        );
      })}
      {!isEmptyNode(model.usageNote) && (
        <p className="band-plugin-react-prompt-mfoot">{model.usageNote}</p>
      )}
      {model.usageLink && (
        <button
          type="button"
          className="band-plugin-react-prompt-item band-plugin-react-prompt-use-link"
          // 浮层里方向键只在 menuitem 之间走：给链接这个角色，键盘才走得到
          role="menuitem"
          onClick={() => {
            onDone();
            model.usageLink?.onClick();
          }}
        >
          <span className="band-plugin-react-prompt-meta">{model.usageLink.label}</span>
          <Icon icon={ArrowRight} className="band-plugin-react-prompt-ok" />
        </button>
      )}
    </>
  );
}

function dataAttrs(data: Readonly<Record<string, string>> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(data ?? {})) out[`data-${k}`] = v;
  return out;
}

/** 正文里提到的成员与 Agent：`@名字` 按已知名字认，长名先配 */
function mentionPattern(members: readonly MemberView[] | undefined): RegExp | null {
  const names = (members ?? []).map((m) => m.displayName).filter(Boolean);
  if (names.length === 0) return null;
  const esc = names
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // 与 plugin-react 的 mentionsIn 同一条边界：名字后面紧跟字母数字下划线的不算点名
  return new RegExp(`@(?:${esc.join("|")})(?![A-Za-z0-9_])`, "g");
}

function hasMention(text: string, members: readonly MemberView[] | undefined): boolean {
  const re = mentionPattern(members);
  return !!re && re.test(text);
}

/**
 * 文本框里的 @名字 写成蓝字：文本框本身的字透明、只留光标，下面垫一层同字体同排版的镜像，
 * 镜像里 @名字 用 `--accent-text`。没有提到任何人时不画镜像，文本框照常
 */
function MentionMirror({
  text,
  members,
  textRef,
}: {
  text: string;
  members: readonly MemberView[] | undefined;
  textRef: { current: HTMLTextAreaElement | null };
}) {
  const ref = useRef<HTMLDivElement>(null);
  const re = mentionPattern(members);
  const on = !!re && hasMention(text, members);
  useLayoutEffect(() => {
    const el = ref.current;
    // 镜像排在文本框前面：首次挂载时它的 layout effect 先于文本框的 ref 绑定，textRef 还是空；
    // 直接取紧跟的兄弟节点，打开已带 @ 的草稿时也能当场对齐
    const next = el?.nextElementSibling;
    const ta = textRef.current ?? (next instanceof HTMLTextAreaElement ? next : null);
    if (!on || !ta || !el) return;
    const cs = getComputedStyle(ta);
    for (const k of [
      "paddingTop",
      "paddingRight",
      "paddingBottom",
      "paddingLeft",
      "fontSize",
      "fontFamily",
      "lineHeight",
      "letterSpacing",
      "tabSize",
      "boxSizing",
      "borderTopWidth",
      "borderRightWidth",
      "borderBottomWidth",
      "borderLeftWidth",
    ] as const)
      el.style[k] = cs[k];
    el.style.borderStyle = "solid";
    el.style.borderColor = "transparent";
    // 文本框出了竖滚动条时，它的排版宽度会窄一截；镜像右侧补上同样的宽度，两层在同一处折行
    const bar =
      ta.offsetWidth -
      ta.clientWidth -
      Number.parseFloat(cs.borderLeftWidth) -
      Number.parseFloat(cs.borderRightWidth);
    el.style.paddingRight = `${Number.parseFloat(cs.paddingRight) + Math.max(0, bar)}px`;
    const sync = () => {
      el.scrollTop = ta.scrollTop;
    };
    sync();
    ta.addEventListener("scroll", sync);
    return () => ta.removeEventListener("scroll", sync);
  });
  if (!on || !re) return null;
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > last) parts.push(text.slice(last, i));
    parts.push(
      <span key={i} className="band-plugin-react-prompt-at">
        {m[0]}
      </span>,
    );
    last = i + m[0].length;
  }
  parts.push(`${text.slice(last)}\u200b`);
  return (
    <div ref={ref} className="band-plugin-react-prompt-mirror" aria-hidden>
      {parts}
    </div>
  );
}
