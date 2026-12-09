/** 样式随入口 JS 注入的入口名：tsup.config.ts 的 injectCss 与 package.json 的 sideEffects（及其守卫测试）共用这一份。 */
export const CSS_ENTRIES = ["index", "components", "markdown"] as const;
