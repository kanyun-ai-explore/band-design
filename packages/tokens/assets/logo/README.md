# Band 标志

Band Design 标志的内联 SVG 资产：形状与坐标与规范一致，使用内联属性，颜色取 Band Design token 的定值。规则见设计站「标志」一节。

| 文件 | 用途 |
|---|---|
| `band-mark-{light,dark}.svg` | 完整标志：五线谱上三个连杠音符，中间蓝色符头代表 Agent。24px 以上用 |
| `band-mark-compact-{light,dark}.svg` | 简版（去掉五线谱），24px 以下、favicon、头像 |
| `band-mark-compact-currentcolor.svg` | 简版，墨色跟随 `currentColor`，页面内联用 |
| `band-lockup-{light,dark}.svg` | 标志 + 字标「Band」 |
| `*-512.png`、`*-1110.png` | 上面 SVG 的透明底位图导出，给不吃 SVG 的地方（IM 头像、文档封面） |

颜色：浅色主题墨 `#1c1e23` / Agent 蓝 `#3462e6`；深色主题 `#e9ebef` / `#82a4ff`。

**字标还不是终稿**：设计稿里字标用 Fraunces 600，交付要转成轮廓。仓库按约定不放 Fraunces 字体文件，所以 `band-lockup-*` 现在是 `<text>`，没装 Fraunces 的机器会回落到 Georgia 等衬线体，PNG 也是用回落字体导出的。拿到转好轮廓的字标后替换这两组文件。
