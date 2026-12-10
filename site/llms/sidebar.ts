// Band Design 站的页面分组：侧栏与 llms.txt 都从这里取，加页面只改这一处。
import type { Audience, DocGroup } from "./doc-types.ts";

const foundationsGroups: DocGroup[] = [
  {
    text: "基础",
    items: [
      { text: "总览", link: "/foundations/" },
      { text: "颜色", link: "/foundations/color" },
      { text: "字", link: "/foundations/type" },
      { text: "间距", link: "/foundations/spacing" },
      { text: "边界与圆角", link: "/foundations/shape" },
      { text: "动效", link: "/foundations/motion" },
    ],
  },
  {
    text: "约定",
    items: [
      { text: "状态符号", link: "/foundations/glyphs" },
      { text: "文案", link: "/foundations/copy" },
      { text: "主题", link: "/foundations/theme" },
    ],
  },
  {
    text: "身份",
    items: [
      { text: "标志", link: "/foundations/logo" },
      { text: "工坊 icon", link: "/foundations/genres" },
      { text: "头像", link: "/foundations/avatars" },
      { text: "叙事", link: "/foundations/narrative" },
    ],
  },
];

const componentsGroups: DocGroup[] = [
  {
    text: "组件",
    items: [
      { text: "总览", link: "/components/" },
      { text: "按钮", link: "/components/button" },
      { text: "输入框", link: "/components/field" },
      { text: "搜索框", link: "/components/search-field" },
      { text: "工具栏下拉", link: "/components/select" },
      { text: "分段", link: "/components/seg" },
      { text: "标签页", link: "/components/tabs" },
      { text: "版本翻页", link: "/components/version-pager" },
      { text: "复选框", link: "/components/checkbox" },
      { text: "单选", link: "/components/radio" },
      { text: "开关", link: "/components/switch" },
      { text: "状态标签与标签", link: "/components/chip" },
      { text: "头像", link: "/components/avatar" },
      { text: "弹层", link: "/components/popover" },
      { text: "悬停卡片", link: "/components/hover-card" },
      { text: "底部抽屉", link: "/components/sheet" },
      { text: "意见卡与回执", link: "/components/thread" },
      { text: "意见编号", link: "/components/pin" },
      { text: "事项卡", link: "/components/item-card" },
      { text: "阶段进度条", link: "/components/stage-track" },
      { text: "纸卡与项目卡", link: "/components/file-card" },
      { text: "外部文档流", link: "/components/external-document" },
      { text: "发送框", link: "/components/composer" },
      { text: "回合条与计划清单", link: "/components/turn-strip" },
      { text: "模型配置", link: "/components/model-config" },
      { text: "列表行", link: "/components/rows" },
      { text: "队列", link: "/components/queue" },
      { text: "通知条", link: "/components/notice-stack" },
      { text: "空状态与加载", link: "/components/empty" },
      { text: "骨架屏", link: "/components/skeleton" },
      { text: "等待小游戏", link: "/components/wait-game" },
      { text: "页头", link: "/components/app-header" },
      { text: "集合页", link: "/components/collection-page" },
      { text: "展开过渡容器", link: "/components/reveal" },
      { text: "表单", link: "/components/form" },
      { text: "可搜索选择", link: "/components/combobox" },
      { text: "标签输入", link: "/components/tag-input" },
      { text: "人员选择器", link: "/components/person-picker" },
      { text: "分组筛选", link: "/components/filter-menu" },
      { text: "活动流", link: "/components/activity-log" },
      { text: "行内对比与变更摘要", link: "/components/inline-diff" },
      { text: "决策卡", link: "/components/decision-card" },
      { text: "审批与任务收件箱", link: "/components/approval-inbox" },
      { text: "变更账本", link: "/components/action-ledger" },
      { text: "离席汇总", link: "/components/away-summary" },
      { text: "溯源引用与来源列表", link: "/components/citation" },
      { text: "复制按钮", link: "/components/copy-button" },
      { text: "文件引用", link: "/components/file-reference" },
      { text: "工具调用", link: "/components/tool-call" },
      { text: "命令块", link: "/components/command-block" },
      { text: "连接状态条", link: "/components/connection-banner" },
      { text: "代码块", link: "/components/code-block" },
      { text: "推荐指令", link: "/components/prompt-suggestions" },
      { text: "批量选择条", link: "/components/selection-bar" },
      { text: "属性表", link: "/components/property-list" },
      { text: "指标块", link: "/components/stat-tile" },
      { text: "对比条图", link: "/components/bar-list" },
      { text: "数据树", link: "/components/json-tree" },
      { text: "文件图标", link: "/components/file-icon" },
      { text: "图片预览", link: "/components/image-preview" },
      { text: "记忆引用", link: "/components/memory-chip" },
      { text: "划词浮泡", link: "/components/selection-bubble" },
      { text: "Agent 卡片", link: "/components/agent-card" },
      { text: "行内编辑文本", link: "/components/editable-text" },
      { text: "手风琴", link: "/components/accordion" },
      { text: "计时器", link: "/components/timer" },
      { text: "结构树", link: "/components/tree" },
      { text: "目录大纲", link: "/components/outline" },
      { text: "溢出折叠列表", link: "/components/overflow-list" },
      { text: "按压开关按钮", link: "/components/toggle" },
      { text: "数值步进框", link: "/components/number-field" },
      { text: "滑块", link: "/components/slider" },
      { text: "显示选项", link: "/components/display-options" },
      { text: "用量预估条", link: "/components/usage-forecast" },
      { text: "引用块", link: "/components/blockquote" },
      { text: "异步状态容器", link: "/components/async-state" },
      { text: "命令面板", link: "/components/command-palette" },
      { text: "日历与日期选择器", link: "/components/date-picker" },
      { text: "滚动区", link: "/components/scroll-area" },
      { text: "选项列表", link: "/components/listbox" },
      { text: "空值占位", link: "/components/empty-value" },
      { text: "日期与时间分段输入框", link: "/components/date-time-input" },
      { text: "工具栏", link: "/components/toolbar" },
      { text: "分级导航菜单", link: "/components/nav-menu" },
      { text: "澄清问卷卡", link: "/components/questionnaire" },
      { text: "Toast", link: "/components/toast" },
      { text: "React 组件", link: "/components/react" },
    ],
  },
];

const viewsGroups: DocGroup[] = [
  {
    text: "项目页",
    items: [
      { text: "项目页的构成", link: "/views/" },
      { text: "四种布局", link: "/views/layouts" },
      { text: "屏幕适配", link: "/views/responsive" },
      { text: "栏缝", link: "/views/gutter" },
    ],
  },
  {
    text: "常用页面",
    items: [{ text: "设置页", link: "/views/settings" }],
  },
  {
    text: "写插件",
    items: [
      { text: "面板", link: "/views/panels" },
      { text: "查看器", link: "/views/viewers" },
      { text: "浮层与层级", link: "/views/layers" },
      { text: "选中与焦点", link: "/views/selection" },
      { text: "一条意见的来回", link: "/views/annotation" },
      { text: "插件设计清单", link: "/views/checklist" },
    ],
  },
];

export const sidebar = {
  "/foundations/": foundationsGroups,
  "/components/": componentsGroups,
  "/views/": viewsGroups,
};

/** llms.txt 的分节：基础（含身份）、组件、页面（规则页的 md 仍在 `views/` 下）。 */
export const foundations: Audience = {
  title: "基础：颜色、字、间距、动效、约定与身份",
  groups: foundationsGroups,
};
export const components: Audience = {
  title: "组件：每个组件的用法、状态与行为",
  groups: componentsGroups,
};
export const views: Audience = {
  title: "页面：项目页的构成、设置页与写插件的规范",
  groups: viewsGroups,
};
