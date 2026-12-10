import { FileCode2, FileText } from "lucide-react";
import { Icon } from "../icon";
import "./file-reference.css";

export type FileReferenceChange = "added" | "modified" | "deleted";

export interface FileReferenceProps {
  /** 文件路径（如 `src/components/Citation.tsx` 或 `定价方案.md`）。 */
  path: string;
  /** 行号（单行或起止范围）。 */
  line?: number;
  endLine?: number;
  /** 非代码文档的位置描述（如 `第 3.2 条`），有 `line` 时忽略。 */
  section?: string;
  /** 可选变更符号：`added` 显示 `+`，`modified` 显示 `~`，`deleted` 显示 `-`。 */
  change?: FileReferenceChange;
  /** 是否只显示文件名与上一级目录，默认 true（完整路径放 `title`）。 */
  compact?: boolean;
  /** 设为链接地址时渲染为 `<a>`。 */
  href?: string;
  /** 点击跳转回调（与 `href` 二选一；都不传则渲染为静态只读芯片）。 */
  onClick?: () => void;
  className?: string;
}

const CODE_EXT = /\.(tsx?|jsx?|mjs|cjs|css|scss|html|json|yml|yaml|py|go|rs|sh|sql|toml)$/i;
const CHANGE_MARK: Record<FileReferenceChange, string> = {
  added: "+",
  modified: "~",
  deleted: "-",
};
const CHANGE_LABEL: Record<FileReferenceChange, string> = {
  added: "新增",
  modified: "已修改",
  deleted: "已删除",
};

/** 将路径拆为可选前缀目录与文件名，避免超长路径撑破行内排版。 */
export function formatReferencePath(
  rawPath: string,
  compact: boolean,
): { dir: string; name: string } {
  let normalized = rawPath.replace(/\\/g, "/");
  while (normalized.endsWith("/")) normalized = normalized.slice(0, -1);
  const parts = normalized.split("/").filter(Boolean);
  if (parts.length <= 1) return { dir: "", name: normalized };
  const name = parts[parts.length - 1] ?? normalized;
  if (!compact || parts.length <= 2) {
    return { dir: `${parts.slice(0, -1).join("/")}/`, name };
  }
  const parent = parts[parts.length - 2] ?? "";
  return { dir: `…/${parent}/`, name };
}

/** 格式化行号或章节位置后缀。 */
export function formatReferenceLocation(
  line?: number,
  endLine?: number,
  section?: string,
): string | null {
  if (typeof line === "number" && line > 0) {
    if (typeof endLine === "number" && endLine > line) return `:${line}-${endLine}`;
    return `:${line}`;
  }
  return section?.trim() ? `· ${section.trim()}` : null;
}

/**
 * FileReference：行内文件与行号引用芯片。
 * 嵌入消息正文、评审意见或工具输出里，点击跳转到对应文件或锚点；无边框浅底，自动截断过长目录。
 */
export function FileReference({
  path,
  line,
  endLine,
  section,
  change,
  compact = true,
  href,
  onClick,
  className,
}: FileReferenceProps) {
  const { dir, name } = formatReferencePath(path, compact);
  const loc = formatReferenceLocation(line, endLine, section);
  const isCode = CODE_EXT.test(name);
  const fullTitle = loc ? `${path}${loc.startsWith(":") ? loc : ` ${loc}`}` : path;

  const content = (
    <>
      <Icon icon={isCode ? FileCode2 : FileText} size={16} className="band-fref-icon" />
      <span className="band-fref-path">
        {dir && <span className="band-fref-dir">{dir}</span>}
        <span className="band-fref-name">{name}</span>
      </span>
      {loc && <span className="band-fref-loc">{loc}</span>}
      {change && (
        <span
          className="band-fref-mark"
          data-change={change}
          aria-label={CHANGE_LABEL[change]}
        >
          {CHANGE_MARK[change]}
        </span>
      )}
    </>
  );

  const interactive = Boolean(onClick || href);
  const cls = `band-fref${interactive ? " band-fref-interactive" : ""}${className ? ` ${className}` : ""}`;

  if (onClick) {
    return (
      <button type="button" className={cls} title={fullTitle} onClick={onClick}>
        {content}
      </button>
    );
  }
  if (href) {
    return (
      <a className={cls} href={href} title={fullTitle}>
        {content}
      </a>
    );
  }
  return (
    <span className={cls} title={fullTitle}>
      {content}
    </span>
  );
}
