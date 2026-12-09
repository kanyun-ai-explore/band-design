/** 附件卡片上的两个小写法（展示件用，不依赖输入框的草稿模块）。 */

/** 扩展名大写；没有扩展名写「文件」。 */
export function fileExt(name: string): string {
  const m = /\.([a-z0-9]{1,5})$/i.exec(name);
  return m?.[1]?.toUpperCase() ?? "文件";
}

/** 字节数写成人话：`512 B`、`1.2 MB`。与契约包的 `formatByteSize` 同口径（`reactions.test.ts` 对着判）。 */
export function formatBytes(n: number): string {
  const tiers: [number, string][] = [
    [1e9, "GB"],
    [1e6, "MB"],
    [1e3, "KB"],
  ];
  for (const [unit, label] of tiers)
    if (n >= unit) return `${Number((n / unit).toFixed(2))} ${label}`;
  return `${n} B`;
}
