/**
 * ToolCall：折叠式单次工具调用行。
 * 展开收起与 `aria-expanded` / `aria-controls` 语义由 `@ui-sdk/react/collapsible` 提供；
 * 遵循 Band Design shape.md 与 glyphs.md：透明行 + 行尾原生 `<Glyph>` + 左侧缩进竖线。
 */
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/react/collapsible";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Icon } from "../icon";
import { Glyph, type GlyphKind } from "../ui";
import "./tool-call.css";

export type ToolCallStatus = "running" | "done" | "error";

export interface ToolCallProps {
  /** 工具名称（如 `read_file`、`search_code`、`fetch_doc`）。 */
  name: string;
  /** 单行入参摘要（收起时可见，如 `src/registry.ts`）。 */
  summary?: string;
  /** 执行状态：`running` 运行中、`done` 已完成、`error` 失败。 */
  status?: ToolCallStatus;
  /** 耗时文案（如 `84ms`、`1.8s`）。 */
  duration?: string;
  /** 展开后的结构化入参（字符串或对象，对象自动格式化为缩进 JSON）。 */
  input?: string | Record<string, unknown>;
  /** 展开后的返回内容（纯文本或自定义节点）。 */
  output?: ReactNode;
  /** 失败时的错误信息。 */
  error?: string;
  /** 受控展开态。 */
  open?: boolean;
  /** 非受控默认展开态，默认 false。 */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

const STATUS_GLYPH: Record<ToolCallStatus, GlyphKind> = {
  running: "working",
  done: "seen",
  error: "failed",
};

const STATUS_WORD: Record<ToolCallStatus, string> = {
  running: "运行中",
  done: "已完成",
  error: "失败",
};

function formatPayload(value: string | Record<string, unknown>): string {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

/**
 * ToolCall：折叠式单次工具调用行（基于 `@ui-sdk/react/collapsible`）。
 */
export function ToolCall({
  name,
  summary,
  status = "done",
  duration,
  input,
  output,
  error,
  open,
  defaultOpen = false,
  onOpenChange,
  className,
}: ToolCallProps) {
  const hasBody = input !== undefined || output !== undefined || Boolean(error);
  const metaText = duration ? `${STATUS_WORD[status]} · ${duration}` : STATUS_WORD[status];

  const headContent = (
    <>
      {hasBody ? (
        <Icon icon={ChevronRight} size={16} className="band-tcall-chev" />
      ) : (
        <span className="band-tcall-chev-spacer" aria-hidden="true" />
      )}
      <span className="band-tcall-name">{name}</span>
      <span className="band-tcall-summary">{summary ?? ""}</span>
      <span className="band-tcall-meta">{metaText}</span>
      <span className="band-tcall-glyph">
        <Glyph kind={STATUS_GLYPH[status]} />
      </span>
    </>
  );

  if (!hasBody) {
    return (
      <div
        className={`band-tcall${className ? ` ${className}` : ""}`}
        data-status={status}
      >
        <div className="band-tcall-head" data-static="">
          {headContent}
        </div>
      </div>
    );
  }

  return (
    <Collapsible
      open={open}
      defaultOpen={open === undefined ? defaultOpen : undefined}
      onOpenChange={(next) => onOpenChange?.(next)}
      className={`band-tcall${className ? ` ${className}` : ""}`}
      data-status={status}
    >
      <CollapsibleTrigger className="band-tcall-head">{headContent}</CollapsibleTrigger>
      <CollapsiblePanel>
        <div className="band-tcall-body">
          {input !== undefined && (
            <div className="band-tcall-section">
              <span className="band-tcall-label">入参</span>
              <pre className="band-tcall-pre">{formatPayload(input)}</pre>
            </div>
          )}
          {error && (
            <div className="band-tcall-section">
              <span className="band-tcall-label">错误</span>
              <p className="band-tcall-error" role="alert">
                {error}
              </p>
            </div>
          )}
          {output !== undefined && (
            <div className="band-tcall-section">
              <span className="band-tcall-label">返回</span>
              {typeof output === "string" ? (
                <pre className="band-tcall-pre">{output}</pre>
              ) : (
                output
              )}
            </div>
          )}
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
}
