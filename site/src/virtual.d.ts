// doc-plugin.ts 提供的虚拟模块：构建期从组件页 md、demos.tsx、tokens.css 生成。
declare module "virtual:component-docs" {
  const docs: import("../doc-plugin").ComponentDoc[];
  export default docs;
}
declare module "virtual:demo-sources" {
  const sources: Record<string, string>;
  export default sources;
}
declare module "virtual:stage-theme.css";
declare module "virtual:content-pages" {
  const pages: import("../doc-plugin").ContentPage[];
  export default pages;
}
declare module "virtual:token-values" {
  const tokens: { name: string; light: string; dark?: string }[];
  export default tokens;
}
declare module "virtual:token-names" {
  const names: string[];
  export default names;
}
