import { ChevronDown, ChevronUp } from "lucide-react";
import { useId, useState } from "react";
import { CopyButton } from "../copy-button/CopyButton";
import { Icon } from "../icon";
import { Reveal } from "../reveal/Reveal";
import { Glyph } from "../ui";
import "./command-block.css";

export interface CommandBlockProps {
  /** 执行的命令行文本（不含前导 `$`）。 */
  command: string;
  /** 工作目录（可选，超长自动省略）。 */
  cwd?: string;
  /** 标准输出或合并日志文本。 */
  output?: string;
  /** 是否为标准错误输出（切换错误色）。 */
  stderr?: boolean;
  /** 退出码：`0` 绿标、非零红标；省略且 `running=true` 显示「运行中」。 */
  exitCode?: number;
  /** 是否仍在执行中。 */
  running?: boolean;
  /** 耗时文案（如 `2.4s`）。 */
  duration?: string;
  /** 输出是否默认展开，默认有输出时展开。 */
  defaultOpen?: boolean;
  /** 受控展开态。 */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

/**
 * CommandBlock：命令行执行与输出块。
 * 单层 `--sunk` 代码面展示 `$ command`、工作目录、退出码与可折叠输出；复用 `.btn sm ghost`、`CopyButton` 与 `<Glyph kind="working" />`。
 */
export function CommandBlock({
  command,
  cwd,
  output,
  stderr = false,
  exitCode,
  running = false,
  duration,
  defaultOpen = true,
  open,
  onOpenChange,
  className,
}: CommandBlockProps) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const outId = useId();
  const hasOutput = Boolean(output && output.length > 0);
  const expanded = hasOutput ? (open ?? ownOpen) : false;

  const toggle = () => {
    const next = !expanded;
    if (open === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };

  const exitTone = running
    ? "running"
    : exitCode === 0
      ? "ok"
      : exitCode !== undefined
        ? "bad"
        : undefined;
  const exitText = running
    ? "运行中"
    : exitCode === 0
      ? duration
        ? `已完成 · ${duration}`
        : "已完成"
      : exitCode !== undefined
        ? `退出码 ${exitCode}`
        : duration;

  return (
    <div className={`band-cmd${className ? ` ${className}` : ""}`}>
      <div className="band-cmd-bar">
        <div className="band-cmd-line">
          <span className="band-cmd-prompt" aria-hidden="true">
            $
          </span>
          <code className="band-cmd-text">{command}</code>
        </div>
        <div className="band-cmd-meta">
          {cwd && (
            <span className="band-cmd-cwd" title={cwd}>
              {cwd}
            </span>
          )}
          {exitText && (
            <span className="band-cmd-exit" data-tone={exitTone}>
              {exitText}
              {running && <Glyph kind="working" />}
            </span>
          )}
          <CopyButton value={command} ariaLabel="复制命令" />
          {hasOutput && (
            <button
              type="button"
              className="btn sm ghost"
              aria-expanded={expanded}
              aria-controls={outId}
              onClick={toggle}
            >
              <Icon icon={expanded ? ChevronUp : ChevronDown} size={16} />
              <span>{expanded ? "收起" : "输出"}</span>
            </button>
          )}
        </div>
      </div>

      {hasOutput && (
        <Reveal open={expanded} id={outId}>
          <div className="band-cmd-out-wrap">
            <pre className="band-cmd-out" data-stderr={stderr ? "" : undefined}>
              {output}
            </pre>
          </div>
        </Reveal>
      )}
    </div>
  );
}
