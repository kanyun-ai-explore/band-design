import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { REPO_DIRS, problems } from "./check-design-dist.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const j = (...parts) => parts.join("");
const hits = (text) => problems([{ path: "page.html", text }]).map((p) => p.term);

describe("REPO_DIRS 与本仓一级目录不撞名", () => {
  it("git ls-tree 列出的本仓一级目录，一个都不在 REPO_DIRS 里（撞名会让本仓自己的路径字样误报）", () => {
    const own = execFileSync("git", ["ls-tree", "-d", "--name-only", "HEAD"], {
      cwd: root,
      encoding: "utf8",
    })
      .trim()
      .split("\n")
      .filter(Boolean);
    // 分母下界：读不到目录时别让下面的断言空真
    assert.ok(own.length >= 5, `git ls-tree 只读到 ${own.length} 个目录`);
    assert.deepEqual(
      own.filter((d) => REPO_DIRS.includes(d)),
      [],
    );
  });
});

describe("主仓路径判红", () => {
  for (const [text, term] of [
    ["见 packages/plugin-react/src/menu.tsx", "packages/"],
    ["../../packages/tokens/src/tokens.css", "packages/"],
    ["/packages/x", "packages/"],
    ['"examples/",d', "examples/"],
    [j(".agents", "/notes/proposed"), ".agents/"],
    ["测试在 tests/e2e 里", "tests/"],
    // 公开包名放行，但子路径是主仓目录名时不吞（取自 80bb3be 的用例）
    ["@kanyun-ai-infra/band-x/packages/y", "packages/"],
  ])
    it(JSON.stringify(text), () => assert.deepEqual(hits(text), [term]));
});

// 内部词在夹具里也按片段写、运行时拼：本文件随仓公开
describe("流程字样、内部域名、人名、gitlab 判红", () => {
  for (const [i, [text, term]] of [
    [j("见 card", "-12"), "card-<数字>"],
    [j("问 band", "/lead"), j("band", "/lead")],
    [j("见 docs", "/design/a.md"), j("docs", "/design/")],
    [j("见 docs", "/plans"), j("docs", "/plans")],
    [j("https://band.", "zhen", "guanyu", ".com/design/"), "内部域名/人名"],
    [j("by ", "kris", "lavten"), "内部域名/人名"],
    [j("x@", "kan", "yun", ".com"), "内部域名/人名"],
    ["mirror to GitLab", "gitlab"],
    ["@kanyun-ai-infra/agent-sdk", "@kanyun-ai-infra/"],
    ["https://github.com/kanyun-ai-explore/band-design-internal", "内部域名/人名"],
    ["https://github.com/kanyun-ai-explore/band-design_internal", "内部域名/人名"],
    ["https://github.com/kanyun-ai-explore/band-design.internal", "内部域名/人名"],
  ].entries())
    // 用例名不带夹具原文，免得测试输出里出现拼好的内部词
    it(`#${i} → ${term}`, () => assert.deepEqual(hits(text), [term]));
});

describe("不误报", () => {
  for (const text of [
    "/design/components/button",
    "https://example.com/design/tests/a",
    "https://kanyun-ai-explore.github.io/band/",
    "<a href=\"https://github.com/kanyun-ai-explore/band-design\">",
    "[看测试](./tests/a.md)",
    "见 scripts/serve.mjs",
    "./vendor/README.md",
    "在 .github/workflows 里",
    "latests/x",
    "\"@kanyun-ai-infra/band-plugin-react/components\"",
    "import { Icon } from \"band-design\"",
    'import("./credit-card-2BsOyeD6.js")',
  ])
    it(JSON.stringify(text), () => assert.deepEqual(hits(text), []));
});
