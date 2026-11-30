/**
 * 插件骨架：插件 skill 模板 panel 的三个文件原样放在这里（设计站构建不读别处的 skill 目录）。
 * `templates.test.mjs` 逐字比对，模板改了而这里没跟就红。放进工坊仓库的 `band/views/example/` 即可被 `views.plugins` 引用。
 */
export const SKELETON_DIR = "band/views/example";

export const SKELETON: readonly { file: string; code: string }[] = [
  {
    file: "package.json",
    code: '{\n  "name": "@my-workshop/example",\n  "version": "0.1.0",\n  "private": true,\n  "description": "一句话说明插件做什么（显示在插件目录里）",\n  "keywords": ["示例"],\n  "type": "module",\n  "peerDependencies": {\n    "@kanyun-ai-infra/band-plugin-sdk": "^2.0.0",\n    "@kanyun-ai-infra/band-project": "*"\n  }\n}\n',
  },
  {
    file: "plugin.yaml",
    code: 'entry: ./index.ts\ncontributes:\n  - slot: "@kanyun-ai-infra/band-project/panels"\n    id: main\n    title: 示例面板\n',
  },
  {
    file: "index.ts",
    code: 'import { type ProjectCtx, definePlugin } from "@kanyun-ai-infra/band-plugin-sdk";\n\n// 面板：显示当前版本与共享选中。plugin.yaml 里的贡献 id（main）就是 surfaces 的键。\nexport default definePlugin({\n  surfaces: {\n    main(ctx: ProjectCtx, mount: unknown) {\n      const root = mount as HTMLElement;\n      const text = root.ownerDocument.createElement("p");\n      root.append(text);\n      const draw = () => {\n        const v = ctx.version.current();\n        const sel = ctx.selection.get();\n        text.textContent = `版本 ${v?.id ?? "（无）"}；选中 ${sel ? JSON.stringify(sel) : "（无）"}`;\n      };\n      const offVersion = ctx.version.subscribe(draw);\n      const offSelection = ctx.selection.subscribe(draw);\n      draw();\n      return () => {\n        offVersion();\n        offSelection();\n      };\n    },\n  },\n});\n',
  },
];
