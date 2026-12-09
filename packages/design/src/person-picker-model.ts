/**
 * 人员选择器的部门勾选判定（纯函数，不碰 DOM）。
 *
 * 没展开的部门不去取全员：按「已选的人的部门链在这个部门链之下」数个数，再跟部门人数比，得出勾上 / 半选 / 空。
 * 组织层级选人集中处理以下四处边界：
 * 1. 链比较两边都补分隔符：`1/2` 不会误中 `1/23`。
 * 2. 部门里不能选的人（已经是管理员、本人这类）从分母里扣掉，否则永远到不了「勾上」。
 * 3. 勾整个部门：先按人数判剩余名额，超了整个不加并说原因，不加进去一半；取到全员后再按实数判一次。
 * 4. 一个人挂在几个部门下：按 ldap 去重。
 */

/** 部门链：从根到这个部门的部门 id，用 `/` 隔开（`1/5/9`，Band 服务端给的就是 id 链）。 */
export function normChain(chain: string): string {
  const parts = chain.split("/").filter(Boolean);
  return parts.length === 0 ? "/" : `/${parts.join("/")}/`;
}

/** `person` 的部门链是否在 `org` 这个部门（含下级）之下。 */
export function chainUnder(person: string, org: string): boolean {
  return normChain(person).startsWith(normChain(org));
}

export interface ChainedPerson {
  id: string;
  /** 这个人所在部门的链；挂在多个部门时任取其一，判定只看是否在某部门之下。 */
  chain?: string;
}

export interface Blocked extends ChainedPerson {
  reason: string;
}

export interface OrgCheck {
  state: "on" | "off" | "mixed";
  /** 部门里可选的人数（总人数减去不能选的）。 */
  selectable: number;
  /** 部门里已选、且不在不能选名单上的人数（按 ldap 去重）。 */
  selected: number;
}

/**
 * 部门的三态。`count` 是部门（含下级）总人数；没有 `count` 或 `chain` 时判不了，回 null（不画勾选框）。
 */
export function orgCheck(
  org: { chain?: string; count?: number },
  picked: readonly ChainedPerson[],
  blocked: readonly Blocked[],
): OrgCheck | null {
  if (org.chain === undefined || org.count === undefined) return null;
  const chain = org.chain;
  const blockedIds = new Set(
    blocked.filter((b) => b.chain !== undefined && chainUnder(b.chain, chain)).map((b) => b.id),
  );
  const selectedIds = new Set(
    picked
      .filter((p) => p.chain !== undefined && chainUnder(p.chain, chain) && !blockedIds.has(p.id))
      .map((p) => p.id),
  );
  const selectable = Math.max(0, org.count - blockedIds.size);
  const selected = selectedIds.size;
  const state = selected === 0 ? "off" : selectable > 0 && selected >= selectable ? "on" : "mixed";
  return { state, selectable, selected };
}

/**
 * 勾整个部门前、还没取全员时的名额判断：还差几个人才能勾上，超过剩余名额就不取了。
 * 回 null 表示可以去取；回一句话表示不加的原因。`room` 不给就不限。
 */
export function precheckOrgAdd(
  org: { name: string },
  check: OrgCheck,
  room: number | undefined,
): string | null {
  if (check.selectable === 0) return `${org.name}里的人都不能选`;
  const need = check.selectable - check.selected;
  if (room !== undefined && need > room)
    return `${org.name}还有 ${need} 人没选，名单最多还能加 ${room} 人，没有加`;
  return null;
}

/**
 * 取到部门全员后决定加谁：去掉已选、不能选的，按 ldap 去重；超过剩余名额就一个都不加（不加进去一半）。
 */
export function planOrgAdd<P extends ChainedPerson>(
  org: { name: string },
  members: readonly P[],
  picked: readonly ChainedPerson[],
  blocked: readonly Blocked[],
  room: number | undefined,
): { add: P[]; skipped: number } | { refuse: string } {
  const have = new Set(picked.map((p) => p.id));
  const no = new Set(blocked.map((b) => b.id));
  const seen = new Set<string>();
  const add: P[] = [];
  let skipped = 0;
  for (const m of members) {
    if (seen.has(m.id)) continue;
    seen.add(m.id);
    if (have.has(m.id) || no.has(m.id)) {
      skipped++;
      continue;
    }
    add.push(m);
  }
  if (room !== undefined && add.length > room)
    return { refuse: `${org.name}还有 ${add.length} 人没选，名单最多还能加 ${room} 人，没有加` };
  return { add, skipped };
}

/** 取消整个部门：已选里在这个部门之下的人。 */
export function idsUnder(org: { chain?: string }, picked: readonly ChainedPerson[]): string[] {
  const chain = org.chain;
  if (chain === undefined) return [];
  return picked.filter((p) => p.chain !== undefined && chainUnder(p.chain, chain)).map((p) => p.id);
}

/** 粘贴里的分隔：空白（`\s` 已含全角空格）、中英文逗号、顿号、分号。 */
const PASTE_SPLIT = /[\s,，、;；]+/;
/**
 * 「姓名 <邮箱>」：姓名从一个分隔处开始、最多三段、段里不含 @（所以不会吞掉前面独立的邮箱），尖括号里取邮箱。
 * 姓名里长得像 ldap 的段（小写字母数字）不当姓名，原样留给后面按 ldap 解析，免得吞掉紧挨着的独立 ldap。
 */
const NAMED_MAIL =
  /(?<![^\s,;，；、])((?:[^\s,;，；、<＜>＞@＠]+[ \t\u3000]*){0,3})[<＜]\s*([^<>＜＞\s]+)\s*[>＞]/g;
const LOOKS_LDAP = /^[a-z0-9][a-z0-9._-]*$/;

export interface PastedParts {
  /** 去重后的 ldap（或历史账号）：公司邮箱已取 @ 前面的部分转小写。 */
  ids: string[];
  /** 公司域名以外的邮箱，原样。 */
  external: string[];
  /** 粘贴里出现不止一次的项（只算一次）。 */
  repeated: string[];
  /** 「姓名 <邮箱>」里的姓名，键是小写 ldap；只用来在回执里显示，不当作身份。 */
  names: Map<string, string>;
}

/**
 * 拆一次粘贴：支持「姓名 <邮箱>」（剥掉尖括号取邮箱）、`a@x;b@x;` 这种群成员邮箱地址串、空白或逗号分隔的 ldap。
 * 公司域名（`domains`，小写比对，含全角 ＠）的邮箱取 @ 前面的部分转小写当 ldap，别的域名是外部邮箱；
 * `kind: "account"`（历史账号）里公司邮箱同样转成 ldap，其余带 @ 的原样当账号。没有 @ 的原样留给调用方判形状。
 */
export function parsePasted(
  text: string,
  domains: readonly string[],
  kind: "ldap" | "account" = "ldap",
): PastedParts {
  const names = new Map<string, string>();
  const plain = text.replace(NAMED_MAIL, (_all, name: string, mail: string) => {
    const parts = name.split(/[ \t\u3000]+/).filter(Boolean);
    const keep = parts.filter((w) => LOOKS_LDAP.test(w));
    const n = parts.filter((w) => !LOOKS_LDAP.test(w)).join(" ");
    const at = mail.search(/[@＠]/);
    const key = (at >= 0 ? mail.slice(0, at) : mail).toLowerCase();
    if (n) names.set(key, n);
    return ` ${keep.join(" ")} ${mail} `;
  });
  const ids: string[] = [];
  const external: string[] = [];
  const repeated: string[] = [];
  const seen = new Set<string>();
  for (const seg of plain.split(PASTE_SPLIT).filter(Boolean)) {
    const at = seg.search(/[@＠]/);
    let id = seg;
    if (at >= 0) {
      const domain = seg.slice(at + 1).toLowerCase();
      if (domains.some((d) => d.toLowerCase() === domain)) id = seg.slice(0, at).toLowerCase();
      else if (kind === "ldap") {
        if (!external.includes(seg)) external.push(seg);
        continue;
      }
    }
    if (seen.has(id)) {
      if (!repeated.includes(id)) repeated.push(id);
      continue;
    }
    seen.add(id);
    ids.push(id);
  }
  return { ids, external, repeated, names };
}
