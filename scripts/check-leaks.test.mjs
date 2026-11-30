import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { MIN_FILES, RULES, isBinary, run, scanText, selfTest } from "./check-leaks.mjs";

// 夹具里的内部词同样按片段写、运行时拼：本文件也在门禁的扫描范围里
const j = (...parts) => parts.join("");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const rulesOf = (text) => scanText("f.md", text).map((h) => h.rule);

/** 跑一遍门禁，收集输出与退出码；文件表是内存里的 `{ 路径: 文本 }`，另补无害文件凑够下界。 */
function gate(files, { pad = MIN_FILES, ...opts } = {}) {
  const all = { ...files };
  for (let i = 0; i < pad; i++) all[`pad/${i}.md`] = "公开的正文";
  const lines = [];
  const code = run({
    listFiles: () => Object.keys(all),
    readFile: (p) => (Buffer.isBuffer(all[p]) ? all[p] : Buffer.from(all[p] ?? "")),
    out: (s) => lines.push(s),
    err: (s) => lines.push(s),
    ...opts,
  });
  return { code, text: lines.join("\n") };
}

describe("每条规则命中", () => {
  const cases = {
    "internal-domain": [
      j("https://band.", "zhen", "guanyu", ".com/design/"),
      j("registry.", "yuan", "fudao", ".com"),
    ],
    "company-email": [j("a.b@", "kan", "yun", ".com"), j("x@mail.", "fe", "nbi", ".com")],
    "internal-gitlab-group": [j("yuan", "li", "/band-design"), j("band-", "workshops", "/foo")],
    "process-ref": [
      j("见 ", "card", "-4482"),
      j("ba", "nd", "#2032"),
      j("pi", "lot", "#7"),
      j("问 ", "band", "/lead"),
      j("kt `", "01M7KR3CW4AA29ZDDVWRG5K0KB", "`"),
    ],
    "owner-quote": [
      j("owner ", "2026-11-17", "：免得"),
      j("owner ", "11-23 认可"),
      j("owner", "原", "话"),
      j("经 ", "band", "/lead 转"),
      j("owner: ", "2026-11-17"),
      j("owner：", "原", "话"),
      j("（owner ", "要「一眼能比」）"),
      j("owner", "定的骨架"),
    ],
    "internal-doc-ref": [
      j(".agents", "/notes/proposed/a.md"),
      j("docs", "/design/band.md"),
      j("docs", "/plans/x.md"),
      j("specs/agent-io.", "spec", ".md"),
      j("band-", "v8"),
      j("v8 ", "§9"),
      j("页面模式在 Band 仓 DES", "IGN.md"),
      j("取自 exam", "ples/web-page"),
      j("见 ap", "ps/design/x.md"),
      j("见 plu", "gins/layouts/src/index.tsx"),
      j("见 ski", "lls/band-plugin/templates"),
      j("examp", "les/<dir>/band/workshop.yaml"),
      j("组件覆盖规划 ", "note"),
      j("n", "ote §1"),
    ],
  };
  it("用例覆盖了全部规则", () => {
    assert.deepEqual(Object.keys(cases).sort(), RULES.map((r) => r.id).sort());
  });
  for (const [id, texts] of Object.entries(cases))
    texts.forEach((text, i) =>
      it(`${id} #${i}`, () => assert.ok(rulesOf(text).includes(id), `${id} #${i} 没命中`)),
    );
});

describe("不误报", () => {
  for (const text of [
    'import { Button } from "@kanyun-ai-infra/band-tokens"',
    "https://github.com/kanyun-ai-explore/band-design/pull/12",
    "https://github.com/kanyun-ai-explore/band-official-plugins",
    "见 band-design#12 的做法",
    "band-plugins#3",
    "> owner: Band 团队",
    "docs 站在 /docs",
    "见 scripts/serve.mjs",
    "design/plans 不是路径",
    "card-like 的样式",
    "someone@example.com",
    "@kanyun-ai-infra/band-plugin-sdk",
  ])
    it(JSON.stringify(text), () => assert.deepEqual(rulesOf(text), []));
});

describe("输出", () => {
  const secret = j("someone@", "kan", "yun", ".com");
  it("命中只打 文件:行 规则，不打命中的值", () => {
    const { code, text } = gate({ "a.md": `第一行\n联系 ${secret}\n` });
    assert.equal(code, 1);
    assert.match(text, /^a\.md:2 company-email$/m);
    assert.ok(!text.includes(secret));
    assert.ok(!text.includes(j("kan", "yun", ".com")));
  });
  it("同一行同一规则只记一次", () => {
    assert.equal(scanText("a", `${secret} ${secret}`).length, 1);
  });
  it("干净时退出 0", () => {
    const { code, text } = gate({});
    assert.equal(code, 0);
    assert.match(text, /干净/);
  });
});

describe("二进制跳过", () => {
  it("带 NUL 的文件不扫、不计数", () => {
    const bin = Buffer.concat([Buffer.from([0x89, 0x00]), Buffer.from(j("x@", "kan", "yun", ".com"))]);
    assert.ok(isBinary(bin));
    assert.equal(gate({ "a.png": bin }).code, 0);
    // 只有二进制和不到下界的文本：计数不含二进制
    const { code, text } = gate({ "a.png": bin }, { pad: MIN_FILES - 1 });
    assert.equal(code, 1);
    assert.match(text, new RegExp(`只扫到 ${MIN_FILES - 1} 个`));
  });
});

describe("分母下界", () => {
  it("扫到的文本文件少于下界判红，即使没有命中", () => {
    const { code, text } = gate({}, { pad: MIN_FILES - 1 });
    assert.equal(code, 1);
    assert.match(text, /下界/);
  });
  it("正好等于下界通过", () => {
    assert.equal(gate({}, { pad: MIN_FILES }).code, 0);
  });
  it("文件列表读不出来退出 2", () => {
    const { code } = gate(
      {},
      {
        listFiles: () => {
          throw new Error("not a git repository");
        },
      },
    );
    assert.equal(code, 2);
  });
});

describe("阳性对照", () => {
  it("全部规则对自己的样例都命中", () => assert.deepEqual(selfTest(), []));
  it("门禁自己与本测试的源码不命中门禁（内部词都是运行时拼的）", () => {
    for (const f of ["scripts/check-leaks.mjs", "scripts/check-leaks.test.mjs"])
      assert.deepEqual(scanText(f, readFileSync(resolve(root, f), "utf8")), [], f);
  });
  it("一条规则失效（永不匹配）时启动自测退出 2，且不再扫文件", () => {
    let listed = false;
    const broken = RULES.map((r) => (r.id === "owner-quote" ? { ...r, pattern: /(?!)/g } : r));
    const { code, text } = gate(
      {},
      {
        rules: broken,
        listFiles: () => {
          listed = true;
          return [];
        },
      },
    );
    assert.equal(code, 2);
    assert.match(text, /owner-quote/);
    assert.equal(listed, false);
  });
});

describe("本仓", () => {
  it("git 跟踪的文件数够下界（下界不是摆设）", () => {
    const n = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
      .split("\0")
      .filter(Boolean).length;
    assert.ok(n >= MIN_FILES, `只有 ${n} 个跟踪文件`);
  });
});
