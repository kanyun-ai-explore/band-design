/** 行内差异片段：保留 / 删除 / 新增。 */
export interface DiffToken {
  kind: "same" | "del" | "add";
  text: string;
}

/**
 * 中英文混合分词：
 * - 中文/CJK 字符按单字切分（便于散文词句级精准高亮）
 * - 英文/数字连续串按整词切分
 * - 空白与标点独立保留，避免吞掉排版空格
 */
function tokenize(text: string): string[] {
  if (!text) return [];
  return text.match(/[\u4e00-\u9fff\u3400-\u4dbf]|[A-Za-z0-9_]+|\s+|[^\s]/g) ?? [];
}

function mergeAdjacent(tokens: DiffToken[]): DiffToken[] {
  const out: DiffToken[] = [];
  for (const t of tokens) {
    if (!t.text) continue;
    const prev = out[out.length - 1];
    if (prev && prev.kind === t.kind) {
      prev.text += t.text;
    } else {
      out.push({ ...t });
    }
  }
  return out;
}

/**
 * 纯函数行内差异计算（LCS）：面向文档/文案/脚本段落，零外部依赖。
 * 超过保护上限（单边 600 token）时退化为整段删+增，保证渲染不卡顿。
 */
export function diffText(before: string, after: string): DiffToken[] {
  if (before === after) return before ? [{ kind: "same", text: before }] : [];
  if (!before) return [{ kind: "add", text: after }];
  if (!after) return [{ kind: "del", text: before }];

  const a = tokenize(before);
  const b = tokenize(after);

  // 先裁掉相同前后缀，缩小 DP 矩阵
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }

  const prefix = a.slice(0, start).join("");
  const suffix = a.slice(endA).join("");
  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);

  const tokens: DiffToken[] = [];
  if (prefix) tokens.push({ kind: "same", text: prefix });

  if (midA.length === 0) {
    tokens.push({ kind: "add", text: midB.join("") });
  } else if (midB.length === 0) {
    tokens.push({ kind: "del", text: midA.join("") });
  } else if (midA.length * midB.length > 160_000) {
    tokens.push({ kind: "del", text: midA.join("") });
    tokens.push({ kind: "add", text: midB.join("") });
  } else {
    const m = midA.length;
    const n = midB.length;
    const dp: Uint16Array[] = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      const row = dp[i]!;
      const next = dp[i + 1]!;
      for (let j = n - 1; j >= 0; j--) {
        row[j] = midA[i] === midB[j] ? next[j + 1]! + 1 : Math.max(next[j]!, row[j + 1]!);
      }
    }
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (midA[i] === midB[j]) {
        tokens.push({ kind: "same", text: midA[i]! });
        i++;
        j++;
      } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
        tokens.push({ kind: "del", text: midA[i]! });
        i++;
      } else {
        tokens.push({ kind: "add", text: midB[j]! });
        j++;
      }
    }
    while (i < m) tokens.push({ kind: "del", text: midA[i++]! });
    while (j < n) tokens.push({ kind: "add", text: midB[j++]! });
  }

  if (suffix) tokens.push({ kind: "same", text: suffix });
  return mergeAdjacent(tokens);
}
