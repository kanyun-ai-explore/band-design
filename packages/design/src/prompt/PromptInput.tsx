/**
 * 输入框的包入口版本：`Composer`（只认 props，在 `./components` 子路径里）加上「写 / 预览」。
 *
 * 预览要用 Markdown 解析，`./components` 不许带它，所以 `Composer` 不自己 import；这里把 `useMarkdownPreview`
 * 传进去，其余一概原样转交。props、行为与拆分前的 `PromptInput` 相同（`PromptInput.test.tsx` 守着）。
 */
import { useMarkdownPreview } from "../markdown/use-markdown-preview";
import { Composer, type ComposerProps } from "./Composer";

export type {
  AddableItem,
  AttachSource,
  Capability,
  ComposerDropTarget,
  ComposerProps,
  Connector,
  PromptPlusMenuItem,
  RefCandidate,
  Uploader,
  UseComposerPreview,
} from "./Composer";
export { Composer };

/** 同 {@link ComposerProps}，写 / 预览由本组件接上，不再从外面传。 */
export type PromptInputProps = Omit<ComposerProps, "usePreview"> & {
  /** 不给写 / 预览切换（评论弹框：意见短，用不上预览） */
  noPreview?: boolean;
};

export function PromptInput({ noPreview, ...props }: PromptInputProps) {
  return noPreview ? (
    <Composer {...props} />
  ) : (
    <Composer {...props} usePreview={useMarkdownPreview} />
  );
}
