/** 构建时内联成 data URL（tsup 的 dataurl loader）；测试里由 Vite 给出地址。 */
declare module "*.svg" {
  const src: string;
  export default src;
}
