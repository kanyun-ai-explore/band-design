import { useState } from "react";
import { CopyButton } from "../copy-button/CopyButton";
import "./code-block.css";

export interface CodeBlockProps {
  /** 代码正文（纯文本渲染，不拼接 HTML）。 */
  code: string;
  /** 文件名或片段标题（如 `src/auth.ts`）。 */
  filename?: string;
  /** 语言标识（如 `ts`、`json`、`bash`）。 */
  language?: string;
  /** 是否显示行号，默认 false。 */
  lineNumbers?: boolean;
  /** 起始行号（默认 1，配合片段截取使用）。 */
  startLine?: number;
  /** 需要高亮的绝对行号列表（如错误定位行）。 */
  highlightLines?: readonly number[];
  /** 超过多少行后默认折叠（传 0 或省略表示不折叠）。 */
  collapseAfter?: number;
  /** 是否显示复制按钮，默认 true。 */
  copyable?: boolean;
  className?: string;
}

/**
 * CodeBlock：只读代码展示块。
 * 支持文件名与语言头、可选行号、定位行高亮、长片段折叠与一键复制；纯文本行渲染，无边框轻面。
 */
export function CodeBlock({
  code,
  filename,
  language,
  lineNumbers = false,
  startLine = 1,
  highlightLines,
  collapseAfter = 0,
  copyable = true,
  className,
}: CodeBlockProps) {
  const [expanded, setExpanded] = useState(false);
  const allLines = code.replace(/\r\n/g, "\n").split("\n");
  const canCollapse = collapseAfter > 0 && allLines.length > collapseAfter;
  const visibleLines = canCollapse && !expanded ? allLines.slice(0, collapseAfter) : allLines;
  const hits = new Set(highlightLines ?? []);
  const showHead = Boolean(filename || language || copyable);

  return (
    <div className={`band-code${className ? ` ${className}` : ""}`}>
      {showHead && (
        <div className="band-code-head">
          {filename && <span className="band-code-title">{filename}</span>}
          {language && <span className="band-code-lang">{language}</span>}
          {copyable && (
            <div className="band-code-tools">
              <CopyButton value={code} label="复制" />
            </div>
          )}
        </div>
      )}

      <div className="band-code-scroll">
        <pre className="band-code-pre">
          <code>
            {visibleLines.map((line, i) => {
              const num = startLine + i;
              const hit = hits.has(num);
              return (
                <span
                  key={num}
                  className="band-code-line"
                  data-numbered={lineNumbers ? "" : undefined}
                  data-hit={hit ? "" : undefined}
                >
                  {lineNumbers && (
                    <span className="band-code-ln" aria-hidden="true">
                      {num}
                    </span>
                  )}
                  <span className="band-code-txt">{line.length > 0 ? line : " "}</span>
                </span>
              );
            })}
          </code>
        </pre>
      </div>

      {canCollapse && (
        <div className="band-code-more">
          <button
            type="button"
            className="btn sm ghost"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "收起代码" : `展开其余 ${allLines.length - collapseAfter} 行`}
          </button>
        </div>
      )}
    </div>
  );
}
