#!/usr/bin/env node
// check:leaks：仓内泄露门禁。本仓会公开，git 跟踪的每个文本文件里都不许有内部信息。
// 用法：node scripts/check-leaks.mjs（在仓里任意目录跑都行，扫的是本仓 `git ls-files`）。
//
// 输出与退出码：
// - 命中只打 `文件:行 规则`，不打命中的值：门禁的输出进 CI 日志，日志随仓公开，打出来就是又泄露一次。
// - 0 = 干净；1 = 有命中，或扫到的文本文件少于 MIN_FILES（防空跑：文件列表读错时不能静默通过）；
//   2 = 门禁自己跑不了（git 读不了、某条规则对自己的阳性对照没命中）。
//
// 规则里的内部词全部按片段写、运行时拼出：本文件也在扫描范围里，仓里不能出现完整字面量。
// 带 NUL 字节的文件当二进制跳过（图片、字体）。
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const j = (...parts) => parts.join("");

/** 扫描文件数下界：本仓有两百多个跟踪文件，读出来少于这个数说明文件列表出了问题。 */
export const MIN_FILES = 50;

const DOMAINS = [j("zhen", "guanyu"), j("yuan", "fudao")];
const MAIL_DOMAINS = [j("kan", "yun"), ...DOMAINS, j("fe", "nbi")];
const GROUPS = [j("yuan", "li"), j("band-", "workshops")];
const LEADS = [j("ba", "nd"), j("pi", "lot")];

/**
 * 每条规则：`id` 是输出里的规则名；`pattern` 带 g；`control` 是运行时拼出的阳性对照，启动自测要求它必中。
 * 不收内部系统名、人名这类私有词表：那份词表不该随仓公开，由导出侧的扫描器另管。
 */
export const RULES = [
  {
    id: "internal-domain",
    label: "内网域名",
    pattern: new RegExp(`\\b(?:${DOMAINS.join("|")})\\b`, "gi"),
    control: () => j("https://band.", DOMAINS[0], ".com/design/"),
  },
  {
    id: "company-email",
    label: "公司邮箱域名",
    // 只认 `名字@域名.`：公开的 npm scope（`@` 前没有名字、域名段后是连字符）不算
    pattern: new RegExp(`[\\w.+-]+@(?:[\\w-]+\\.)*(?:${MAIL_DOMAINS.join("|")})\\.[\\w.-]+`, "gi"),
    control: () => j("someone@", MAIL_DOMAINS[0], ".com"),
  },
  {
    id: "internal-gitlab-group",
    label: "内部 GitLab 组路径",
    pattern: new RegExp(`\\b(?:${GROUPS.join("|")})\\/[\\w.-]+`, "g"),
    control: () => j(GROUPS[0], "/band-design"),
  },
  {
    id: "process-ref",
    label: "卡号、主仓 PR / issue 号、lead 地址、kt id",
    // `band-design#12` 这类本仓自己的编号不算：`#` 前必须正好是主仓名
    pattern: new RegExp(
      j(
        "\\b(?:card-\\d+",
        `|(?:${LEADS.join("|")})#\\d+`,
        `|(?:${LEADS.join("|")})\\/(?:lead|card-\\d+)`,
        "|kt[ \\t:`]+[0-9A-Z]{26})\\b",
      ),
      "gi",
    ),
    control: () => j("见 ", LEADS[0], "#123"),
  },
  {
    id: "owner-quote",
    label: "owner 的原话与经 lead 的转述",
    pattern: new RegExp(
      j(
        "owner[ \\t:：]*(?:\\d{4}-\\d{2}-\\d{2}|\\d{2}-\\d{2}|",
        "原",
        "话|要|说|定|认可|要求|拍板|同意|批准)",
        `|经[ \\t]*(?:${LEADS.join("|")})\\/lead`,
      ),
      "gi",
    ),
    control: () => j("owner ", "2026-11-24 ", "原", "话"),
  },
  {
    id: "internal-doc-ref",
    label: "指向 Band 主仓内部文档的出处",
    pattern: new RegExp(
      j(
        "\\.agents\\/",
        "notes",
        "|docs\\/(?:",
        "design|plans)\\/",
        "|\\bspecs\\/[\\w-]+\\.",
        "spec",
        "|band-",
        "v8",
        "|\\bv8[ \\t]*§",
        "|Band[ \\t]*仓[的 \\t]*DESIGN\\.md",
        "|\\b(?:apps|examples|plugins|skills)\\/[a-z<]",
        "|规划[ \\t]*note|\\bnote[ \\t]*§",
      ),
      "g",
    ),
    control: () => j("见 .agents", "/notes/x.md"),
  },
];

/** 一个文件的命中：`[{ path, line, rule }]`，同一行同一规则只记一次；不带命中的值。 */
export function scanText(path, text, rules = RULES) {
  const out = [];
  text.split("\n").forEach((line, i) => {
    for (const r of rules) {
      r.pattern.lastIndex = 0;
      if (r.pattern.test(line)) out.push({ path, line: i + 1, rule: r.id });
    }
  });
  return out;
}

/** 阳性对照：返回对自己的样例没命中的规则 id。 */
export function selfTest(rules = RULES) {
  return rules.filter((r) => scanText("control", r.control(), [r]).length === 0).map((r) => r.id);
}

export function isBinary(buf) {
  return buf.includes(0);
}

function gitFiles(cwd) {
  return execFileSync("git", ["ls-files", "-z"], { cwd, encoding: "utf8", maxBuffer: 64 << 20 })
    .split("\0")
    .filter(Boolean);
}

/**
 * 整个门禁，返回退出码。依赖都可注入，测试不用真仓库。
 * @param {{ rules?: typeof RULES, minFiles?: number, listFiles?: () => string[], readFile?: (p: string) => Buffer, out?: (s: string) => void, err?: (s: string) => void }} [o]
 */
export function run({
  rules = RULES,
  minFiles = MIN_FILES,
  listFiles = () => gitFiles(root),
  readFile = (p) => readFileSync(join(root, p)),
  out = (s) => console.log(s),
  err = (s) => console.error(s),
} = {}) {
  const broken = selfTest(rules);
  if (broken.length > 0) {
    err(`check:leaks：规则对自己的阳性对照没命中，门禁失效：${broken.join("、")}`);
    return 2;
  }
  let paths;
  try {
    paths = listFiles();
  } catch (e) {
    err(`check:leaks：读不到 git 跟踪的文件列表（${e instanceof Error ? e.message.split("\n")[0] : e}）`);
    return 2;
  }
  let scanned = 0;
  const hits = [];
  for (const p of paths) {
    let buf;
    try {
      buf = readFile(p);
    } catch {
      // 跟踪了但工作区里删掉的文件：没有内容可扫
      continue;
    }
    if (isBinary(buf)) continue;
    scanned++;
    hits.push(...scanText(p, buf.toString("utf8"), rules));
  }
  for (const h of hits) err(`${h.path}:${h.line} ${h.rule}`);
  if (scanned < minFiles) {
    err(`check:leaks：只扫到 ${scanned} 个文本文件（下界 ${minFiles}），文件列表可能读错了`);
    return 1;
  }
  if (hits.length > 0) {
    err(`check:leaks：${hits.length} 处内部信息（见上，只列位置与规则）`);
    return 1;
  }
  out(`check:leaks：扫了 ${scanned} 个文本文件、${rules.length} 条规则，干净`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(run());
}
