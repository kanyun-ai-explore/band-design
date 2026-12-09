/**
 * GFM autolink literal 的中文标点边界：`https://example.com。后面的句子` 里，micromark 的 path 分词器
 * 只认 ASCII 尾随标点与空白为终止，全角标点（`。`、`，`、`「`……）被当 URL 的一部分吞进去，后面的整句
 * 中文都进了链接。这里把 protocol / www 两条链的分词器整体替换成「上游逻辑 + 非 ASCII 的 Unicode
 * 标点在 path 里直接终止」。
 *
 * 分词器复制自 micromark-extension-gfm-autolink-literal@2.1.0（与 lockfile 钉的版本一致），唯一改动在
 * `tokenizePath`（标了「改动」）。与 viewer-text 的 `cjk-friendly-strong` 同一思路：后传的扩展在
 * micromark 的 construct 列表里排前面先被尝试；终止集是显式的中文行文标点码位（见 `cjkStop`），其余字符
 *（拉丁排版符号、日文间隔号、IDN、emoji）行为与上游相同。
 * 改这里时需注意与消费方的同名扩展保持一致。
 * email 链一并注册（上游对几乎每个字母数字 code 都挂 emailAutolink，不注册会被上游的 email 构造先吞掉
 * 起始字母）；email 分词器与上游逐字相同。
 * 已知留白：URL 后直接紧跟汉字（无标点）仍按上游行为吞进链接——domain/path 层对汉字本就当普通字符
 * （`www.點看.com` 是合法 IDN 域名），只在标点处收口。
 */
// 与上游 dev/index.d.ts 相同的模块增强（上游只在 development 导出条件里带，tsc 走 default 条件拿不到）：
// 不加的话 effects.enter("literalAutolink") 与 token._gfmAutolinkLiteralWalkedInto 过不了 TokenTypeMap。
declare module "micromark-util-types" {
  interface Token {
    _gfmAutolinkLiteralWalkedInto?: boolean;
  }
  interface TokenTypeMap {
    literalAutolink: "literalAutolink";
    literalAutolinkEmail: "literalAutolinkEmail";
    literalAutolinkHttp: "literalAutolinkHttp";
    literalAutolinkWww: "literalAutolinkWww";
  }
}

import {
  asciiAlpha,
  asciiAlphanumeric,
  asciiControl,
  markdownLineEndingOrSpace,
  unicodePunctuation,
  unicodeWhitespace,
} from "micromark-util-character";
import { codes } from "micromark-util-symbol";
import type {
  Code,
  Construct,
  ConstructRecord,
  Effects,
  Event,
  Extension,
  State,
  TokenizeContext,
} from "micromark-util-types";

const wwwPrefix: Construct = { tokenize: tokenizeWwwPrefix, partial: true };
const domain: Construct = { tokenize: tokenizeDomain, partial: true };
const path: Construct = { tokenize: tokenizePath, partial: true };
const trail: Construct = { tokenize: tokenizeTrail, partial: true };
const emailDomainDotTrail: Construct = { tokenize: tokenizeEmailDomainDotTrail, partial: true };

const wwwAutolink: Construct = {
  name: "wwwAutolink",
  tokenize: tokenizeWwwAutolink,
  previous: previousWww,
};
const protocolAutolink: Construct = {
  name: "protocolAutolink",
  tokenize: tokenizeProtocolAutolink,
  previous: previousProtocol,
};
const emailAutolink: Construct = {
  name: "emailAutolink",
  tokenize: tokenizeEmailAutolink,
  previous: previousEmail,
};

const text: ConstructRecord = {};

// 与上游相同：几乎每个字母数字（加 `+ - . _`）都挂 emailAutolink，`h`/`w` 再挂 protocol/www。
// 后传的扩展排在 gfm() 的同名构造前面先被尝试。
let code: number = codes.digit0;
while (code < codes.leftCurlyBrace) {
  text[code] = emailAutolink;
  code++;
  if (code === codes.colon) code = codes.uppercaseA;
  else if (code === codes.leftSquareBracket) code = codes.lowercaseA;
}
text[codes.plusSign] = emailAutolink;
text[codes.dash] = emailAutolink;
text[codes.dot] = emailAutolink;
text[codes.underscore] = emailAutolink;
text[codes.uppercaseH] = [emailAutolink, protocolAutolink];
text[codes.lowercaseH] = [emailAutolink, protocolAutolink];
text[codes.uppercaseW] = [emailAutolink, wwwAutolink];
text[codes.lowercaseW] = [emailAutolink, wwwAutolink];

const extension: Extension = { text };

/** 裸网址在中文标点前终止的 micromark 语法扩展，接在 `gfm()` 后面传给 `fromMarkdown` 的 `extensions`。 */
export function cjkAutolinkBoundary(): Extension {
  return extension;
}

/** 邮箱裸链接（`contact@example.org`）。与上游 v2.1.0 逐字相同。 */
function tokenizeEmailAutolink(
  this: TokenizeContext,
  effects: Effects,
  ok: State,
  nok: State,
): State {
  const self = this;
  let dot: boolean | undefined;
  let data = false;

  return start;

  function start(code: Code): State | undefined {
    if (
      !gfmAtext(code) ||
      !previousEmail.call(self, self.previous) ||
      previousUnbalanced(self.events)
    ) {
      return nok(code);
    }
    effects.enter("literalAutolink");
    effects.enter("literalAutolinkEmail");
    return atext(code);
  }

  function atext(code: Code): State | undefined {
    if (gfmAtext(code)) {
      effects.consume(code);
      return atext;
    }
    if (code === codes.atSign) {
      effects.consume(code);
      return emailDomain;
    }
    return nok(code);
  }

  function emailDomain(code: Code): State | undefined {
    if (code === codes.dot) {
      return effects.check(emailDomainDotTrail, emailDomainAfter, emailDomainDot)(code);
    }
    if (code === codes.dash || code === codes.underscore || asciiAlphanumeric(code)) {
      data = true;
      effects.consume(code);
      return emailDomain;
    }
    return emailDomainAfter(code);
  }

  function emailDomainDot(code: Code): State | undefined {
    effects.consume(code);
    dot = true;
    return emailDomain;
  }

  function emailDomainAfter(code: Code): State | undefined {
    if (data && dot && asciiAlpha(self.previous)) {
      effects.exit("literalAutolinkEmail");
      effects.exit("literalAutolink");
      return ok(code);
    }
    return nok(code);
  }
}

/** `www.` 裸链接。与上游 v2.1.0 逐字相同（path 分词器里的改动见 `tokenizePath`）。 */
function tokenizeWwwAutolink(
  this: TokenizeContext,
  effects: Effects,
  ok: State,
  nok: State,
): State {
  const self = this;

  return wwwStart;

  function wwwStart(code: Code): State | undefined {
    if (
      (code !== codes.uppercaseW && code !== codes.lowercaseW) ||
      !previousWww.call(self, self.previous) ||
      previousUnbalanced(self.events)
    ) {
      return nok(code);
    }
    effects.enter("literalAutolink");
    effects.enter("literalAutolinkWww");
    // 先 check 丢弃 `www.`，成功则把它当 domain 的一部分重新读
    return effects.check(
      wwwPrefix,
      effects.attempt(domain, effects.attempt(path, wwwAfter), nok),
      nok,
    )(code);
  }

  function wwwAfter(code: Code): State | undefined {
    effects.exit("literalAutolinkWww");
    effects.exit("literalAutolink");
    return ok(code);
  }
}

/** `http(s)://` 裸链接。与上游 v2.1.0 逐字相同（path 分词器里的改动见 `tokenizePath`）。 */
function tokenizeProtocolAutolink(
  this: TokenizeContext,
  effects: Effects,
  ok: State,
  nok: State,
): State {
  const self = this;
  let buffer = "";
  let seen = false;

  return protocolStart;

  function protocolStart(code: Code): State | undefined {
    if (
      (code === codes.uppercaseH || code === codes.lowercaseH) &&
      previousProtocol.call(self, self.previous) &&
      !previousUnbalanced(self.events)
    ) {
      effects.enter("literalAutolink");
      effects.enter("literalAutolinkHttp");
      buffer += String.fromCodePoint(code ?? 0);
      effects.consume(code);
      return protocolPrefixInside;
    }
    return nok(code);
  }

  function protocolPrefixInside(code: Code): State | undefined {
    if (asciiAlpha(code) && buffer.length < 5) {
      buffer += String.fromCodePoint(code ?? 0);
      effects.consume(code);
      return protocolPrefixInside;
    }
    if (code === codes.colon) {
      const protocol = buffer.toLowerCase();
      if (protocol === "http" || protocol === "https") {
        effects.consume(code);
        return protocolSlashesInside;
      }
    }
    return nok(code);
  }

  function protocolSlashesInside(code: Code): State | undefined {
    if (code === codes.slash) {
      effects.consume(code);
      if (seen) return afterProtocol;
      seen = true;
      return protocolSlashesInside;
    }
    return nok(code);
  }

  function afterProtocol(code: Code): State | undefined {
    return code === codes.eof ||
      asciiControl(code) ||
      markdownLineEndingOrSpace(code) ||
      unicodeWhitespace(code) ||
      unicodePunctuation(code)
      ? nok(code)
      : effects.attempt(domain, effects.attempt(path, protocolAfter), nok)(code);
  }

  function protocolAfter(code: Code): State | undefined {
    effects.exit("literalAutolinkHttp");
    effects.exit("literalAutolink");
    return ok(code);
  }
}

function tokenizeWwwPrefix(this: TokenizeContext, effects: Effects, ok: State, nok: State): State {
  let size = 0;

  return wwwPrefixInside;

  function wwwPrefixInside(code: Code): State | undefined {
    if ((code === codes.uppercaseW || code === codes.lowercaseW) && size < 3) {
      size++;
      effects.consume(code);
      return wwwPrefixInside;
    }
    if (code === codes.dot && size === 3) {
      effects.consume(code);
      return wwwPrefixAfter;
    }
    return nok(code);
  }

  function wwwPrefixAfter(code: Code): State | undefined {
    return code === codes.eof ? nok(code) : ok(code);
  }
}

function tokenizeDomain(this: TokenizeContext, effects: Effects, ok: State, nok: State): State {
  let underscoreInLastSegment: boolean | undefined;
  let underscoreInLastLastSegment: boolean | undefined;
  let seen = false;

  return domainInside;

  function domainInside(code: Code): State | undefined {
    if (code === codes.dot || code === codes.underscore) {
      return effects.check(trail, domainAfter, domainAtPunctuation)(code);
    }
    if (
      code === codes.eof ||
      markdownLineEndingOrSpace(code) ||
      unicodeWhitespace(code) ||
      (code !== codes.dash && unicodePunctuation(code))
    ) {
      return domainAfter(code);
    }
    seen = true;
    effects.consume(code);
    return domainInside;
  }

  function domainAtPunctuation(code: Code): State | undefined {
    if (code === codes.underscore) {
      underscoreInLastSegment = true;
    } else {
      underscoreInLastLastSegment = underscoreInLastSegment;
      underscoreInLastSegment = undefined;
    }
    effects.consume(code);
    return domainInside;
  }

  function domainAfter(code: Code): State | undefined {
    if (underscoreInLastLastSegment || underscoreInLastSegment || !seen) return nok(code);
    return ok(code);
  }
}

/**
 * 中文行文标点（终止集，显式码位）：句读（。，、；：？！）、引号（“”‘’「」『』）、全角括号与
 * 书名号（（）《》〈〉【】〔〕）、省略号 …、破折号 —（U+2014）。间隔号 ·（U+00B7，中文维基人名条目
 * URL 最常见的字符）、片假名间隔号 U+30FB、en-dash U+2013、全角波浪线 ～（U+FF5E）、￥（U+FFE5）
 * 有意排除——它们常见于真实 URL，不在终止集。
 */
const cjkStop: ReadonlySet<number> = new Set([
  0x3002,
  0xff0c,
  0x3001,
  0xff1b,
  0xff1a,
  0xff1f,
  0xff01, // 。 ， 、 ； ： ？ ！
  0x201c,
  0x201d,
  0x2018,
  0x2019, // “ ” ‘ ’
  0xff08,
  0xff09,
  0x300a,
  0x300b,
  0x3008,
  0x3009,
  0x3010,
  0x3011,
  0x3014,
  0x3015, // （）《》〈〉【】〔〕
  0x2026,
  0x2014,
  0x300c,
  0x300d,
  0x300e,
  0x300f, // 「」『』
]);

/** ASCII 的尾随标点（含 `<`）：走上游的 trail 判定——后面还有内容就仍是 URL 的一部分。 */
const asciiTrail: ReadonlySet<number> = new Set([
  codes.exclamationMark,
  codes.quotationMark,
  codes.ampersand,
  codes.apostrophe,
  codes.rightParenthesis,
  codes.asterisk,
  codes.comma,
  codes.dot,
  codes.colon,
  codes.semicolon,
  codes.lessThan,
  codes.questionMark,
  codes.rightSquareBracket,
  codes.underscore,
  codes.tilde,
]);

function tokenizePath(this: TokenizeContext, effects: Effects, ok: State): State {
  let sizeOpen = 0;
  let sizeClose = 0;

  return pathInside;

  function pathInside(code: Code): State | undefined {
    if (code === codes.leftParenthesis) {
      sizeOpen++;
      effects.consume(code);
      return pathInside;
    }
    if (code === codes.rightParenthesis && sizeClose < sizeOpen) {
      return pathAtPunctuation(code);
    }
    if (code !== null && asciiTrail.has(code)) {
      return effects.check(trail, ok, pathAtPunctuation)(code);
    }
    // 改动（对上游 v2.1.0 的唯一差分）：中文行文标点直接终止 path，不再被吞进 URL。
    // 只列显式码位（见 cjkStop），不用 `\p{P}|\p{S}` 这类 Unicode 类——那会把 en-dash `–`、
    // `©`、`«»`、片假名间隔号 `・`（U+30FB）等真实 URL path 里的字符也判成终止，截断维基标题
    // 这类链接。全角括号不做 ASCII 那种配对：`（注释）` 跟在网址后面
    // 几乎都是中文行文，全角括号标题的 URL 罕见（取舍见 PR 正文）。
    if (code !== null && cjkStop.has(code)) {
      return ok(code);
    }
    if (code === codes.eof || markdownLineEndingOrSpace(code) || unicodeWhitespace(code)) {
      return ok(code);
    }
    effects.consume(code);
    return pathInside;
  }

  function pathAtPunctuation(code: Code): State | undefined {
    if (code === codes.rightParenthesis) sizeClose++;
    effects.consume(code);
    return pathInside;
  }
}

function tokenizeTrail(this: TokenizeContext, effects: Effects, ok: State, nok: State): State {
  return trail;

  function trail(code: Code): State | undefined {
    if (
      code === codes.exclamationMark ||
      code === codes.quotationMark ||
      code === codes.apostrophe ||
      code === codes.rightParenthesis ||
      code === codes.asterisk ||
      code === codes.comma ||
      code === codes.dot ||
      code === codes.colon ||
      code === codes.semicolon ||
      code === codes.questionMark ||
      code === codes.underscore ||
      code === codes.tilde
    ) {
      effects.consume(code);
      return trail;
    }
    if (code === codes.ampersand) {
      effects.consume(code);
      return trailCharacterReferenceStart;
    }
    if (code === codes.rightSquareBracket) {
      effects.consume(code);
      return trailBracketAfter;
    }
    if (
      code === codes.lessThan ||
      code === codes.eof ||
      markdownLineEndingOrSpace(code) ||
      unicodeWhitespace(code)
    ) {
      return ok(code);
    }
    return nok(code);
  }

  function trailBracketAfter(code: Code): State | undefined {
    if (
      code === codes.eof ||
      code === codes.leftParenthesis ||
      code === codes.leftSquareBracket ||
      markdownLineEndingOrSpace(code) ||
      unicodeWhitespace(code)
    ) {
      return ok(code);
    }
    return trail(code);
  }

  function trailCharacterReferenceStart(code: Code): State | undefined {
    return asciiAlpha(code) ? trailCharacterReferenceInside(code) : nok(code);
  }

  function trailCharacterReferenceInside(code: Code): State | undefined {
    if (code === codes.semicolon) {
      effects.consume(code);
      return trail;
    }
    if (asciiAlpha(code)) {
      effects.consume(code);
      return trailCharacterReferenceInside;
    }
    return nok(code);
  }
}

function tokenizeEmailDomainDotTrail(
  this: TokenizeContext,
  effects: Effects,
  ok: State,
  nok: State,
): State {
  return start;

  function start(code: Code): State | undefined {
    effects.consume(code);
    return after;
  }

  function after(code: Code): State | undefined {
    return asciiAlphanumeric(code) ? nok(code) : ok(code);
  }
}

function previousWww(this: TokenizeContext, code: Code): boolean {
  return (
    code === codes.eof ||
    code === codes.leftParenthesis ||
    code === codes.asterisk ||
    code === codes.underscore ||
    code === codes.leftSquareBracket ||
    code === codes.rightSquareBracket ||
    code === codes.tilde ||
    markdownLineEndingOrSpace(code)
  );
}

function previousProtocol(this: TokenizeContext, code: Code): boolean {
  return !asciiAlpha(code);
}

function previousEmail(this: TokenizeContext, code: Code): boolean {
  return !(code === codes.slash || gfmAtext(code));
}

function gfmAtext(code: Code): boolean {
  return (
    code === codes.plusSign ||
    code === codes.dash ||
    code === codes.dot ||
    code === codes.underscore ||
    asciiAlphanumeric(code)
  );
}

function previousUnbalanced(events: Array<Event>): boolean {
  let index = events.length;
  let result = false;

  while (index--) {
    const event = events[index];
    if (!event) continue;
    const token = event[1];
    if ((token.type === "labelLink" || token.type === "labelImage") && !token._balanced) {
      result = true;
      break;
    }
    if (token._gfmAutolinkLiteralWalkedInto) {
      result = false;
      break;
    }
  }

  const last = events[events.length - 1];
  if (last && !result) {
    last[1]._gfmAutolinkLiteralWalkedInto = true;
  }

  return result;
}
