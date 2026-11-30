/**
 * 令牌包里的曲风 icon、乐器头像与标志，原样引入（不复制文件）。React 站的版本（旧站 `assets.ts` 的 React 版）。
 * 曲风 icon 的 SVG 里按系统深浅色写死了两套颜色；站点有自己的浅色 / 深色开关，所以引入时把颜色换成
 * token、去掉 prefers-color-scheme 那段，并把样式限定在这一个 SVG 里（各文件的描边粗细不同，不能共用）。
 */
import classical from "@kanyun-ai-infra/band-tokens/assets/genres/classical.svg?raw";
import electronic from "@kanyun-ai-infra/band-tokens/assets/genres/electronic.svg?raw";
import folk from "@kanyun-ai-infra/band-tokens/assets/genres/folk.svg?raw";
import guoyue from "@kanyun-ai-infra/band-tokens/assets/genres/guoyue.svg?raw";
import hiphop from "@kanyun-ai-infra/band-tokens/assets/genres/hiphop.svg?raw";
import genreIndex from "@kanyun-ai-infra/band-tokens/assets/genres/index.json";
import jazz from "@kanyun-ai-infra/band-tokens/assets/genres/jazz.svg?raw";
import pop from "@kanyun-ai-infra/band-tokens/assets/genres/pop.svg?raw";
import rock from "@kanyun-ai-infra/band-tokens/assets/genres/rock.svg?raw";
import drum from "@kanyun-ai-infra/band-tokens/assets/instruments/drum.svg?raw";
import guitar from "@kanyun-ai-infra/band-tokens/assets/instruments/guitar.svg?raw";
import instrumentIndex from "@kanyun-ai-infra/band-tokens/assets/instruments/index.json";
import keys from "@kanyun-ai-infra/band-tokens/assets/instruments/keys.svg?raw";
import sax from "@kanyun-ai-infra/band-tokens/assets/instruments/sax.svg?raw";
import trumpet from "@kanyun-ai-infra/band-tokens/assets/instruments/trumpet.svg?raw";
import violin from "@kanyun-ai-infra/band-tokens/assets/instruments/violin.svg?raw";

const GENRE_SVG: Record<string, string> = {
  classical,
  jazz,
  pop,
  rock,
  electronic,
  folk,
  hiphop,
  guoyue,
};
const INSTRUMENT_SVG: Record<string, string> = { sax, keys, guitar, drum, trumpet, violin };

const COLORS: [RegExp, string][] = [
  [/#1c1e23/gi, "var(--ink)"],
  [/#3462e6/gi, "var(--accent)"],
  [/#fff\b/gi, "var(--panel)"],
];

/** 把曲风 SVG 改成跟站点主题走：颜色换成 token，样式限定在 `#<scope>` 里，装饰性（旁边有文字）。 */
export function themeGenreSvg(svg: string, scope: string): string {
  return svg
    .replace(/<style>([\s\S]*?)<\/style>/, (_, css: string) => {
      let light = css.replace(/@media[\s\S]*$/, "");
      for (const [from, to] of COLORS) light = light.replace(from, to);
      const scoped = light
        .split("}")
        .filter((rule) => rule.includes("{"))
        .map((rule) => {
          const [sel = "", body = ""] = rule.split("{");
          const sels = sel
            .split(",")
            .map((s) => `#${scope} ${s.trim()}`)
            .join(",");
          return `${sels}{${body}}`;
        })
        .join("");
      return `<style>${scoped}</style>`;
    })
    .replace(/<svg /, `<svg id="${scope}" `)
    .replace(/ role="img"/, ' aria-hidden="true" focusable="false"')
    .replace(/ aria-label="[^"]*"/, "");
}

export interface Genre {
  id: string;
  label: string;
  zh: string;
  en: string;
  means: string;
  motif: string;
}

export const GENRE_LIST = genreIndex as Genre[];

/**
 * 某个曲风 icon 的 SVG 文本。旧站的「谁在演」演示放在 shadow DOM 里，id 不和页面撞；这里同一页（身份页）
 * 既有演示又有曲风表，靠 `prefix` 区分，样式各自限定在自己的 id 里。
 */
export function genreSvg(id: string, prefix: string): string {
  return themeGenreSvg(GENRE_SVG[id] ?? "", `${prefix}-${id}`);
}

export interface Instrument {
  id: string;
  zh: string;
  en: string;
  svg: string;
}

export const INSTRUMENTS: Instrument[] = (instrumentIndex as Omit<Instrument, "svg">[]).map(
  (i) => ({ ...i, svg: INSTRUMENT_SVG[i.id] ?? "" }),
);

/** Rondo 的头像：标志中间那个符头（DESIGN.md「Rondo」），只给 Rondo 用。 */
export const NOTEHEAD_SVG =
  '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><ellipse cx="8" cy="8" rx="5.6" ry="3.7" transform="rotate(-20 8 8)"/></svg>';
