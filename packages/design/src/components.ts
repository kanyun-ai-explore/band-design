/** 只由 props 驱动的展示件：不读 ctx、不发请求，不加载 Markdown 解析。 */
export { Icon, type IconProps } from "./icon";
export { resolveContributionIcon } from "./contribution-icon";
export {
  ACTION_ICONS,
  ICON_NAMES,
  PLACE_ICONS,
  PLUGIN_FALLBACK_ICON,
  actionIcon,
  placeIcon,
  wordOf,
} from "./icon-words";
export { UserMenuItem, type UserMenuItemProps } from "./user-menu-item";
export {
  Chord,
  DoneDisc,
  FailedDisc,
  Fermata,
  Meter,
  NewDot,
  Notehead,
  Saxophone,
  Trumpet,
  Violin,
  WaitingRing,
} from "./band-icons";
export * from "./ui";
export * from "./settings/kit";
export * from "./person-picker";
export * from "./person-list";
export * from "./agent-trace";
export * from "./status/AgentRun";
export * from "./wait-game";
export * from "./status/LiveStatus";
export * from "./status/clock";
export * from "./status/When";
export * from "./status/member-name";
export * from "./status/on-page";
export * from "./message/message-list";
export * from "./overlays";
export * from "./segmented";
export * from "./version-pager";
export * from "./turn-strip";
export * from "./model-config";
export * from "./file-card";
export * from "./reveal";
export * from "./gutter";
export * from "./page";
export * from "./search";
export { MESSAGE_EMOJI, MESSAGE_EMOJI_MEANING } from "./message/reactions";
export type { MessageActor, MessageEmoji, MessageReaction } from "./message/reactions";

export * from "./controls";
export { ToastHost } from "./toast/ToastHost";
export { toast, dismissToast, dismissAllToasts } from "./toast/store";
export type { ToastAction, ToastItem, ToastKind, ToastOptions } from "./toast/store";

export { Message } from "./message/MessageView";
export type { MessageData, MessageProps } from "./message/MessageView";
export * from "./message/AttachmentList";
export * from "./prompt/Composer";
export * from "./prompt/draft";
export { ExternalImportPanel, importFrom } from "./prompt/ExternalImport";
export type { ExternalImportBrowseSource, ExternalImportSource } from "./prompt/ExternalImport";
export * from "./settled-text";
export { mentionCandidates } from "./mention-candidates";

export * from "./skeleton/Skeleton";
export { PlaceholderSkeleton } from "./skeleton/Placeholder";
export type { PlaceholderShape, PlaceholderSkeletonProps } from "./skeleton/Placeholder";
export {
  LAYOUT_SNAPSHOT_LIMITS,
  LayoutSkeleton,
  PageHeadSkeleton,
  SlotPlaceholder,
  presetLayoutSnapshot,
  readLayoutSnapshot,
  writeLayoutSnapshot,
} from "./skeleton/Layout";
export type {
  LayoutSnapshot,
  RegionSnapshot,
  SlotShape,
  SlotSnapshot,
} from "./skeleton/Layout";
// 保留，勿删：公开面只增不删（两个常量已随 PR1 合入）。
export { useDelayedVisible, SKELETON_DELAY_MS, SKELETON_MIN_VISIBLE_MS } from "./skeleton/delayed";
export type { DelayedVisibleOptions } from "./skeleton/delayed";
export {
  type ExternalDirectoryEntry,
  ExternalDocumentDetails,
  ExternalDocumentDialog,
  type ExternalDocumentDialogProps,
  ExternalDocumentLogo,
  ExternalDocumentProgress,
  ExternalLocationPicker,
} from "./external-document";
export * from "./sheet/Sheet";
export { SHEET_QUERY, attachSheet, settle } from "./sheet/gesture";
export type { SheetState } from "./sheet/gesture";
export { PagerLayer } from "./pager/PagerLayer";
export type { PagerLayerProps } from "./pager/PagerLayer";
export {
  HOLD_TO_PAUSE_MS,
  SWIPE_AXIS_RATIO,
  SWIPE_MIN_PX,
  classifySwipe,
} from "./pager/gesture";
export type { SwipeResult } from "./pager/gesture";
export * from "./item-card";
export { StageTrack, StageWord, type StageTrackProps } from "./stage-track/StageTrack";
export * from "./activity-log";
export * from "./inline-diff";
export * from "./decision-card";
export * from "./approval-inbox";
export * from "./action-ledger";
export * from "./away-summary";
export * from "./citation";
export * from "./copy-button";
export * from "./file-reference";
export * from "./tool-call";
export * from "./command-block";
export * from "./connection-banner";
export * from "./code-block";
export * from "./prompt-suggestions";
export * from "./selection-bar";
export * from "./property-list";
export * from "./stat-tile";
export * from "./bar-list";
export * from "./json-tree";
export * from "./file-icon";
export * from "./image-preview";
export * from "./memory-chip";
export * from "./selection-bubble";
export * from "./agent-card";
export * from "./editable-text";
export * from "./accordion";
export * from "./timer";
export * from "./tree";
export * from "./outline";
export * from "./overflow-list";
export * from "./toggle";
export * from "./number-field";
export * from "./slider";
export * from "./display-options";
export * from "./usage-forecast";
export * from "./blockquote";
export * from "./async-state";
export * from "./command-palette";
export * from "./date-picker";
export * from "./scroll-area";
export * from "./listbox";
export * from "./empty-value";
export * from "./date-time-input";
export * from "./toolbar";
export * from "./nav-menu";
export * from "./questionnaire";
export * from "./data-table";



