// node --test 直接跑：templates/*.ts 是纯数据，经 Node 的类型擦除加载（Node ≥ 22.18）。
// 核模板自身：views 片段与数据字段一致、skip 指向的模板都存在、文件名等于 id、复制给 agent 的分块。
// 拆仓前这里还逐字对着 Band 仓的示例工坊、插件骨架 skill 与布局插件源码核；拆仓后这三项没有守卫，
// 记在 AGENTS.md「与 Band 对不上的风险」。
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parse } from "yaml";
import { agentMarkdown, fileBlock } from "./templates/agent-markdown.ts";
import { appWalk } from "./templates/app-walk.ts";
import { chat } from "./templates/chat.ts";
import { review } from "./templates/review.ts";
import { SKELETON } from "./templates/skeleton.ts";
import { staged } from "./templates/staged.ts";
import { storyboard } from "./templates/storyboard.ts";

const ALL = [review, chat, staged, storyboard, appWalk];

describe("工坊布局模板的 views 片段与数据字段一致", () => {
  for (const t of ALL) {
    it(`${t.zh}：片段的 layout、panels 与数据字段对得上`, () => {
      const snippet = parse(t.views).views;
      assert.equal(snippet.layout, t.layout, "片段的 layout 与数据字段一致");
      assert.deepEqual(snippet.panels ?? null, t.panels, "片段的 panels 与数据字段一致");
    });
  }
});

describe("相邻模板指向", () => {
  it("skip.to 都指向存在的模板，id 不重复", () => {
    const ids = ALL.map((t) => t.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const t of ALL)
      for (const s of t.skip) if (s.to) assert.ok(ids.includes(s.to), `${t.id} → ${s.to}`);
  });
});

describe("文件名等于模板 id（verify-dist 的契约按文件名取 id）", () => {
  const files = { review, chat, staged, storyboard, "app-walk": appWalk };
  for (const [name, t] of Object.entries(files)) it(name, () => assert.equal(t.id, name));
});

describe("复制给 agent：Markdown 分块", () => {
  const md = agentMarkdown(review, SKELETON, "band/views/example", true);
  it("每个文件一个 ### 标题加带语言标记的代码块，内容原样、无前缀", () => {
    assert.equal((md.match(/^### /gm) ?? []).length, 1 + SKELETON.length);
    for (const f of SKELETON) {
      const lang = { json: "json", yaml: "yaml", ts: "ts" }[f.file.split(".").pop()];
      assert.ok(
        md.includes(fileBlock(`band/views/example/${f.file}`, f.file.split(".").pop(), f.code)),
      );
      assert.ok(md.includes(`\`\`\`${lang}\n${f.code.replace(/\n$/, "")}\n\`\`\``), f.file);
    }
  });
  it("package.json 那块能被 JSON.parse 解析", () => {
    const m = /### band\/views\/example\/package\.json\n\n```json\n([\s\S]*?)\n```/.exec(md);
    assert.ok(m);
    assert.equal(JSON.parse(m[1]).type, "module");
  });
  it("不带骨架时只有 views 一块", () => {
    assert.equal((agentMarkdown(review, SKELETON, "x", false).match(/^### /gm) ?? []).length, 1);
  });
});
