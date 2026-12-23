/*! MIT License
 * Copyright (c) 2026 DeepSeek
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
/**
 * 中文粗体扩展：`**注意：**后面接字` 与 `中文**「关键词」**正文` 这类写法（`**` 紧邻标点与
 * 中日韩文字）按 CommonMark 规则不会触发加粗；这里按 CJK 字符与 Unicode 标点边界放宽开合判定。
 *
 * 源自 deepseek-harness（MIT）`packages/client/ui-primitives/src/markdown/cjkFriendlyStrong.ts`。
 */
import { attention } from "micromark-core-commonmark";
import { unicodePunctuation } from "micromark-util-character";
import { classifyCharacter } from "micromark-util-classify-character";
import { codes, constants } from "micromark-util-symbol";
import type { Construct, Extension, State, Tokenizer } from "micromark-util-types";

const cjkCharacter = new RegExp(
  [
    "\\p{Script_Extensions=Han}",
    "\\p{Script_Extensions=Hiragana}",
    "\\p{Script_Extensions=Katakana}",
    "\\p{Script_Extensions=Hangul}",
    "\\p{Script_Extensions=Bopomofo}",
  ].join("|"),
  "u",
);

function isCjkCharacter(code: number | null): boolean {
  return code !== null && code >= 0 && cjkCharacter.test(String.fromCodePoint(code));
}

const tokenizeCjkFriendlyAttention: Tokenizer = function (effects, ok, nok) {
  const configuredAttentionMarkers = this.parser.constructs.attentionMarkers.null;
  if (configuredAttentionMarkers === undefined) {
    throw new Error("micromark CommonMark attention markers are unavailable");
  }
  const attentionMarkers = configuredAttentionMarkers;
  const previous = this.previous;
  const before = classifyCharacter(previous);
  let marker: number | null = codes.eof;

  return start;

  function start(code: number | null): State | undefined {
    /* v8 ignore next -- this text construct is dispatched only for an asterisk. */
    if (code !== codes.asterisk) return nok(code);
    marker = code;
    effects.enter("attentionSequence");
    return inside(code);
  }

  function inside(code: number | null): State | undefined {
    if (code === marker) {
      effects.consume(code);
      return inside;
    }

    const token = effects.exit("attentionSequence");
    const after = classifyCharacter(code);
    const commonMarkOpen =
      !after ||
      (after === constants.characterGroupPunctuation && Boolean(before)) ||
      attentionMarkers.includes(code);
    const commonMarkClose =
      !before ||
      (before === constants.characterGroupPunctuation && Boolean(after)) ||
      attentionMarkers.includes(previous);
    const markerCount = token.end.offset - token.start.offset;
    const cjkStrongOpen = markerCount >= 2 && isCjkCharacter(previous) && unicodePunctuation(code);
    const open = commonMarkOpen || cjkStrongOpen;
    const cjkStrongClose = markerCount >= 2 && unicodePunctuation(previous) && isCjkCharacter(code);
    const close = commonMarkClose || cjkStrongClose;

    token._open = open;
    token._close = close;
    return ok(code);
  }
};

const cjkFriendlyAttention: Construct = {
  name: "cjkFriendlyAttention",
  resolveAll: attention.resolveAll,
  tokenize: tokenizeCjkFriendlyAttention,
};

const cjkFriendlyStrongExtension: Extension = {
  text: { [codes.asterisk]: cjkFriendlyAttention },
};

/**
 * Extend CommonMark asterisk strong emphasis for punctuation-delimited CJK
 * prose, as a micromark syntax extension for `fromMarkdown`.
 */
export function cjkFriendlyStrong(): Extension {
  return cjkFriendlyStrongExtension;
}
