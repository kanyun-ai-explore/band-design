/**
 * 工坊布局模板的数据形状。纯数据，不引 React、不引别名，`node --test` 能直接加载（比对测试读它）。
 * 每份数据对应一份示例工坊 `workshop.yaml` 的 `views` 段；`views` 字段是手写的 yaml 片段，
 * `templates.test.mjs` 比对它与示例的 `layout`、`panels`、`artifactTypes`，示例改了而这里没跟就红。
 */

/** 面板引用：写 id，或 `{ threads: { filterBy: entity } }` 这种带配置的写法；画线框时只看 id。 */
export type PanelRef = string | Readonly<Record<string, unknown>>;

export interface LayoutTemplate {
  /** 路由：`/pages/<id>` */
  id: "review" | "chat" | "staged" | "storyboard" | "app-walk";
  zh: string;
  /** 总览卡片上的一句话 */
  blurb: string;
  /** `workshop.yaml` 的 `views.layout` */
  layout: "flow" | "chat";
  /** `views.panels` 里写明的区（没写的区照布局默认值）；`null` 表示整个 `panels` 都没写 */
  panels: { left?: readonly PanelRef[]; right?: readonly PanelRef[] } | null;
  /** 复制给 agent 的 `views` 片段（含骨架插件的 `plugins` 引用） */
  views: string;
  /** 整页摆法的几句话，写在线框旁边 */
  notes: readonly string[];
  /** 何时选它 */
  pick: readonly string[];
  /** 何时不选它，`to` 指向相邻模板 */
  skip: readonly { text: string; to?: LayoutTemplate["id"] }[];
}
