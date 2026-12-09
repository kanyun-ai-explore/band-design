import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Icon } from "../icon";
/**
 * 消息里的附件（展示件）：图片一行缩略图，点开是大图浮层，能在这条消息的几张图之间切换；其他文件是文件卡片（类型、名字、
 * 大小），PDF、音视频、文本在新标签页打开，会执行的类型只给下载。缩略图取不到就退回文件卡片，不出破图。
 *
 * 数据由调用方给（`items`），地址由调用方的 `resolveUrl` 现取（地址会过期，点的时候再取）；不认识 ctx，不发请求。
 * 读 ctx 的 `MessageAttachments` 在 `Attachments.tsx`，把项目附件清单转成这里的数据。
 */
import { withImeGuard } from "../ime";
import "../prompt/prompt.css";
import "./message.css";
import { fileExt, formatBytes } from "./file-format";

/** 一个附件的展示数据。 */
export interface AttachmentView {
  id: string;
  /** 文件名；清单里没有这个附件时给空串（画成「附件」）。 */
  name: string;
  /** 字节数；清单里没有时不给，文件卡片不画大小。 */
  size?: number;
  /** 画成缩略图（位图且没删）。 */
  image: boolean;
  /** 浏览器自带的查看方式能打开（PDF、音视频、文本）：新标签页开；否则只给下载。 */
  opensInTab: boolean;
  /** 素材已删除：画「已删除的素材 · 名字」，不能点开。 */
  deleted?: boolean;
}

/** 取附件地址：`thumb` 要缩略图。地址会过期，所以每次点开、换图都重取。 */
export type ResolveAttachmentUrl = (id: string, opts: { thumb: boolean }) => Promise<string>;

export interface AttachmentListProps {
  /** 这条消息的附件，已按 id 去重；`undefined` 是清单还没读回来（先画占位）。 */
  items: readonly AttachmentView[] | undefined;
  /**
   * 清单还没读回来时占位的个数。
   * @default 0
   */
  pendingCount?: number;
  resolveUrl: ResolveAttachmentUrl;
  /** 点文件卡片取地址失败。 */
  onError?: (e: unknown) => void;
  /**
   * 意见卡上的一条紧凑行：只画前 3 张缩略图，其余写「+N」，不能点开。
   * @default false
   */
  compact?: boolean;
}

export function AttachmentList({
  items,
  pendingCount = 0,
  resolveUrl,
  onError,
  compact = false,
}: AttachmentListProps) {
  // 点开的是哪一张，记 id 不记下标：浮层开着时别的缩略图坏了、退回文件卡片，图片列表会变短
  const [open, setOpen] = useState<string | null>(null);
  const [broken, setBroken] = useState<ReadonlySet<string>>(new Set());
  // 文件卡片按附件 id 找得到：点开的那张自己坏了、退回成文件卡片时，焦点交给它
  const cards = useRef(new Map<string, HTMLButtonElement>());
  const all = items ?? [];
  const images = all.filter((a) => a.image && !a.deleted && !broken.has(a.id));
  const files = all.filter((a) => !images.includes(a));
  const markBroken = (id: string) => setBroken((b) => new Set(b).add(id));
  const gone = open !== null && !images.some((a) => a.id === open) ? open : null;
  // 点开的那张自己坏了（缩略图取不到，退回成文件卡片）：浮层关掉，焦点交给它的文件卡片，不掉到 body 上
  useEffect(() => {
    if (gone === null) return;
    setOpen(null);
    cards.current.get(gone)?.focus();
  }, [gone]);
  const total = items ? items.length : pendingCount;
  if (total === 0) return null;
  // 清单还没读回来：先画同样大小的占位，不把图片当成文件卡片画出来再跳成缩略图
  if (items === undefined) {
    return (
      <ul className="band-plugin-react-atts" aria-label={`${total} 个附件`} aria-busy="true">
        {Array.from({ length: compact ? Math.min(total, 3) : total }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 占位没有 id，位置就是它的身份
          <li key={i}>
            <span
              className="band-plugin-react-atts-pending"
              data-compact={compact ? "" : undefined}
            />
          </li>
        ))}
      </ul>
    );
  }

  if (compact) {
    const shown = images.slice(0, 3);
    const rest = total - shown.length;
    return (
      <ul className="band-plugin-react-atts" data-compact="" aria-label={`${total} 个附件`}>
        {shown.map((a) => (
          <li key={a.id}>
            <Thumb resolveUrl={resolveUrl} id={a.id} name={a.name} onBroken={markBroken} />
          </li>
        ))}
        {rest > 0 && (
          <li className="band-plugin-react-atts-more">
            {shown.length > 0 ? `+${rest}` : `${rest} 个附件`}
          </li>
        )}
      </ul>
    );
  }

  return (
    <>
      {images.length > 0 && (
        <ul className="band-plugin-react-atts" aria-label="图片">
          {images.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                className="band-plugin-react-atts-thumb"
                aria-label={`查看图片 ${a.name}`}
                onClick={() => setOpen(a.id)}
              >
                <Thumb resolveUrl={resolveUrl} id={a.id} name={a.name} onBroken={markBroken} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {files.length > 0 && (
        <ul className="band-plugin-react-atts" data-files="" aria-label="文件">
          {files.map((a) => (
            <li key={a.id}>
              {a.deleted ? (
                <DeletedCard name={a.name} />
              ) : (
                <FileCard
                  a={a}
                  resolveUrl={resolveUrl}
                  onError={onError}
                  cardRef={(el) => {
                    if (el) cards.current.set(a.id, el);
                    else cards.current.delete(a.id);
                  }}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {open !== null && gone === null && (
        <Lightbox
          resolveUrl={resolveUrl}
          ids={images.map((a) => a.id)}
          index={images.findIndex((a) => a.id === open)}
          names={images.map((a) => a.name)}
          onIndex={(i) => setOpen(images[i]?.id ?? null)}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}

/**
 * 取一个附件地址；地址会过期，换 id 或要原图时重取。结果记着是哪个 id 的：切到下一张的那一帧不拿上一张的地址。
 * 返回 `undefined` 是还在取，`null` 是取不到。
 */
function useAttachmentUrl(
  resolveUrl: ResolveAttachmentUrl,
  id: string,
  thumb: boolean,
  onError?: () => void,
): string | null | undefined {
  const key = `${id}\u0000${thumb ? "thumb" : ""}`;
  const [got, setGot] = useState<{ key: string; url: string | null } | null>(null);
  const failed = useRef(onError);
  failed.current = onError;
  useEffect(() => {
    let live = true;
    resolveUrl(id, { thumb }).then(
      (url) => live && setGot({ key, url }),
      () => {
        if (!live) return;
        setGot({ key, url: null });
        failed.current?.();
      },
    );
    return () => {
      live = false;
    };
  }, [resolveUrl, id, thumb, key]);
  return got?.key === key ? got.url : undefined;
}

function Thumb({
  resolveUrl,
  id,
  name,
  onBroken,
}: {
  resolveUrl: ResolveAttachmentUrl;
  id: string;
  name: string;
  onBroken(id: string): void;
}) {
  const src = useAttachmentUrl(resolveUrl, id, true, () => onBroken(id));
  return src ? (
    <img
      className="band-plugin-react-atts-img"
      src={src}
      alt={name}
      loading="lazy"
      onError={() => onBroken(id)}
    />
  ) : (
    <span className="band-plugin-react-atts-img" data-loading="" aria-hidden />
  );
}

/**
 * 按地址存下来。桶的签名地址跨源，浏览器不认 `download`，会在新标签页打开（同文件卡片）。
 */
function saveAs(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  link.click();
}

function FileCard({
  a,
  resolveUrl,
  onError,
  cardRef,
}: {
  a: AttachmentView;
  resolveUrl: ResolveAttachmentUrl;
  onError?: (e: unknown) => void;
  cardRef?(el: HTMLButtonElement | null): void;
}) {
  const name = a.name || "附件";
  const inTab = a.opensInTab;
  // 地址会过期：点的时候再取
  const go = () =>
    void resolveUrl(a.id, { thumb: false }).then(
      (url) => {
        if (inTab) {
          window.open(url, "_blank", "noopener");
          return;
        }
        saveAs(url, name);
      },
      (e: unknown) => onError?.(e),
    );
  return (
    <button
      ref={cardRef}
      type="button"
      className="band-plugin-react-atts-file"
      title={inTab ? `在新标签页打开 ${name}` : `下载 ${name}`}
      onClick={go}
    >
      <span className="band-plugin-react-atts-ext" aria-hidden>
        {fileExt(name)}
      </span>
      <span className="band-plugin-react-atts-name">{name}</span>
      {a.size !== undefined && (
        <span className="band-plugin-react-atts-size">{formatBytes(a.size)}</span>
      )}
      <span className="band-plugin-react-atts-act">{inTab ? "打开" : "下载"}</span>
    </button>
  );
}

/**
 * 删了的素材（规格 agent-io §8 第 2 条）：消息照旧，附件位置写「已删除的素材 · <名字>」，不能点开、不能下载。
 */
function DeletedCard({ name }: { name: string }) {
  return (
    <span className="band-plugin-react-atts-file" data-deleted="">
      <span className="band-plugin-react-atts-ext" aria-hidden>
        {fileExt(name)}
      </span>
      <span className="band-plugin-react-atts-name">已删除的素材 · {name}</span>
    </span>
  );
}

function Lightbox({
  resolveUrl,
  ids,
  names,
  index,
  onIndex,
  onClose,
}: {
  resolveUrl: ResolveAttachmentUrl;
  ids: readonly string[];
  names: readonly string[];
  index: number;
  onIndex(i: number): void;
  onClose(): void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = ids[index] ?? "";
  const src = useAttachmentUrl(resolveUrl, id, false);
  // 地址取到了、图却画不出来（字节坏了、格式浏览器不认、链接过期）：记着是哪一张。一离开这张就清掉，
  // 切回来重取、重画（在渲染时清，不等 effect：切回来那一帧不先闪「打不开」）
  const [unpainted, setUnpainted] = useState<string | null>(null);
  if (unpainted !== null && unpainted !== id) setUnpainted(null);
  const many = ids.length > 1;
  const step = (d: number) => onIndex((index + d + ids.length) % ids.length);
  useEffect(() => {
    const el = ref.current;
    // 打开它的缩略图：浮层是卸载掉的，不走 <dialog> 的 close()，浏览器不一定把焦点还回去，这里自己还
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (el && !el.open) {
      // 不支持模态对话框的环境（老浏览器、jsdom）退回成普通打开
      if (typeof el.showModal === "function") el.showModal();
      else el.setAttribute("open", "");
    }
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, []);
  const name = names[index] ?? "";
  return (
    <dialog
      ref={ref}
      className="band-plugin-react-prompt-preview"
      aria-label={name}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={withImeGuard((e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        } else if (many && e.key === "ArrowRight") step(1);
        else if (many && e.key === "ArrowLeft") step(-1);
      })}
    >
      <div className="band-plugin-react-prompt-preview-h">
        <span className="band-plugin-react-prompt-name band-plugin-react-prompt-file">{name}</span>
        {many && (
          <span className="band-plugin-react-atts-count">
            {index + 1} / {ids.length}
          </span>
        )}
        <span className="grow" />
        {many && (
          <>
            <button type="button" className="btn sm" aria-label="上一张" onClick={() => step(-1)}>
              <Icon icon={ChevronLeft} />
            </button>
            <button type="button" className="btn sm" aria-label="下一张" onClick={() => step(1)}>
              <Icon icon={ChevronRight} />
            </button>
          </>
        )}
        <button
          type="button"
          className="band-plugin-react-prompt-x"
          aria-label="关闭预览"
          onClick={onClose}
        >
          ×
        </button>
      </div>
      {src === null ? (
        // 地址都没取到：没有可下载的东西，只说稍后再试（切走再切回来、关了再开会重取）
        <output className="band-plugin-react-atts-wait">这张图打不开，稍后再试</output>
      ) : unpainted === id && src ? (
        // 地址有、浏览器画不出：原图可能还是好的，给下载
        <div className="band-plugin-react-atts-wait">
          <output>这张图在这里打不开，可以下载下来看</output>
          <button type="button" className="btn sm" onClick={() => saveAs(src, name)}>
            下载
          </button>
        </div>
      ) : src === undefined ? (
        <p className="band-plugin-react-atts-wait">正在打开…</p>
      ) : (
        <img
          className="band-plugin-react-prompt-big"
          src={src}
          alt={name}
          onError={() => setUnpainted(id)}
        />
      )}
    </dialog>
  );
}
