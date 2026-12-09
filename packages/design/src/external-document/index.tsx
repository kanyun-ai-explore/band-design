import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerHandle,
  DrawerTitle,
} from "@ui-sdk/react/drawer";
import { ChevronRight, FileText, Folder, X, createLucideIcon } from "lucide-react";
import { type ReactNode, useId, useMemo } from "react";
import { Icon } from "../icon";
import { Dialog } from "../overlays";
import { ErrorNote, Glyph } from "../ui";
import "../model-config/model-config.css";
import "./external-document.css";

export interface ExternalDocumentDialogProps {
  title: string;
  narrow: boolean;
  onClose(): void;
  children: ReactNode;
  actions?: ReactNode;
  closeLabel?: string;
}

/** 桌面用对话框，窄屏用与模型配置相同的底部抽屉。切步只替换内容。 */
export function ExternalDocumentDialog({
  title,
  narrow,
  onClose,
  children,
  actions,
  closeLabel,
}: ExternalDocumentDialogProps) {
  const onOpenChange = (open: boolean) => {
    if (!open) onClose();
  };
  if (!narrow)
    return (
      <Dialog
        open
        title={title}
        onOpenChange={onOpenChange}
        actions={actions}
        {...(closeLabel ? { closeLabel } : {})}
      >
        <div className="band-extdoc-content">{children}</div>
      </Dialog>
    );
  return (
    <Drawer open onOpenChange={onOpenChange} snapPoints={[0.8, 1]}>
      <DrawerBackdrop className="band-mc-scrim" />
      <DrawerContent
        className="band-mc-sheet band-extdoc-sheet"
        data-band-modal=""
        initialFocus="content"
      >
        <DrawerHandle className="band-mc-grab" aria-label="调整高度" />
        <header className="band-mc-sheet-h">
          <DrawerTitle className="band-mc-sheet-t">{title}</DrawerTitle>
          <DrawerClose className="iconbtn md" aria-label="关闭">
            <Icon icon={X} />
          </DrawerClose>
        </header>
        <div className="band-mc-sheet-b band-extdoc-content">{children}</div>
        {actions && <div className="band-extdoc-sheet-foot">{actions}</div>}
      </DrawerContent>
    </Drawer>
  );
}

/** 图像字节由部署宿主提供。通用图标沿用 Band Design 的尺寸与语义。 */
export function ExternalDocumentLogo({ src, size }: { src?: string; size?: 16 | 20 | 24 }) {
  const icon = useMemo(
    () =>
      src?.startsWith("data:image/png;base64,")
        ? createLucideIcon("ExternalDocumentLogo", [
            ["image", { href: src, width: 24, height: 24, key: "logo" }],
          ])
        : FileText,
    [src],
  );
  return <Icon icon={icon} size={size} />;
}

export type ExternalDirectoryEntry = { path: string; name: string; type: "dir" | "file" };

export function ExternalDocumentProgress({ children }: { children?: ReactNode }) {
  return (
    <output className="band-extdoc-progress">
      <Glyph kind="working" />
      {children}
    </output>
  );
}

/** 工作区可由平台在上方放一项。文件在发布时仅供辨认同名，导入时可选。 */
export function ExternalLocationPicker({
  spaces,
  spaceId,
  directory,
  entries,
  error,
  disabled,
  filePath,
  onSpace,
  onDirectory,
  onFile,
  onRetry,
}: {
  spaces: readonly { id: string; name: string }[];
  spaceId: string;
  directory: string;
  entries: readonly ExternalDirectoryEntry[] | undefined;
  error?: string | undefined;
  disabled?: boolean | undefined;
  filePath?: string | undefined;
  onSpace(id: string): void;
  onDirectory(path: string): void;
  onFile?(path: string): void;
  onRetry?(): void;
}) {
  const id = useId();
  const space = spaces.find((item) => item.id === spaceId);
  const parts = directory ? directory.split("/") : [];
  const sorted = [...(entries ?? [])].sort(
    (a, b) => Number(a.type === "file") - Number(b.type === "file") || a.name.localeCompare(b.name),
  );
  return (
    <>
      <label className="band-extdoc-field" htmlFor={id}>
        空间
        <select
          id={id}
          className="field"
          value={spaceId}
          disabled={disabled}
          onChange={(e) => onSpace(e.target.value)}
        >
          <option value="">选择空间</option>
          {spaces.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      {space && (
        <section className="band-extdoc-field" aria-label="目录">
          <strong>目录</strong>
          <div className="band-extdoc-directory">
            <nav className="band-extdoc-crumbs" aria-label="目录路径">
              {[space.name, ...parts].map((name, i) => {
                const path = parts.slice(0, i).join("/");
                return (
                  <span key={path}>
                    {i > 0 && <Icon icon={ChevronRight} />}
                    {i === parts.length ? (
                      <span aria-current="location">{name}</span>
                    ) : (
                      <button
                        type="button"
                        className="btn ghost sm"
                        disabled={disabled}
                        onClick={() => onDirectory(path)}
                      >
                        {name}
                      </button>
                    )}
                  </span>
                );
              })}
            </nav>
            {error ? (
              <ErrorNote {...(onRetry ? { retry: onRetry } : {})}>{error}</ErrorNote>
            ) : entries === undefined ? (
              <ExternalDocumentProgress>正在读取目录…</ExternalDocumentProgress>
            ) : sorted.length === 0 ? (
              <p>{onFile ? "这个目录没有文件。" : "这个目录是空的，可以直接写在这里。"}</p>
            ) : (
              <ul className="band-extdoc-entries">
                {sorted.map((entry) => (
                  <li key={entry.path}>
                    {entry.type === "dir" || onFile ? (
                      <button
                        type="button"
                        className="btn ghost"
                        disabled={disabled}
                        aria-pressed={entry.type === "file" ? filePath === entry.path : undefined}
                        onClick={() =>
                          entry.type === "dir" ? onDirectory(entry.path) : onFile?.(entry.path)
                        }
                      >
                        <Icon icon={entry.type === "dir" ? Folder : FileText} />
                        <span>{entry.name}</span>
                        {entry.type === "dir" && <Icon icon={ChevronRight} />}
                      </button>
                    ) : (
                      <span>
                        <Icon icon={FileText} />
                        {entry.name}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {onFile ? (
            <small>一次选一个文件。</small>
          ) : (
            <small>写到当前打开的目录。点文件夹进入，点上面的路径退回。</small>
          )}
        </section>
      )}
    </>
  );
}

export function ExternalDocumentDetails({
  rows,
}: { rows: readonly { label: string; value: ReactNode }[] }) {
  return (
    <dl className="band-extdoc-details">
      {rows.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
