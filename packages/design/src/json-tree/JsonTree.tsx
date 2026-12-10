import { ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { CopyButton } from "../copy-button/CopyButton";
import { Icon } from "../icon";
import "./json-tree.css";

export interface JsonTreeProps {
  /** 要展示的 JSON 兼容数据。 */
  data: unknown;
  /** 可选标题（如 `请求参数`、`响应体`）。 */
  title?: string;
  /** 默认展开的最大层级（从 0 开始，默认 1 表示展开根节点与第一层）。 */
  defaultExpandDepth?: number;
  /** 是否显示右上角一键复制完整 JSON 按钮，默认 true。 */
  copyable?: boolean;
  className?: string;
}

function isBranch(value: unknown): value is Record<string, unknown> | unknown[] {
  return typeof value === "object" && value !== null;
}

function formatLeaf(value: unknown): { text: string; type: string } {
  if (value === null) return { text: "null", type: "null" };
  if (value === undefined) return { text: "undefined", type: "null" };
  if (typeof value === "string") return { text: JSON.stringify(value), type: "string" };
  if (typeof value === "number") return { text: String(value), type: "number" };
  if (typeof value === "boolean") return { text: String(value), type: "boolean" };
  return { text: String(value), type: "null" };
}

function BranchNode({
  name,
  value,
  depth,
  defaultExpandDepth,
}: {
  name?: string;
  value: unknown;
  depth: number;
  defaultExpandDepth: number;
}) {
  const [open, setOpen] = useState(depth < defaultExpandDepth);

  if (!isBranch(value)) {
    const leaf = formatLeaf(value);
    return (
      <div className="band-jtree-node">
        <div className="band-jtree-row">
          <span className="band-jtree-leaf-pad" aria-hidden="true" />
          {name !== undefined && (
            <>
              <span className="band-jtree-key">{name}</span>
              <span className="band-jtree-punct">: </span>
            </>
          )}
          <span className="band-jtree-val" data-type={leaf.type}>
            {leaf.text}
          </span>
        </div>
      </div>
    );
  }

  const isArr = Array.isArray(value);
  const entries: Array<[string, unknown]> = isArr
    ? value.map((v, i) => [String(i), v])
    : Object.entries(value);
  const openBrace = isArr ? "[" : "{";
  const closeBrace = isArr ? "]" : "}";
  const countLabel = isArr ? `${entries.length} 项` : `${entries.length} 个字段`;

  return (
    <div className="band-jtree-node">
      <button
        type="button"
        className="band-jtree-row band-jtree-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="band-jtree-chev" aria-hidden="true">
          <Icon icon={ChevronRight} size={16} />
        </span>
        {name !== undefined && (
          <>
            <span className="band-jtree-key">{name}</span>
            <span className="band-jtree-punct">: </span>
          </>
        )}
        <span className="band-jtree-punct">{openBrace}</span>
        {!open && (
          <>
            <span className="band-jtree-summary">{countLabel}</span>
            <span className="band-jtree-punct">{closeBrace}</span>
          </>
        )}
      </button>

      {open && (
        <>
          <div className="band-jtree-children">
            {entries.map(([k, v]) => (
              <BranchNode
                key={k}
                name={k}
                value={v}
                depth={depth + 1}
                defaultExpandDepth={defaultExpandDepth}
              />
            ))}
          </div>
          <div className="band-jtree-row">
            <span className="band-jtree-leaf-pad" aria-hidden="true" />
            <span className="band-jtree-punct">{closeBrace}</span>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * JsonTree：可折叠结构化数据树。
 * 适合在工具入参、接口响应或配置查看器中分层展开 JSON 数据；单层 `--sunk` 代码面、纯文本节点渲染、内置复制按钮。
 */
export function JsonTree({
  data,
  title,
  defaultExpandDepth = 1,
  copyable = true,
  className,
}: JsonTreeProps) {
  const serialized = useMemo(() => {
    try {
      return JSON.stringify(data, null, 2) ?? String(data);
    } catch {
      return String(data);
    }
  }, [data]);

  return (
    <div className={`band-jtree${className ? ` ${className}` : ""}`}>
      {(title || copyable) && (
        <div className="band-jtree-head">
          {title && <span className="band-jtree-title">{title}</span>}
          {copyable && (
            <div className="band-jtree-tools">
              <CopyButton value={serialized} label="复制" />
            </div>
          )}
        </div>
      )}
      <div className="band-jtree-body">
        <BranchNode value={data} depth={0} defaultExpandDepth={defaultExpandDepth} />
      </div>
    </div>
  );
}
