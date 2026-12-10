import {
  File,
  FileArchive,
  FileAudio,
  FileCode2,
  FileImage,
  FileJson,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
  type LucideIcon,
} from "lucide-react";
import { Icon } from "../icon";
import "./file-icon.css";

export type FileIconKind =
  | "folder"
  | "code"
  | "json"
  | "doc"
  | "table"
  | "image"
  | "audio"
  | "video"
  | "archive"
  | "file";

export interface FileIconProps {
  /** 文件名或路径（按扩展名自动识别类型，例如 `report.csv`、`App.tsx`）。 */
  name?: string;
  /** 显式指定类型（优先级高于扩展名推断）。 */
  kind?: FileIconKind;
  /** 图标尺寸，遵循 Band 图标档位（16 / 20 / 24）。 */
  size?: 16 | 20 | 24;
  /** 是否垫一层浅灰底托盘（`--fill` + `--r-sm`）。 */
  tile?: boolean;
  className?: string;
}

const EXT_MAP: Record<string, FileIconKind> = {
  ts: "code",
  tsx: "code",
  js: "code",
  jsx: "code",
  mjs: "code",
  cjs: "code",
  css: "code",
  scss: "code",
  html: "code",
  py: "code",
  go: "code",
  rs: "code",
  sh: "code",
  sql: "code",
  json: "json",
  yaml: "json",
  yml: "json",
  toml: "json",
  md: "doc",
  mdx: "doc",
  txt: "doc",
  pdf: "doc",
  doc: "doc",
  docx: "doc",
  csv: "table",
  tsv: "table",
  xls: "table",
  xlsx: "table",
  png: "image",
  jpg: "image",
  jpeg: "image",
  webp: "image",
  gif: "image",
  svg: "image",
  mp3: "audio",
  wav: "audio",
  flac: "audio",
  m4a: "audio",
  mp4: "video",
  mov: "video",
  webm: "video",
  zip: "archive",
  tar: "archive",
  gz: "archive",
  tgz: "archive",
};

const KIND_ICON: Record<FileIconKind, LucideIcon> = {
  folder: Folder,
  code: FileCode2,
  json: FileJson,
  doc: FileText,
  table: FileSpreadsheet,
  image: FileImage,
  audio: FileAudio,
  video: FileVideo,
  archive: FileArchive,
  file: File,
};

/** 按文件名扩展名推断文件类型（线性查找，无回溯正则）。 */
export function resolveFileIconKind(name?: string): FileIconKind {
  if (!name) return "file";
  const trimmed = name.trim();
  if (trimmed.endsWith("/")) return "folder";
  const slash = Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\"));
  const base = slash >= 0 ? trimmed.slice(slash + 1) : trimmed;
  const dot = base.lastIndexOf(".");
  if (dot <= 0 || dot === base.length - 1) return "file";
  const ext = base.slice(dot + 1).toLowerCase();
  return EXT_MAP[ext] ?? "file";
}

/**
 * FileIcon：统一文件类型图标。
 * 根据文件名扩展名或显式 `kind` 映射到 Band 线性图标，确保列表、树、附件与卡片中的文件语义一致。
 */
export function FileIcon({
  name,
  kind,
  size = 16,
  tile = false,
  className,
}: FileIconProps) {
  const resolved = kind ?? resolveFileIconKind(name);
  return (
    <span
      className={`band-ficon${className ? ` ${className}` : ""}`}
      data-kind={resolved}
      data-tile={tile ? "" : undefined}
      data-size={String(size)}
      aria-hidden="true"
    >
      <Icon icon={KIND_ICON[resolved]} size={size} />
    </span>
  );
}
