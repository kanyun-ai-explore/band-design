import { RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Icon } from "../icon";
import "./image-preview.css";

export interface ImagePreviewProps {
  /** 图片地址。 */
  src: string;
  /** 替代文字（必填，兼作读屏描述）。 */
  alt: string;
  /** 可选图注（缩略图与灯箱底部均展示）。 */
  caption?: string;
  /** 缩略图最大宽度（CSS 长度，如 `240px`），默认 `100%`。 */
  width?: string;
  /** 放大后地址；省略时沿用 `src`。 */
  fullSrc?: string;
  className?: string;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const STEP = 0.25;

/**
 * ImagePreview：图片缩略图与灯箱缩放预览。
 * 点击缩略图在原页打开灯箱（支持缩放、复位、点击遮罩或按 Esc 关闭并交回焦点）；按钮复用 `.btn sm ghost`。
 */
export function ImagePreview({
  src,
  alt,
  caption,
  width,
  fullSrc,
  className,
}: ImagePreviewProps) {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    setZoom(1);
    queueMicrotask(() => triggerRef.current?.focus());
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <figure
      className={`band-imgp${className ? ` ${className}` : ""}`}
      style={width ? { width } : undefined}
    >
      <button
        ref={triggerRef}
        type="button"
        className="band-imgp-trigger"
        aria-label={`放大查看图片：${alt}`}
        onClick={() => setOpen(true)}
      >
        <img className="band-imgp-thumb" src={src} alt={alt} />
      </button>
      {caption && <figcaption className="band-imgp-caption">{caption}</figcaption>}

      {open && (
        <div
          className="band-imgp-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`图片预览：${alt}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="band-imgp-bar">
            <button
              type="button"
              className="btn sm ghost"
              aria-label="缩小"
              disabled={zoom <= MIN_ZOOM}
              onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Number((z - STEP).toFixed(2))))}
            >
              <Icon icon={ZoomOut} size={16} />
            </button>
            <span className="band-imgp-zoom">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              className="btn sm ghost"
              aria-label="放大"
              disabled={zoom >= MAX_ZOOM}
              onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Number((z + STEP).toFixed(2))))}
            >
              <Icon icon={ZoomIn} size={16} />
            </button>
            <button
              type="button"
              className="btn sm ghost"
              aria-label="重置缩放"
              disabled={zoom === 1}
              onClick={() => setZoom(1)}
            >
              <Icon icon={RotateCcw} size={16} />
            </button>
            <button type="button" className="btn sm ghost" aria-label="关闭预览" onClick={close}>
              <Icon icon={X} size={16} />
            </button>
          </div>

          <div
            className="band-imgp-stage"
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <img
              className="band-imgp-full"
              src={fullSrc ?? src}
              alt={alt}
              style={{ transform: `scale(${zoom})` }}
            />
          </div>

          {caption && <div className="band-imgp-foot">{caption}</div>}
        </div>
      )}
    </figure>
  );
}
