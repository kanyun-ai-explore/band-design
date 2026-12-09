/**
 * 模型配置的外壳：桌面贴着入口弹 {@link Popover}，手机从底部拉起抽屉（与项目页手机端「进度和产物」抽屉同一套：停 4/5 高、
 * 把手上拉到全屏、返回与关闭），两层结构相同，第二层推入。内容是 {@link ModelConfig}，第几层由 `page` 受控。
 *
 * 抽屉的行为（拖动、吸附点、焦点困住与归还、Esc 与点外关、把手的键盘操作）用 `@ui-sdk/react/drawer`；样式是 Band Design 的。
 * 手机上不用弹窗。
 */
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerHandle,
  DrawerTitle,
} from "@ui-sdk/react/drawer";
import { ChevronLeft, X } from "lucide-react";
import type { ReactNode } from "react";
import { Icon } from "../icon";
import { Popover } from "../overlays";
import { ModelConfig, modelConfigPage, modelConfigTitle } from "./ModelConfig";
import type { ModelConfigProps } from "./types";
import "./model-config.css";

export interface ModelConfigShellProps extends ModelConfigProps {
  open: boolean;
  onOpenChange(open: boolean): void;
  /** 桌面：贴着谁弹 */
  anchor: Element | null;
  /** 手机档：底部抽屉；否则浮层 */
  narrow?: boolean;
  /** 第一层的标题；缺省「模型配置」（`once` 写「更换模型并重试」「用其他模型重新生成」） */
  title?: string;
}

function titleOf(p: ModelConfigShellProps): string {
  const page = modelConfigPage(p);
  if (p.scope === "once" || !page) return p.title ?? "模型配置";
  return modelConfigTitle(p.steps, page);
}

/** 桌面：浮层（lg 宽），第二层标题行右端给「返回」。关掉时回到第一层。 */
export function ModelConfigPopover(props: ModelConfigShellProps) {
  const { open, onOpenChange, anchor, narrow: _narrow, title: _title, ...rest } = props;
  const back = rest.scope !== "once" && modelConfigPage(rest) !== null;
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) rest.onPage(null);
      }}
      anchor={anchor}
      size="lg"
      title={titleOf(props)}
      actions={
        back ? (
          <button type="button" className="btn sm ghost" onClick={() => rest.onPage(null)}>
            返回
          </button>
        ) : undefined
      }
    >
      <div className="band-mc-pop">
        <ModelConfig {...rest} />
      </div>
    </Popover>
  );
}

/** 手机：底部抽屉，停 4/5 高、可上拉全屏；第二层页头左边是返回，右边是关闭。 */
export function ModelConfigSheet(props: ModelConfigShellProps) {
  const { open, onOpenChange, anchor: _anchor, narrow: _narrow, title: _title, ...rest } = props;
  const back = rest.scope !== "once" && modelConfigPage(rest) !== null;
  return (
    <Drawer
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) rest.onPage(null);
      }}
      snapPoints={[0.8, 1]}
    >
      <DrawerBackdrop className="band-mc-scrim" />
      <DrawerContent className="band-mc-sheet" initialFocus="content">
        <DrawerHandle className="band-mc-grab" aria-label="调整高度" />
        <header className="band-mc-sheet-h">
          {back && (
            <button
              type="button"
              className="iconbtn md band-mc-sheet-back"
              aria-label="返回模型配置"
              onClick={() => rest.onPage(null)}
            >
              <Icon icon={ChevronLeft} />
            </button>
          )}
          <DrawerTitle className="band-mc-sheet-t">{titleOf(props)}</DrawerTitle>
          <DrawerClose className="iconbtn md" aria-label="关闭">
            <Icon icon={X} />
          </DrawerClose>
        </header>
        <div className="band-mc-sheet-b">
          <ModelConfig {...rest} />
        </div>
      </DrawerContent>
    </Drawer>
  );
}

/** 按 `narrow` 选外壳：手机抽屉，桌面浮层。 */
export function ModelConfigPanel(props: ModelConfigShellProps): ReactNode {
  return props.narrow ? <ModelConfigSheet {...props} /> : <ModelConfigPopover {...props} />;
}
