/**
 * ImagePreview：图片缩略图与灯箱缩放预览。
 * 模态叠放、焦点困住与归还、IME 安全的 Esc、遮罩关闭由 `@ui-sdk/react/dialog` 提供；
 * 顶部缩放工具条由 `@ui-sdk/react/toolbar` 提供单 Tab 停点与方向键漫游；按钮复用 `.btn sm ghost`。
 */
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { Toolbar, ToolbarButton } from "@ui-sdk/react/toolbar";
import { RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import { useState } from "react";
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
 * ImagePreview：图片缩略图与灯箱缩放预览（基于 `@ui-sdk/react/dialog` 与 `@ui-sdk/react/toolbar`）。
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

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setZoom(1);
  };

  return (
    <figure
      className={`band-imgp${className ? ` ${className}` : ""}`}
      style={width ? { width } : undefined}
    >
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger
          className="band-imgp-trigger"
          aria-label={`放大查看图片：${alt}`}
        >
          <img className="band-imgp-thumb" src={src} alt={alt} />
        </DialogTrigger>
        <DialogBackdrop className="band-imgp-scrim" />
        <DialogContent
          className="band-imgp-overlay"
          data-band-modal={open ? "" : undefined}
        >
          <DialogTitle className="sr-only">图片预览：{alt}</DialogTitle>
          <Toolbar className="band-imgp-bar" aria-label="图片缩放控制">
            <ToolbarButton
              className="btn sm ghost"
              aria-label="缩小"
              disabled={zoom <= MIN_ZOOM}
              onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Number((z - STEP).toFixed(2))))}
            >
              <Icon icon={ZoomOut} size={16} />
            </ToolbarButton>
            <span className="band-imgp-zoom">{Math.round(zoom * 100)}%</span>
            <ToolbarButton
              className="btn sm ghost"
              aria-label="放大"
              disabled={zoom >= MAX_ZOOM}
              onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Number((z + STEP).toFixed(2))))}
            >
              <Icon icon={ZoomIn} size={16} />
            </ToolbarButton>
            <ToolbarButton
              className="btn sm ghost"
              aria-label="重置缩放"
              disabled={zoom === 1}
              onClick={() => setZoom(1)}
            >
              <Icon icon={RotateCcw} size={16} />
            </ToolbarButton>
            <DialogClose className="btn sm ghost" aria-label="关闭预览">
              <Icon icon={X} size={16} />
            </DialogClose>
          </Toolbar>

          {/* biome-ignore lint/a11y/useKeyWithClickEvents: 键盘关闭由 @ui-sdk/react/dialog 的 Esc 统一处理 */}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: 点击空白画布区等同点击遮罩关闭 */}
          <div
            className="band-imgp-stage"
            onClick={(e) => {
              if (e.target === e.currentTarget) handleOpenChange(false);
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
        </DialogContent>
      </Dialog>
      {caption && <figcaption className="band-imgp-caption">{caption}</figcaption>}
    </figure>
  );
}
