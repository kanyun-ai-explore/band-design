/**
 * 缺省附件限额与分类：输入框组件内置的默认口径，调用方仍可通过 `limits` 属性覆盖。
 */

/** 附件的大类。 */
export const ATTACHMENT_KINDS = ["image", "document", "code", "notebook", "other"] as const;
export type AttachmentKind = (typeof ATTACHMENT_KINDS)[number];

/**
 * 缺省附件限额（十进制字节）。单个文件套哪个上限由 {@link attachmentLimitFor} 挑；`maxImageBytes` 是浏览器压缩后的上限
 * （JPEG、PNG、WebP 超过它先压缩，压完还超才拒），`maxTotalBytes` 是一条消息里附件的合计。引用与「粘贴的文本」也算在
 * `maxPerMessage` 里，不计入合计。
 */
export const ATTACHMENT_LIMITS: {
  readonly maxPerMessage: 20;
  readonly maxImageBytes: number;
  readonly maxFileBytes: number;
  readonly maxTotalBytes: number;
} = {
  maxPerMessage: 20,
  maxImageBytes: 5_000_000,
  maxFileBytes: 1_000_000_000,
  maxTotalBytes: 2_000_000_000,
};

/** 经中转上传的默认上限（20 MB）；超过它通常走分片直传。 */
export const RELAY_UPLOAD_MAX_BYTES = 20_000_000;

/** 宿主实际收的附件上限（形状同 {@link ATTACHMENT_LIMITS}）。 */
export interface AttachmentLimits {
  readonly maxPerMessage: number;
  readonly maxImageBytes: number;
  readonly maxFileBytes: number;
  readonly maxTotalBytes: number;
}

/** 浏览器压缩图片前读得进来的最大原图：再大的 JPEG、PNG、WebP 不解码，直接按「太大压缩不了」拒。 */
export const IMAGE_COMPRESS_INPUT_MAX_BYTES = 20_000_000;

/** 引用里内联文本（「粘贴的文本」）最多多少字；再长要作为文件上传。 */
export const MESSAGE_REF_TEXT_MAX = 200_000;

const CODE_EXT =
  /\.(ts|tsx|js|jsx|mjs|cjs|vue|py|go|rs|java|kt|swift|rb|php|c|h|cc|cpp|cs|sh|sql|json|ya?ml|toml|css|scss|less|html|xml)$/i;
const DOCUMENT_EXT = /\.(pdf|docx?|xlsx?|pptx?|md|txt|csv|rtf)$/i;

/** 按文件名与 MIME 归类附件。 */
export function attachmentKind(name: string, mime: string): AttachmentKind {
  if (mime.startsWith("image/")) return "image";
  if (/\.ipynb$/i.test(name)) return "notebook";
  if (CODE_EXT.test(name)) return "code";
  if (mime === "application/pdf" || mime.startsWith("text/") || DOCUMENT_EXT.test(name)) {
    return "document";
  }
  return "other";
}

/**
 * 浏览器先压缩再上传的图片 MIME：canvas 能可靠解码并重新编码的三种，压缩输出一律 JPEG。
 * 其余图片（GIF、SVG、HEIC、TIFF、AVIF 等）按普通文件上限原样处理。
 */
export const COMPRESSIBLE_IMAGE_MIMES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

/** 一个附件套的上限（{@link attachmentLimitFor} 的结果）。 */
export interface AttachmentLimit {
  /** `image`：套 `maxImageBytes`（压缩后）；`file`：套 `maxFileBytes`。 */
  readonly limit: "image" | "file";
  readonly maxBytes: number;
  /** 超过 `maxBytes` 时浏览器先压缩再核。 */
  readonly compress: boolean;
}

/** MIME 去掉参数、转小写（`Image/PNG; x=1` → `image/png`）。 */
function bareMime(mime: string): string {
  return (mime.split(";")[0] ?? "").trim().toLowerCase();
}

/** 一个附件套哪个上限：只看 MIME，可压缩图片套图片上限，其余套普通文件上限。 */
export function attachmentLimitFor(file: { readonly mime: string }): AttachmentLimit {
  return COMPRESSIBLE_IMAGE_MIMES.includes(bareMime(file.mime))
    ? { limit: "image", maxBytes: ATTACHMENT_LIMITS.maxImageBytes, compress: true }
    : { limit: "file", maxBytes: ATTACHMENT_LIMITS.maxFileBytes, compress: false };
}

/** 字节数写成十进制的人话：`512 B`、`1.5 KB`、`5 MB`、`20.97 MB`、`1 GB`。 */
export function formatByteSize(n: number): string {
  const tiers: [number, string][] = [
    [1e9, "GB"],
    [1e6, "MB"],
    [1e3, "KB"],
  ];
  for (const [unit, label] of tiers)
    if (n >= unit) return `${Number((n / unit).toFixed(2))} ${label}`;
  return `${n} B`;
}

/** 一条消息里附件合计的问题，没有返回 null。 */
export function attachmentTotalProblem(totalBytes: number): string | null {
  return totalBytes > ATTACHMENT_LIMITS.maxTotalBytes
    ? `一条消息的附件合计不能超过 ${formatByteSize(ATTACHMENT_LIMITS.maxTotalBytes)}（现在 ${formatByteSize(totalBytes)}）`
    : null;
}
