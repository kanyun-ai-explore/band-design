import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hits } from "./check-imports.mjs";

describe("判红：子路径与旧包的 import 写法", () => {
  for (const [text, spec] of [
    ['import { Menu } from "band-design/components";', "band-design/components"],
    ["import { Markdown } from 'band-design/markdown'", "band-design/markdown"],
    ['import { Message } from "@kanyun-ai-infra/band-plugin-react";', "@kanyun-ai-infra/band-plugin-react"],
    ['import { Avatar } from "@kanyun-ai-infra/band-plugin-react/components"', "@kanyun-ai-infra/band-plugin-react/components"],
    ['const m = await import("band-design/display")', "band-design/display"],
    ['import "@kanyun-ai-infra/band-plugin-react/style.css";', "@kanyun-ai-infra/band-plugin-react/style.css"],
    // 产物 .js 里 md 原文是转义过的字符串
    ['"```tsx\\nimport { Icon } from \\"band-design/components\\";\\n```"', "band-design/components"],
    // 代码高亮把 from 和模块名拆进两个 span，引号是实体
    [
      '<span style="color:#D73A49">from</span><span style="color:#032F62"> &quot;band-design/components&quot;</span>',
      "band-design/components",
    ],
  ])
    it(JSON.stringify(text), () => assert.deepEqual(hits(text), [spec]));
});

describe("不误报", () => {
  for (const text of [
    'import { Menu, Message } from "band-design";',
    '<span>from</span><span> &quot;band-design&quot;</span>',
    // band-design 运行时把子路径当样式标签的键，不是 import
    'e.setAttribute("data-band-style","band-design/components")',
    'document.head.querySelector(\'style[data-band-style="band-design/markdown"]\')',
    // 类名与正文里提到旧包名
    'className="band-plugin-react-dialog-title"',
    "旧包 `@kanyun-ai-infra/band-plugin-react` 的同名导出只是转导出",
    '"band-design": "^0.0.2"',
  ])
    it(JSON.stringify(text), () => assert.deepEqual(hits(text), []));
});
