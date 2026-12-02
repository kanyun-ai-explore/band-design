/**
 * 基础总览（`/theme`）的卡片墙：每一项一张卡，卡里是用令牌、Band Design 类名与已发布组件画的缩略样张，整张卡是链接。
 * 样张只是缩略图：设 inert，不进 Tab 顺序、不抢点击（链接里不能套可交互元素）。
 * 分组与顺序取 `content-pages.ts`（基础 · 约定 · 身份），卡上的一句话写在这里。
 */
import NAMES from "virtual:token-names";
import { Avatar, BandMark, Glyph, type GlyphKind, WorkshopIcon } from "band-design";
import type { ReactNode } from "react";
import { ANCHORS, CONTENT_PAGES } from "../content-pages";
import { href } from "../routes";
import { usePaused, useReduced } from "./motion";
import "./foundations-wall.css";

const SWATCH_STATUS = ["ok", "warn", "bad", "wait", "idle"];
const SWATCH_NEUTRAL = ["ink", "muted", "faint", "rule-strong", "fill-2", "sunk"];

function ColorThumb(): ReactNode {
  return (
    <div className="ds-fo-color">
      <div className="ds-fo-color-hero" style={{ background: "var(--accent)" }} />
      <div className="ds-fo-color-row">
        {SWATCH_STATUS.map((n) => (
          <i key={n} style={{ background: `var(--${n})` }} />
        ))}
      </div>
      <div className="ds-fo-color-row ds-fo-color-neutral">
        {SWATCH_NEUTRAL.map((n) => (
          <i key={n} style={{ background: `var(--${n})` }} />
        ))}
      </div>
    </div>
  );
}

const TYPE_STEPS = ["display", "h1", "h2", "title", "body", "meta"];

function TypeThumb(): ReactNode {
  return (
    <div className="ds-fo-type">
      {TYPE_STEPS.map((s) => (
        <span key={s} style={{ fontSize: `var(--fs-${s})` }}>
          字
        </span>
      ))}
    </div>
  );
}

function SpaceThumb(): ReactNode {
  return (
    <div className="ds-fo-space">
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <span key={n}>
          <i style={{ height: `calc(var(--space-${n}) * 2.5)` }} />
          <small>{["4", "8", "12", "16", "24", "32"][n - 1]}</small>
        </span>
      ))}
    </div>
  );
}

function ShapeThumb(): ReactNode {
  return (
    <div className="ds-fo-shape">
      {[
        ["r-sm", 28],
        ["r", 40],
        ["r-lg", 56],
        ["r-xl", 76],
      ].map(([r, s]) => (
        <i key={r} style={{ width: s, height: s, borderRadius: `var(--${r})` }} />
      ))}
    </div>
  );
}

/** 四种时值各一条：条长按时值占一小节的比例，亮条按真实时长扫过；暂停或减少动态时停在扫满的一帧。 */
function MotionThumb(): ReactNode {
  const still = usePaused() || useReduced();
  return (
    <div className={still ? "ds-fo-motion ds-fo-still" : "ds-fo-motion"}>
      {[
        ["bar", "一小节", "2000"],
        ["beat", "♩ 一拍", "500"],
        ["eighth", "八分", "250"],
        ["sixteenth", "十六分", "125"],
      ].map(([t, zh, ms]) => (
        <div key={t} className="ds-fo-motion-row">
          <span className="ds-fo-note">{zh}</span>
          <span className="ds-fo-lane">
            <span className={`ds-fo-track ds-fo-${t}`}>
              <i style={{ animationDuration: `var(--${t})` }} />
            </span>
          </span>
          <small>{ms}</small>
        </div>
      ))}
    </div>
  );
}

const GLYPHS: GlyphKind[] = ["working", "needs", "done", "seen", "waiting", "queued", "failed"];

function GlyphThumb(): ReactNode {
  return (
    <div className="ds-fo-glyph">
      {GLYPHS.map((k) => (
        <span key={k}>
          <Glyph kind={k} />
        </span>
      ))}
      <span>
        <Glyph kind="seen" bg />
      </span>
    </div>
  );
}

function CopyThumb(): ReactNode {
  return (
    <div className="ds-fo-copy">
      <div className="ds-fo-copy-do">
        <span className="btn primary sm">确认解决</span>
        <span className="chip">排队 · 第 2 位</span>
      </div>
      <div className="ds-fo-copy-dont">
        <s>定版</s>
        <s>曲目单第 2 首</s>
      </div>
    </div>
  );
}

function MiniRow(): ReactNode {
  return (
    <div className="ds-fo-mini">
      <Glyph kind="needs" />
      <span>分数墙</span>
      <span className="btn primary sm">发布</span>
    </div>
  );
}

function ThemeThumb(): ReactNode {
  return (
    <div className="ds-fo-theme">
      <div className="ds-stage ds-fo-half" data-theme="light">
        <MiniRow />
      </div>
      <div className="ds-stage ds-fo-half" data-theme="dark">
        <MiniRow />
      </div>
    </div>
  );
}

function LogoThumb(): ReactNode {
  return (
    <div className="ds-fo-logo">
      <span className="ds-fo-logo-staff" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <i key={i} />
        ))}
      </span>
      <BandMark size={72} />
    </div>
  );
}

function GenreThumb(): ReactNode {
  return (
    <div className="ds-fo-genre">
      {["jazz", "rock", "guoyue"].map((g) => (
        <WorkshopIcon key={g} icon={`genre:${g}`} size={56} tile />
      ))}
    </div>
  );
}

const PEOPLE = [
  ["p1", "周"],
  ["p2", "林"],
  ["p3", "Ada"],
];

function AvatarThumb(): ReactNode {
  const order = PEOPLE.map(([id]) => id as string);
  return (
    <div className="ds-fo-avatar">
      {PEOPLE.map(([id, name]) => (
        <Avatar key={id} id={id as string} name={name as string} order={order} size="md" decorative />
      ))}
      <Avatar id="rondo" name="Rondo" agent size="md" decorative />
      <Avatar id="a1" name="写稿" agent instrument="sax" size="md" decorative />
      <Avatar id="a2" name="审校" agent instrument="violin" size="md" decorative />
    </div>
  );
}

/** 叙事：一行五线谱，谱上放的是界面里真的会出现的东西（工坊 icon、Rondo、意见编号、状态符号）。 */
function NarrativeThumb(): ReactNode {
  return (
    <div className="ds-fo-story">
      <span className="ds-fo-story-staff" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <i key={i} />
        ))}
      </span>
      <div className="ds-fo-story-cast">
        {[
          [<WorkshopIcon key="i" icon="genre:jazz" size={44} tile />, "曲风", "工坊"],
          [<Avatar key="a" id="rondo" name="Rondo" agent size="md" decorative />, "演奏者", "Rondo"],
          [
            <span key="p" className="pin open">
              3
            </span>,
            "排练号",
            "意见编号",
          ],
          [<Glyph key="g" kind="working" />, "节拍", "工作中"],
        ].map(([el, band, ui]) => (
          <figure key={band as string}>
            <span className="ds-fo-story-el">{el}</span>
            <figcaption>
              <span>{band}</span>
              <b>{ui}</b>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

function TokensThumb(): ReactNode {
  return (
    <div className="ds-fo-tokens">
      <b>{NAMES.length}</b>
      <code>
        {NAMES.slice(0, 18)
          .map((n) => `--${n}`)
          .join("  ")}
      </code>
    </div>
  );
}

interface Card {
  route: string;
  sum: string;
  thumb: () => ReactNode;
  wide?: boolean;
}

/** 每张卡：路由（与 content-pages 对上）、一句话、样张。 */
const CARDS: Card[] = [
  { route: "/theme/color", sum: "一种颜色一种含义：状态色、中性色、头像色", thumb: ColorThumb },
  { route: "/theme/type", sum: "12 档字号，怎么挑、行高", thumb: TypeThumb },
  { route: "/theme/spacing", sum: "六档 4 / 8 / 12 / 16 / 24 / 32，面板的 18", thumb: SpaceThumb },
  { route: "/theme/shape", sum: "边界最多一圈；圆角随大小", thumb: ShapeThumb },
  { route: "/theme/motion", sum: "所有时长都是音符，♩ = 120", thumb: MotionThumb },
  { route: "/theme/tokens", sum: "全部令牌，浅色与深色的值", thumb: TokensThumb },
  { route: "/theme/glyphs", sum: "每行最右边的 16px 符号：七种状态加后台点", thumb: GlyphThumb },
  { route: "/theme/copy", sum: "动作写成动词，乐队隐喻不进文字", thumb: CopyThumb },
  { route: "/theme/theme", sum: "浅色、深色、跟随系统；插件该做什么", thumb: ThemeThumb },
  { route: "/theme/logo", sum: "三个连杠音符，中间的蓝色是 Agent", thumb: LogoThumb },
  { route: "/theme/genres", sum: "工坊的招牌乐器线稿配英文流派名", thumb: GenreThumb },
  { route: "/theme/avatars", sum: "人写首字，Rondo 是蓝色符头，工坊 Agent 拿乐器", thumb: AvatarThumb },
  {
    route: "/theme/narrative",
    sum: "一支乐队排练一首曲子：只进图形与动效，不进文字",
    thumb: NarrativeThumb,
    wide: true,
  },
];

const GROUP_OF: Record<string, string> = { "/theme/tokens": "基础" };
/** 分组的锚点：旧地址 /identity、/guide/identity 落到 `#identity`（content-pages 的 legacyRoutes）。 */
const GROUP_ID: Record<string, string> = {
  基础: "basics",
  约定: "conventions",
  身份: ANCHORS.identity,
};

export function FoundationsWall(): ReactNode {
  const pages = CONTENT_PAGES.filter((p) => p.section === "theme" && p.route !== "/theme");
  const zhOf = (route: string) =>
    route === "/theme/tokens" ? "令牌总表" : (pages.find((p) => p.route === route)?.zh ?? route);
  const groupOf = (route: string) =>
    GROUP_OF[route] ?? pages.find((p) => p.route === route)?.group ?? "";
  const groups = [...new Set(pages.map((p) => p.group))];
  return (
    <div className="ds-fo">
      {groups.map((g) => (
        <section key={g} id={GROUP_ID[g]} className="ds-fo-group" aria-label={g}>
          <h2>{g}</h2>
          <div className="ds-fo-cards">
            {CARDS.filter((c) => groupOf(c.route) === g).map((c) => (
              <a
                key={c.route}
                className={c.wide ? "surface interactive ds-card ds-fo-card ds-fo-wide" : "surface interactive ds-card ds-fo-card"}
                href={href(c.route)}
              >
                <div className="ds-fo-thumb" inert>
                  <c.thumb />
                </div>
                <div className="ds-cardtext">
                  <span className="ds-cardname">
                    <b>{zhOf(c.route)}</b>
                  </span>
                  <span className="ds-cardsum">{c.sum}</span>
                </div>
              </a>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
