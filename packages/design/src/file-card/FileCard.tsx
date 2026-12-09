/**
 * FileCard / FolderCard：Context 页、产物页、单个工坊视图共用的纸与文件夹。
 * 照 Band Design 整体演示与页面模式稿里的 `ds-n-file` / `ds-n-folder` 移过来（定稿的 Context 终版稿与页面模式稿用的就是这一套），
 * 几何、透明度与动效数值不改；稿里文件夹背板与前片是行内 SVG，这里改成同一条路径的 CSS mask，外观一致。
 * 数值最初借自 Quiet.md（MIT）的首页卡片，只借数值，不拿代码、图标和封面图（借用登记见仓库的借用 note）。
 * 只认 props：纸上的正文缩影、图片由调用方给；选择框、「⋯」这些条目动作是页面的事，叠在卡片外面（页面模式「动作放在哪」）。
 */
import type { MouseEvent, ReactNode } from "react";
import "./file-card.css";

/** 纸右上角的状态签：等你评审用 `warn`，已批准用 `ok`。 */
export interface FileCardState {
  label: string;
  tone: "warn" | "ok";
}

export interface Open {
  /** 有地址就渲染成链接（能新标签打开）；只给 `onOpen` 时是按钮。 */
  href?: string;
  /** 点开。给了 `href` 时只拦无修饰键的主键点击，调用方自己 `preventDefault`。 */
  onOpen?: (event: MouseEvent<HTMLElement>) => void;
  className?: string;
  /** 点开是就地展开（不是去别处）时给：按钮带 `aria-expanded`。只对按钮形态（不给 `href`）有效。 */
  expanded?: boolean;
}

export interface FileCardProps extends Open {
  /** 产物或文件名：文档写在纸顶，图片写在底部压暗带上。 */
  name: string;
  /** 一行灰字：谁 · 什么时候。 */
  meta: string;
  state?: FileCardState;
  /**
   * 文档的正文缩影，按纸上的小字号排。不给就画表格骨架。卡片是链接或按钮，里面只放行内内容
   * （`<span>`、`<b>`、`<br>` 这类），段落与表格用行内元素加样式模拟。
   */
  body?: ReactNode;
  /** 图片类：满铺的画面（`<img>` 或背景块）；给了它就不画纸顶标题与正文。 */
  image?: ReactNode;
  /** 被选中：纸外一圈蓝，可访问名后面跟「已选」。 */
  picked?: boolean;
  /**
   * 纸左上角的类型签（「文档」「网页」「PDF」「图片」……）：产物与文件同页时一眼分得出是哪一种。
   * 和右上角的状态签分开：类型一直在，状态只在要人动手时画。条目上的选择框悬停时叠在它上面（页面的事）。
   */
  badge?: string;
}

export interface FolderCardProps extends Open {
  name: string;
  /** 名称下面一行灰字（份数 · 阶段 · 状态）。 */
  meta: string;
  /** 最前一张纸顶上的标题（文件夹里最新一份的名字），缺省用文件夹名。 */
  frontTitle?: string;
  /** 最前一张纸上的正文缩影。 */
  frontBody?: ReactNode;
  /**
   * 最前一张纸上的画面（文件夹里挑出来的那份的缩略图：位图或摘要）：盖在纸顶标题与字行上面、贴纸顶。
   * 调用方的内容画不出东西时（还没生成、这类不出图）可以把底色退成透明，露出下面的标题与字行。
   */
  frontArt?: ReactNode;
}

function plainPrimary(event: MouseEvent<HTMLElement>): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function Hit({
  href,
  onOpen,
  label,
  className,
  expanded,
  children,
}: Open & { label: string; children: ReactNode }) {
  const cls = className ? `band-fc ${className}` : "band-fc";
  if (href !== undefined) {
    return (
      <a
        className={cls}
        href={href}
        aria-label={label}
        onClick={(event) => {
          if (onOpen && plainPrimary(event)) onOpen(event);
        }}
      >
        {children}
      </a>
    );
  }
  if (onOpen === undefined) {
    // 只看不点（静态预览）：不画成可聚焦的按钮
    return (
      <div className={cls} role="img" aria-label={label}>
        {children}
      </div>
    );
  }
  return (
    <button
      type="button"
      className={cls}
      aria-label={label}
      {...(expanded === undefined ? {} : { "aria-expanded": expanded })}
      onClick={onOpen}
    >
      {children}
    </button>
  );
}

function SheetGrid() {
  return (
    <span className="band-fc-grid" aria-hidden="true">
      {Array.from({ length: 30 }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 纯装饰格子，顺序不变
        <i key={i} />
      ))}
    </span>
  );
}

/** 文件：一张 5:6 的纸，标题在纸顶、正文缩影在中间、谁 · 时间在纸底；图片满铺，名称写在压暗带上。 */
export function FileCard({
  name,
  meta,
  state,
  body,
  image,
  picked,
  badge,
  href,
  onOpen,
  className,
  expanded,
}: FileCardProps) {
  const label = `${name}，${badge ? `${badge}，` : ""}${meta}${state ? `，${state.label}` : ""}${picked ? "，已选" : ""}`;
  return (
    <Hit
      href={href}
      onOpen={onOpen}
      expanded={expanded}
      label={label}
      className={picked ? `is-picked ${className ?? ""}`.trim() : className}
    >
      <span className="band-fc-file" aria-hidden="true">
        <span className="band-fc-file-shadow" />
        <span className={badge ? "band-fc-sheet has-badge" : "band-fc-sheet"}>
          {image !== undefined ? (
            <>
              <span className="band-fc-art">{image}</span>
              <span className="band-fc-art-cap">
                <b>{name}</b>
                <small>{meta}</small>
              </span>
            </>
          ) : (
            <span className="band-fc-page">
              <b className="band-fc-page-t">{name}</b>
              {body !== undefined ? <span className="band-fc-page-b">{body}</span> : <SheetGrid />}
              <span className="band-fc-page-meta">{meta}</span>
            </span>
          )}
          {badge ? (
            <span className={image !== undefined ? "band-fc-badge on-art" : "band-fc-badge"}>
              {badge}
            </span>
          ) : null}
          {state ? <span className={`band-fc-state is-${state.tone}`}>{state.label}</span> : null}
        </span>
        <span className="band-fc-ring" />
      </span>
    </Hit>
  );
}

function Lines() {
  return (
    <span className="band-fc-flines">
      {Array.from({ length: 12 }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 纸上的「字」，纯装饰
        <i key={i} />
      ))}
    </span>
  );
}

/** 文件夹：背板、三张纸（前一张画最新一份的标题或画面，后两张只画字行）、前片；168 × 214.5，底边与文件对齐。 */
export function FolderCard({
  name,
  meta,
  frontTitle,
  frontBody,
  frontArt,
  href,
  onOpen,
  className,
}: FolderCardProps) {
  return (
    <Hit href={href} onOpen={onOpen} label={`文件夹 ${name}，${meta}`} className={className}>
      <span className="band-fc-folder" aria-hidden="true">
        <span className="band-fc-fback" />
        <span className="band-fc-fpapers">
          <span className="band-fc-fpaper is-p3">
            <Lines />
          </span>
          <span className="band-fc-fpaper is-p2">
            <Lines />
          </span>
          <span className="band-fc-fpaper is-p1">
            <b className="band-fc-fpaper-t">{frontTitle ?? name}</b>
            {frontBody !== undefined ? <span className="band-fc-page-b">{frontBody}</span> : null}
            {frontArt !== undefined ? <span className="band-fc-fpaper-art">{frontArt}</span> : null}
          </span>
        </span>
        <span className="band-fc-fshadow" />
        <span className="band-fc-fglass">
          <span className="band-fc-fglass-face" />
          <span className="band-fc-fglass-hair" />
          <span className="band-fc-fglass-lit" />
        </span>
        <span className="band-fc-flabel">
          <b>{name}</b>
          <small>{meta}</small>
        </span>
      </span>
    </Hit>
  );
}
