/**
 * Tree：层级节点树（文件目录、模块结构、分节资源树）。
 * 行为（单 Tab 停点、上下左右方向键、Home / End、类型前缀搜索、展开与选中语义）由 `@ui-sdk/react/tree` 提供；
 * 样式与对外 props 遵循 Band Design，ui-sdk 类型不透出到公开 API。
 */
import {
  Tree as UiTree,
  TreeGroup as UiTreeGroup,
  TreeItem as UiTreeItem,
  TreeItemIndicator as UiTreeItemIndicator,
  TreeItemLabel as UiTreeItemLabel,
} from "@ui-sdk/react/tree";
import { ChevronRight } from "lucide-react";
import { type ReactNode, useMemo } from "react";
import { FileIcon } from "../file-icon/FileIcon";
import { Icon } from "../icon";
import "./tree.css";

export interface TreeNode {
  /** 节点唯一标识。 */
  id: string;
  /** 节点名称。 */
  label: string;
  /** 可选自定义图标（传入时覆盖内置文件图标）。 */
  icon?: ReactNode;
  /** 右侧弱化附注（如文件大小、条数、变更标记）。 */
  meta?: string;
  /** 子节点；有子节点时可展开收起。 */
  children?: readonly TreeNode[];
  /** 是否禁用该节点。 */
  disabled?: boolean;
}

export interface TreeProps {
  /** 树节点列表。 */
  nodes: readonly TreeNode[];
  /** 当前选中的节点 id。 */
  selectedId?: string;
  /** 点击或回车选中节点时回调。 */
  onSelect?: (node: TreeNode) => void;
  /** 非受控模式下默认展开的节点 id 列表。 */
  defaultExpandedIds?: readonly string[];
  /** 受控模式下当前展开的节点 id 列表。 */
  expandedIds?: readonly string[];
  /** 展开状态变化时回调。 */
  onExpandedIdsChange?: (ids: string[]) => void;
  /** 是否按节点名称自动匹配 `FileIcon`（目录节点自动显示文件夹图标），默认 false。 */
  showFileIcon?: boolean;
  /** 整棵树的读屏名称，默认「结构树」。 */
  ariaLabel?: string;
  className?: string;
}

function indexNodes(nodes: readonly TreeNode[], out: Map<string, TreeNode>): void {
  for (const n of nodes) {
    out.set(n.id, n);
    if (n.children) indexNodes(n.children, out);
  }
}

/**
 * 层级节点树：基于 `@ui-sdk/react/tree`，无外框、无行间分隔线；展开态通过左侧细线标明层级。
 */
export function Tree({
  nodes,
  selectedId,
  onSelect,
  defaultExpandedIds,
  expandedIds,
  onExpandedIdsChange,
  showFileIcon = false,
  ariaLabel = "结构树",
  className,
}: TreeProps) {
  const nodeMap = useMemo(() => {
    const map = new Map<string, TreeNode>();
    indexNodes(nodes, map);
    return map;
  }, [nodes]);

  const renderNodes = (list: readonly TreeNode[]): ReactNode =>
    list.map((node) => {
      const hasChildren = Boolean(node.children && node.children.length > 0);
      const iconNode =
        node.icon ??
        (showFileIcon ? (
          <FileIcon
            name={hasChildren ? `${node.label}/` : node.label}
            kind={hasChildren ? "folder" : undefined}
            size={16}
          />
        ) : null);

      return (
        <UiTreeItem
          key={node.id}
          value={node.id}
          disabled={node.disabled}
          className="band-tree-item"
        >
          <UiTreeItemLabel className="band-tree-row">
            {hasChildren ? (
              <UiTreeItemIndicator className="band-tree-chev">
                <Icon icon={ChevronRight} size={16} />
              </UiTreeItemIndicator>
            ) : (
              <span className="band-tree-chev" aria-hidden="true" />
            )}
            <span className="band-tree-icon" aria-hidden="true">
              {iconNode}
            </span>
            <span className="band-tree-label">{node.label}</span>
            {node.meta && <span className="band-tree-meta">{node.meta}</span>}
          </UiTreeItemLabel>
          {hasChildren && node.children && (
            <UiTreeGroup className="band-tree-group">{renderNodes(node.children)}</UiTreeGroup>
          )}
        </UiTreeItem>
      );
    });

  return (
    <UiTree
      aria-label={ariaLabel}
      className={className ? `band-tree ${className}` : "band-tree"}
      expandOnPress
      value={selectedId !== undefined ? selectedId : undefined}
      onValueChange={(next) => {
        if (typeof next === "string") {
          const found = nodeMap.get(next);
          if (found) onSelect?.(found);
        }
      }}
      defaultExpanded={defaultExpandedIds ? [...defaultExpandedIds] : undefined}
      expanded={expandedIds ? [...expandedIds] : undefined}
      onExpandedChange={(next) => onExpandedIdsChange?.(next)}
    >
      {renderNodes(nodes)}
    </UiTree>
  );
}
