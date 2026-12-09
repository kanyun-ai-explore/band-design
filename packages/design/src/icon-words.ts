import {
  Activity,
  Bell,
  BookOpen,
  Bug,
  CalendarClock,
  CircleMinus,
  Compass,
  Copy,
  CopyPlus,
  Cpu,
  Disc3,
  Download,
  ExternalLink,
  Eye,
  FolderInput,
  FolderPlus,
  FolderUp,
  Gauge,
  GitBranch,
  GitCommitHorizontal,
  History,
  House,
  Inbox,
  Info,
  KeyRound,
  Laptop,
  Library,
  Link,
  ListChecks,
  Locate,
  type LucideIcon,
  Maximize2,
  MessageSquareWarning,
  NotebookText,
  Pencil,
  Pin,
  PinOff,
  Plug,
  Puzzle,
  RefreshCw,
  RotateCcw,
  Server,
  Settings,
  Shapes,
  Smartphone,
  SquarePlus,
  SquareTerminal,
  Stamp,
  SunMoon,
  TextQuote,
  Trash2,
  Undo2,
  Upload,
  UserCheck,
  Users,
} from "lucide-react";

// 名称用 lucide 的声明拼写，不依赖压缩后的组件名或 SVG 类名。
const icons = {
  activity: Activity,
  bell: Bell,
  "book-open": BookOpen,
  bug: Bug,
  "calendar-clock": CalendarClock,
  "circle-minus": CircleMinus,
  compass: Compass,
  copy: Copy,
  "copy-plus": CopyPlus,
  cpu: Cpu,
  "disc-3": Disc3,
  download: Download,
  "external-link": ExternalLink,
  eye: Eye,
  "folder-input": FolderInput,
  "folder-plus": FolderPlus,
  "folder-up": FolderUp,
  gauge: Gauge,
  "git-branch": GitBranch,
  "git-commit-horizontal": GitCommitHorizontal,
  history: History,
  house: House,
  inbox: Inbox,
  info: Info,
  "key-round": KeyRound,
  laptop: Laptop,
  library: Library,
  link: Link,
  "list-checks": ListChecks,
  locate: Locate,
  "maximize-2": Maximize2,
  "message-square-warning": MessageSquareWarning,
  "notebook-text": NotebookText,
  pencil: Pencil,
  pin: Pin,
  "pin-off": PinOff,
  plug: Plug,
  puzzle: Puzzle,
  "refresh-cw": RefreshCw,
  "rotate-ccw": RotateCcw,
  server: Server,
  settings: Settings,
  shapes: Shapes,
  smartphone: Smartphone,
  "square-plus": SquarePlus,
  "square-terminal": SquareTerminal,
  stamp: Stamp,
  "sun-moon": SunMoon,
  "text-quote": TextQuote,
  "trash-2": Trash2,
  "undo-2": Undo2,
  upload: Upload,
  "user-check": UserCheck,
  users: Users,
} satisfies Record<string, LucideIcon>;

type IconWords = Record<string, keyof typeof icons>;

const actionWords = {
  在新标签页打开: "external-link",
  在新窗口打开: "external-link",
  "在 GitLab 打开": "external-link",
  在仓库里打开: "external-link",
  下载原文件: "download",
  复制链接: "link",
  复制项目链接: "link",
  复制工坊链接: "link",
  复制成员链接: "link",
  复制: "copy",
  "复制为 Markdown": "copy",
  复制分支名: "copy",
  复制提交号: "copy",
  引用: "text-quote",
  版本历史: "history",
  查看历史: "history",
  记忆的历史: "history",
  升级记录: "history",
  成员: "users",
  成员与可见范围: "users",
  手机评审页: "smartphone",
  单独打开这份产物: "maximize-2",
  项目设置: "settings",
  改这个工坊: "pencil",
  重命名: "pencil",
  基于它新建工坊: "copy-plus",
  "交给本地 agent": "laptop",
  下载: "download",
  全部下载: "download",
  上传文件: "upload",
  上传文件夹: "folder-up",
  新建文件夹: "folder-plus",
  移到: "folder-input",
  加到其他项目: "square-plus",
  从项目移除: "circle-minus",
  在项目里看: "locate",
  在项目页里看: "locate",
  回到所在消息: "locate",
  跟上最新: "refresh-cw",
  退回上一版: "undo-2",
  恢复默认布局: "rotate-ccw",
  编辑模型配置: "cpu",
  排障链接: "bug",
  进度和产物: "list-checks",
  项目动态: "activity",
  资料库: "library",
  置顶: "pin",
  取消置顶: "pin-off",
  删除: "trash-2",
  分支: "git-branch",
  提交: "git-commit-horizontal",
} satisfies IconWords;

const placeWords = {
  // 侧栏
  首页: "house",
  待我处理: "house",
  工坊: "shapes",
  关于工坊: "info",
  资料库: actionWords.资料库,
  插件: "puzzle",
  反馈: "message-square-warning",
  反馈问题: "message-square-warning",
  // 个人菜单
  设置: "settings",
  我的反馈: "message-square-warning",
  更新: "disc-3",
  使用指引: "compass",
  使用文档: "book-open",
  "关于 Band": "info",
  // 个人设置
  模型配置: "cpu",
  网络凭据: "key-round",
  用量: "gauge",
  我的连接: "plug",
  "平台 token": "square-terminal",
  "本地 agent": "laptop",
  通知: "bell",
  定时任务: "calendar-clock",
  外观: "sun-moon",
  部署级连接: "server",
  内测名单: "user-check",
  反馈管理: "inbox",
  产品更新: "disc-3",
  // 项目设置
  成员: actionWords.成员,
  谁能看: "eye",
  批准: "stamp",
  模型与凭据: "cpu",
  连接器: "plug",
  记忆: "notebook-text",
  通知渠道: "bell",
  删除与恢复: "trash-2",
} satisfies IconWords;

function toIcons(words: IconWords): Readonly<Record<string, LucideIcon>> {
  return Object.fromEntries(Object.entries(words).map(([word, name]) => [word, icons[name]]));
}

/** 图标词表供编写调用处与校验使用，组件不按界面文字自动配图标。 */
export const ACTION_ICONS = /* @__PURE__ */ toIcons(actionWords);
export const PLACE_ICONS = /* @__PURE__ */ toIcons(placeWords);
/** 界面说法到 lucide 声明名，同一词表供校验与文档生成使用。 */
export const ICON_NAMES: Record<string, string> = { ...actionWords, ...placeWords };

/** 插件未声明图标时的兜底。 */
export const PLUGIN_FALLBACK_ICON: LucideIcon = Puzzle;

/** 去掉末尾的「…」和「 · 补充」，按界面说法查（线性扫描，避免空白回溯）。 */
export function wordOf(label: string): string {
  let cut = label.length;
  let idx = label.indexOf("·");
  while (idx !== -1) {
    if (
      idx > 0 &&
      idx + 1 < label.length &&
      /\s/.test(label[idx - 1] ?? "") &&
      /\s/.test(label[idx + 1] ?? "") &&
      label.indexOf("\n", idx) === -1
    ) {
      let start = idx - 1;
      while (start > 0 && /\s/.test(label[start - 1] ?? "")) start--;
      cut = start;
      break;
    }
    idx = label.indexOf("·", idx + 1);
  }
  let s = label.slice(0, cut).trim();
  if (s.endsWith("…")) s = s.slice(0, -1).trimEnd();
  return s;
}

function lookup(table: Readonly<Record<string, LucideIcon>>, label: string) {
  const word = wordOf(label);
  return Object.hasOwn(table, word) ? table[word] : undefined;
}

export function actionIcon(label: string): LucideIcon | undefined {
  return lookup(ACTION_ICONS, label);
}

export function placeIcon(label: string): LucideIcon | undefined {
  return lookup(PLACE_ICONS, label);
}
