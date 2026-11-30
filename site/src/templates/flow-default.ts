/** `flow` 布局没写的区用这个默认值：与布局插件的 `PRESETS.flow` 一致，`templates.test.mjs` 对账。 */
export const FLOW_DEFAULT = {
  left: ["stages", "artifacts"],
  right: ["threads", "activity", "turn-trace"],
} as const;
