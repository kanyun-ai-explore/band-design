/**
 * 「谁能看」这类读回名单的部门链状态：
 * 2b 从工坊「谁能看」抽出来给项目「谁能看」共用）。
 *
 * 服务端读回的名单只有 id 与显示名、没有部门链；`PersonPicker` 的部门勾选态（半选、整部门取消）要按链算。
 * 这里维护一份**本页会话**的部门链缓存，是链的唯一真源：
 * - 名单只经 `load` / `onChange` / `onLearn` 写，写入前一律从缓存填链（直接整体替换会把补上的链覆盖掉，再点部门就删错人）。
 * - 缓存里没有的 id 才向 `directory.resolve` 查一次；查到的、没查到的（记 `MISSING`）都写回缓存，本会话不再查，
 *   保存几次都不会重复花组织架构的预算。请求失败或限流不写缓存，下次再试。
 * - 整部门取回的全员（`onLearn`）带链：记进缓存，名单里已有、还没链的人借此补上。
 * - `noChain` 是名单里还没链的人数，从名单本身算；只有目录真有部门树（能浏览、能取部门全员）、组织架构接上了、
 *   补过一次之后才算，否则那句「部门没查到」说的控件根本不存在。
 */
import { useRef, useState } from "react";
import type { PersonDirectory } from "./person-picker";

/** 部门链缓存里「查过、没查到」的记号。 */
const MISSING = "missing";

/** 名单里的一个人：至少有 id，链可选（其余字段原样保留）。 */
export interface ChainedEntry {
  id: string;
  chain?: string | undefined;
}

export interface PersonList<T extends ChainedEntry> {
  /** 名单（链都已从缓存填好）。 */
  list: T[];
  /** 读回或保存回包：写进名单，并给缓存里没有的人补一次链。 */
  load(people: readonly T[]): void;
  /** 选人框改了名单（加人、移出、整部门）。 */
  onChange(next: readonly T[]): void;
  /** 整部门取回的全员（`PersonPicker` 的 `onLearn`）。 */
  onLearn(people: readonly ChainedEntry[]): void;
  /** 名单里还没链的人数；没有部门树、组织架构没接上或还没补过时是 0。 */
  noChain: number;
}

export function usePersonList<T extends ChainedEntry>(directory: PersonDirectory): PersonList<T> {
  const cache = useRef(new Map<string, string>());
  const noOrg = useRef(false);
  const [filled, setFilled] = useState(false);
  const filling = useRef(0);
  const [list, setRaw] = useState<T[]>([]);

  const fromCache = (people: readonly T[]): T[] =>
    people.map((p) => {
      const cached = cache.current.get(p.id);
      const chain = p.chain ?? (cached && cached !== MISSING ? cached : undefined);
      return chain ? { ...p, chain } : { ...p };
    });
  /** 写名单的唯一入口：先按 id 从缓存填链。 */
  const put = (next: readonly T[] | ((cur: T[]) => readonly T[])) =>
    setRaw((cur) => fromCache(typeof next === "function" ? next(cur) : next));
  const remember = (people: readonly ChainedEntry[]) => {
    for (const p of people) if (p.chain) cache.current.set(p.id, p.chain);
  };

  /** 查缓存 → 只查缺的 → 结果（含没查到的）写回缓存 → 名单从缓存填链。 */
  async function fill(people: readonly T[]) {
    const seq = ++filling.current;
    remember(people);
    const need = people.filter((p) => !cache.current.has(p.id)).map((p) => p.id);
    if (need.length > 0 && directory.resolve) {
      try {
        const r = await directory.resolve(need, { signal: new AbortController().signal });
        // 组织架构根本没接或读不到：本来就没有部门行可勾，弹层顶上已写原因，这里不再提示
        if (r.fallback !== undefined) noOrg.current = true;
        remember(r.people);
        // 问过的都记下：没带链的、missing 里的，本会话都不再查。MISSING 不区分「组织架构里真没有」和
        // 「服务端补链额度用完没轮到」：后者可以勾一次整部门，取回的全员会补上链
        for (const id of need) if (!cache.current.has(id)) cache.current.set(id, MISSING);
      } catch {
        // 请求失败或限流：不写缓存，下次（比如保存后）还会再试；这次按没查到算
      }
    }
    if (seq !== filling.current) return;
    put((cur) => cur);
    setFilled(true);
  }

  // 有部门树才谈得上「部门没查到」：能浏览、能取部门全员、能解析
  const hasTree =
    directory.browse !== undefined &&
    directory.members !== undefined &&
    directory.resolve !== undefined;
  return {
    list,
    load(people) {
      put(people);
      void fill(people);
    },
    onChange(next) {
      remember(next);
      put(next);
    },
    onLearn(people) {
      remember(people);
      put((cur) => cur);
    },
    noChain: filled && hasTree && !noOrg.current ? list.filter((p) => !p.chain).length : 0,
  };
}
