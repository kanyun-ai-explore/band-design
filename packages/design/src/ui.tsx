import classicalCompact from "@kanyun-ai-infra/band-tokens/assets/genres/classical-compact.svg";
import classicalFull from "@kanyun-ai-infra/band-tokens/assets/genres/classical.svg";
import electronicCompact from "@kanyun-ai-infra/band-tokens/assets/genres/electronic-compact.svg";
import electronicFull from "@kanyun-ai-infra/band-tokens/assets/genres/electronic.svg";
import folkCompact from "@kanyun-ai-infra/band-tokens/assets/genres/folk-compact.svg";
import folkFull from "@kanyun-ai-infra/band-tokens/assets/genres/folk.svg";
import guoyueCompact from "@kanyun-ai-infra/band-tokens/assets/genres/guoyue-compact.svg";
import guoyueFull from "@kanyun-ai-infra/band-tokens/assets/genres/guoyue.svg";
import hiphopCompact from "@kanyun-ai-infra/band-tokens/assets/genres/hiphop-compact.svg";
import hiphopFull from "@kanyun-ai-infra/band-tokens/assets/genres/hiphop.svg";
import jazzCompact from "@kanyun-ai-infra/band-tokens/assets/genres/jazz-compact.svg";
import jazzFull from "@kanyun-ai-infra/band-tokens/assets/genres/jazz.svg";
import popCompact from "@kanyun-ai-infra/band-tokens/assets/genres/pop-compact.svg";
import popFull from "@kanyun-ai-infra/band-tokens/assets/genres/pop.svg";
import rockCompact from "@kanyun-ai-infra/band-tokens/assets/genres/rock-compact.svg";
import rockFull from "@kanyun-ai-infra/band-tokens/assets/genres/rock.svg";
import drumGlyph from "@kanyun-ai-infra/band-tokens/assets/instruments/drum.svg";
import guitarGlyph from "@kanyun-ai-infra/band-tokens/assets/instruments/guitar.svg";
import keysGlyph from "@kanyun-ai-infra/band-tokens/assets/instruments/keys.svg";
import saxGlyph from "@kanyun-ai-infra/band-tokens/assets/instruments/sax.svg";
import trumpetGlyph from "@kanyun-ai-infra/band-tokens/assets/instruments/trumpet.svg";
import violinGlyph from "@kanyun-ai-infra/band-tokens/assets/instruments/violin.svg";
/** 几个界面共用的小件。样式在 ui.css，随本包注入。 */
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { WORKSHOP_GENRES, type WorkshopGenre } from "./display-helpers";
import { memberDisplayName } from "./status/member-name";
import type { MemberView } from "./types";
import "./ui.css";

/**
 * 一行错误提示：操作失败时显示在面板里。`children` 为空（null、undefined、空串、false）时什么也不渲染。
 * 给了 `retry` 是「读失败」：整行是 alert，提示后面跟「重试」。全站读数据失败只走这一个出口，各页不自己拼；
 * 原因里断网那句由宿主统一写（`errors` 的 `NETWORK_LOST`）。
 */
export function ErrorNote({
  children,
  retry,
  report,
}: {
  children: ReactNode;
  retry?: () => void;
  /** 给了就在行尾放「反馈这个问题」；参数是这个按钮在视口里的位置，反馈面板贴着它弹出。 */
  report?: (anchor: DOMRect) => void;
}) {
  // 这里不能用 hook：有插件把 `ErrorNote` 当普通函数调用
  if (!children) return null;
  const note = <div className="band-plugin-react-error">{children}</div>;
  const body =
    !retry && !report ? (
      note
    ) : (
      <div className="band-plugin-react-retry" role={retry ? "alert" : undefined}>
        {note}
        {retry && (
          <button type="button" className="btn sm" onClick={retry}>
            重试
          </button>
        )}
        {report && (
          <button
            type="button"
            className="btn sm ghost"
            onClick={(e) => {
              e.currentTarget.focus();
              report(e.currentTarget.getBoundingClientRect());
            }}
          >
            反馈这个问题
          </button>
        )}
      </div>
    );
  return (
    <>
      <ErrorNoteSeen />
      {body}
    </>
  );
}

/** 挂上去算「出现了一次」。 */
function ErrorNoteSeen() {
  useEffect(() => {
    for (const listener of errorNoteListeners) listener();
  }, []);
  return null;
}

const errorNoteListeners = new Set<() => void>();

/** 宿主订阅「页面上出现了一条错误提示」：只通知出现过，不带提示的内容。 */
export function subscribeErrorNotes(listener: () => void): () => void {
  errorNoteListeners.add(listener);
  return () => {
    errorNoteListeners.delete(listener);
  };
}

/** 不是错误的一句说明（比如「已经交给 Rondo 了」）：不用红色，不抢眼。 */
export function InfoNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <div className="band-plugin-react-info">{children}</div>;
}

/**
 * 面板头：标题（`h2`）在左，`children`（筛选、按钮、说明）在右。
 * `data-band-pane-head` / `data-band-pane-heading` 是给宿主样式认的钩子（个人工作区窗格里标签已写面板名，宿主据此收掉这一行），
 * 宿主别按类名选，类名随时会改。
 */
export function PaneHeader({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="band-plugin-react-pane-head" data-band-pane-head="">
      <h2 className="band-plugin-react-pane-title" data-band-pane-heading="">
        {title}
      </h2>
      {children}
    </div>
  );
}

/**
 * 头像的底色（Band Design `--av1`…`--av5`）。给了 `order`（项目里人的 id，按成员列表的顺序）就按位置轮着取，
 * 五人以内互不相同，同一页上对话、成员、@ 候选看到的是同一种颜色；不在里面的按 id 取一个固定的。
 */
export function avatarTone(id: string, order?: readonly string[]): number {
  const i = order?.indexOf(id) ?? -1;
  if (i >= 0) return (i % 5) + 1;
  // FNV-1a 再搅一下：短 id 只差一两个字母时也分得开
  let h = 0x811c9dc5;
  for (const c of id) {
    h ^= c.codePointAt(0) ?? 0;
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return ((h >>> 0) % 5) + 1;
}

/** 项目里人的 id，按成员列表的顺序（Agent 不占底色）：传给 `Avatar` 的 `order`。 */
export function memberOrder(members: readonly MemberView[]): string[] {
  return members.filter((m) => m.actor.kind === "human").map((m) => m.actor.id);
}

/** 头像上的字：名字的第一个字（「王敏」写「王」），拉丁字母大写；没有名字写「?」。 */
export function avatarInitial(name: string): string {
  const first = Array.from(name.trim())[0];
  if (!first) return "?";
  // 有的字母大写后变成两个字（ß → SS），那就不改大小写，圈里只放一个字
  const up = first.toUpperCase();
  return Array.from(up).length === 1 ? up : first;
}

/**
 * 成员头像（Band Design `.av`）：人是带底色的名字首字；Agent 是标志里的蓝色符头。
 * 旁边已经写了名字时 `decorative` 让读屏跳过它；单独出现时读出名字。
 */
export function Avatar({
  id,
  name,
  agent = false,
  instrument,
  size = "sm",
  decorative = false,
  order,
}: {
  id: string;
  name: string;
  /** @default false */
  agent?: boolean;
  /** 工坊 Agent 的乐器（`instrumentOf`）；不给就画 Rondo 的符头。只对 `agent` 有效。 */
  instrument?: Instrument;
  /** @default "sm" */
  size?: "xs" | "sm" | "md";
  /** @default false */
  decorative?: boolean;
  /** 项目里人的 id（`memberOrder(members)`），决定底色；见 `avatarTone`。 */
  order?: readonly string[];
}) {
  const cls = `av${size === "md" ? "" : ` ${size}`}${agent ? " bot" : ""}`;
  const a11y = decorative
    ? ({ "aria-hidden": true } as const)
    : ({ role: "img", "aria-label": name } as const);
  return (
    <span
      className={cls}
      title={name}
      style={agent ? undefined : { background: `var(--av${avatarTone(id, order)})` }}
      {...a11y}
    >
      {agent && instrument ? (
        <span
          className="band-plugin-react-instrument"
          aria-hidden="true"
          style={{ ["--band-instrument" as string]: cssUrl(INSTRUMENT_SRC[instrument]) }}
        />
      ) : agent ? (
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <ellipse cx="8" cy="8.4" rx="5.6" ry="3.7" transform="rotate(-20 8 8.4)" />
        </svg>
      ) : (
        avatarInitial(name)
      )}
    </span>
  );
}

/** 状态符号：每行最右边一个 16px 符号，含义全站一致（样式在 Band Design）。 */
export type GlyphKind =
  | "working"
  | "needs"
  | "new"
  | "done"
  | "seen"
  | "waiting"
  | "queued"
  | "failed"
  | "";

/** `bg`：后台还有排着的回合（符号底下垫一层）。装饰性，含义由同一行的文字给出。 */
export function Glyph({
  kind,
  bg = false,
}: {
  kind: GlyphKind;
  /** @default false */
  bg?: boolean;
}) {
  return <span className={`glyph ${kind}${bg ? " bgwork" : ""}`.trim()} aria-hidden="true" />;
}

/** 项目里某个 Agent 的乐器（`instrumentOf`，同伴是项目里全部 Agent）；Rondo 没有。 */
export function agentInstrument(
  id: string,
  members: readonly MemberView[],
): Instrument | undefined {
  const peers = members.filter((m) => m.actor.kind === "agent").map((m) => m.actor.id);
  return instrumentOf(id, peers);
}

/** 项目里某个 Agent 的头像：名字取成员显示名，工坊 Agent 画乐器，Rondo 画符头。 */
export function AgentAvatar({
  id,
  members,
  size = "xs",
  decorative = false,
}: {
  id: string;
  members: readonly MemberView[] | undefined;
  /** @default "xs" */
  size?: "xs" | "sm" | "md";
  /** @default false */
  decorative?: boolean;
}) {
  const list = members ?? [];
  const name = memberDisplayName(members, id, "agent");
  const instrument = agentInstrument(id, list);
  return (
    <Avatar
      id={id}
      name={name}
      agent
      size={size}
      decorative={decorative}
      {...(instrument ? { instrument } : {})}
    />
  );
}

/** 工坊 Agent 的乐器，顺序与 tokens `instruments/index.json` 一致。 */
export const INSTRUMENTS = ["sax", "keys", "guitar", "drum", "trumpet", "violin"] as const;
export type Instrument = (typeof INSTRUMENTS)[number];

const INSTRUMENT_SRC: Record<Instrument, string> = {
  sax: saxGlyph,
  keys: keysGlyph,
  guitar: guitarGlyph,
  drum: drumGlyph,
  trumpet: trumpetGlyph,
  violin: violinGlyph,
};

/**
 * 资源地址写进 CSS `url("…")`：构建时内联的 SVG data URL 已经转义过 `#`，但属性还用双引号，
 * 换成单引号（XML 两种都认），免得截断 CSS 字符串。
 */
function cssUrl(src: string): string {
  return `url("${src.replace(/"/g, "'")}")`;
}

function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (const c of s) {
    h ^= c.codePointAt(0) ?? 0;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * 一个工坊里各 Agent 的缺省乐器：名字的 FNV-1a 对乐器数取模，同工坊里撞了顺延到下一件空闲的；
 * `peers` 是这个工坊的全部 Agent（顺序无关，按名字排序后依次分配，结果不随阶段顺序变）。
 * Rondo 不拿乐器（返回 undefined，画符头）。超过六个时乐器会重复。
 */
export function instrumentOf(name: string, peers: readonly string[]): Instrument | undefined {
  const isRondo = (n: string) => n.toLowerCase() === "rondo";
  if (isRondo(name)) return undefined;
  const all = [...new Set([...peers, name].filter((n) => !isRondo(n)))].sort();
  const taken = new Set<Instrument>();
  for (const n of all) {
    const start = fnv1a(n) % INSTRUMENTS.length;
    let pick: Instrument = INSTRUMENTS[start] as Instrument;
    for (let k = 0; k < INSTRUMENTS.length; k++) {
      const cand = INSTRUMENTS[(start + k) % INSTRUMENTS.length] as Instrument;
      if (!taken.has(cand)) {
        pick = cand;
        break;
      }
    }
    if (taken.size < INSTRUMENTS.length) taken.add(pick);
    if (n === name) return pick;
  }
  return undefined;
}

const GENRE_FULL_SRC: Record<WorkshopGenre, string> = {
  classical: classicalFull,
  jazz: jazzFull,
  pop: popFull,
  rock: rockFull,
  electronic: electronicFull,
  folk: folkFull,
  hiphop: hiphopFull,
  guoyue: guoyueFull,
};

const GENRE_COMPACT_SRC: Record<WorkshopGenre, string> = {
  classical: classicalCompact,
  jazz: jazzCompact,
  pop: popCompact,
  rock: rockCompact,
  electronic: electronicCompact,
  folk: folkCompact,
  hiphop: hiphopCompact,
  guoyue: guoyueCompact,
};

/**
 * 工坊 icon：`icon` 是工坊卡片上的字段，`genre:<曲风>` 画内置曲风，同源图片地址（见 `isIconImage`）画成铺满的图片；
 * 没写、认不出或图片加载失败时画标志简版。画的是只有乐器的简版（见 `GENRE_COMPACT_SRC`），48px 及以上的完整版用
 * `WorkshopEmblem`。装饰性，名称由旁边的文字给出。
 */
export function WorkshopIcon({
  icon,
  size = 20,
  tile = false,
}: {
  icon?: string;
  /** @default 20 */
  size?: number;
  /**
   * 画在方底板上（底板归宿主）。
   * @default false
   */
  tile?: boolean;
}) {
  return drawWorkshopIcon(GENRE_COMPACT_SRC, icon, size, tile);
}

/**
 * 工坊 icon 的完整版（带英文流派名），画在方底板上，给 48px 及以上的大卡与工坊页头用。
 * 和 `WorkshopIcon` 分开，是为了让只画小图标的插件打包时摇掉完整版的图。
 */
export function WorkshopEmblem({
  icon,
  size = 48,
}: {
  icon?: string;
  /** @default 48 */
  size?: number;
}) {
  return drawWorkshopIcon(size >= 48 ? GENRE_FULL_SRC : GENRE_COMPACT_SRC, icon, size, true);
}

/**
 * `icon` 是不是能直接画的图片：同源绝对路径（`/…`），或页面自己生成的预览（`blob:`、`data:image/`）。
 * 外站地址不画：会把访问者信息带给外站。`//` 与 `/\\` 浏览器都当成换了主机，中间夹制表符、换行也一样（解析时会先去掉），一并排除。
 */
function isIconImage(icon: string): boolean {
  return /^(?:\/(?![\t\n\r]*[\\/])|blob:|data:image\/)/.test(icon);
}

function WorkshopPicture({ src, size, tile }: { src: string; size: number; tile: boolean }) {
  const [failed, setFailed] = useState<string>();
  const picture =
    failed === src ? (
      <BandMark className="band-plugin-react-wsicon" size={size} />
    ) : (
      <img
        className="band-plugin-react-wspicture"
        src={src}
        width={size}
        height={size}
        alt=""
        draggable={false}
        onError={() => setFailed(src)}
      />
    );
  return tile ? <WorkshopTile size={size}>{picture}</WorkshopTile> : picture;
}

function WorkshopTile({ size, children }: { size: number; children: ReactNode }) {
  return (
    <span
      className={`band-plugin-react-wstile${size >= 28 ? " is-large" : ""}`}
      style={{ ["--band-wstile" as string]: `${size}px` }}
      aria-hidden="true"
    >
      {children}
    </span>
  );
}

function drawWorkshopIcon(
  srcs: Record<WorkshopGenre, string>,
  icon: string | undefined,
  size: number,
  tile: boolean,
) {
  if (icon && isIconImage(icon)) return <WorkshopPicture src={icon} size={size} tile={tile} />;
  const genre = icon?.startsWith("genre:") ? icon.slice("genre:".length) : undefined;
  const known = genre && (WORKSHOP_GENRES as readonly string[]).includes(genre);
  const src = known ? srcs[genre as WorkshopGenre] : undefined;
  const inner = src ? (
    <img className="band-plugin-react-wsicon" src={src} width={size} height={size} alt="" />
  ) : (
    <BandMark className="band-plugin-react-wsicon" size={size} />
  );
  return tile ? <WorkshopTile size={size}>{inner}</WorkshopTile> : inner;
}

/** Band 标志简版（三个连杠音符，中间那个蓝色的代表 Agent）。装饰性。 */
export function BandMark({
  size = 20,
  className,
}: {
  /** @default 20 */
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" strokeWidth="1.75">
        <path d="M7.67 18.81V6.95" />
        <path d="M14.67 15.71V4.65" />
        <path d="M21.67 12.61V2.35" />
      </g>
      <path fill="currentColor" d="M6.8 5.69L22.55 0.51V3.61L6.8 8.79Z" />
      <ellipse
        fill="currentColor"
        cx="5.4"
        cy="19.4"
        rx="3.25"
        ry="2.2"
        transform="rotate(-20 5.4 19.4)"
      />
      <ellipse
        fill="var(--accent)"
        cx="12.4"
        cy="16.3"
        rx="3.25"
        ry="2.2"
        transform="rotate(-20 12.4 16.3)"
      />
      <ellipse
        fill="currentColor"
        cx="19.4"
        cy="13.2"
        rx="3.25"
        ry="2.2"
        transform="rotate(-20 19.4 13.2)"
      />
    </svg>
  );
}

/** Band 字标（五线谱 + 三个音符 + 「Band」）。样式在 Band Design 的 `.logo`。 */
export function LogoLockup() {
  return (
    <svg className="logo lockup" viewBox="0 0 111 28" role="img" aria-label="Band">
      <g className="staff">
        {[5, 9.5, 14, 18.5, 23].map((y) => (
          <line key={y} x1="1" y1={y} x2="39" y2={y} />
        ))}
      </g>
      <path className="st" d="M12.36 20.12V7.65" />
      <path className="st" d="M21.86 15.62V5.35" />
      <path className="st" d="M31.36 11.12V3.05" />
      <path d="M11.54 6.4L32.19 1.4V4.3L11.54 9.3Z" />
      <ellipse cx="10" cy="20.75" rx="3.3" ry="2.15" transform="rotate(-20 10 20.75)" />
      <ellipse
        className="ag"
        cx="19.5"
        cy="16.25"
        rx="3.3"
        ry="2.15"
        transform="rotate(-20 19.5 16.25)"
      />
      <ellipse cx="29" cy="11.75" rx="3.3" ry="2.15" transform="rotate(-20 29 11.75)" />
      <text className="wm" x="46" y="23">
        Band
      </text>
    </svg>
  );
}
