/**
 * 聊天卡片里小游戏的入口：回合进行满 30 秒才出现一行提示与「小游戏」按钮，点开才展开一小张，从不自动打开；
 * 本人在浏览器里关掉小游戏就不出现。
 */
import { X } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Icon } from "../icon";
import { useElapsed } from "../status/clock";
import { WaitGame, type WaitGameProps } from "./WaitGame";
import { readEnabled } from "./prefs";
import "./wait-game.css";

/** 项目页主区用的那一张；样式随本入口注入（构建不支持按需加载的独立 CSS chunk，游戏代码很小，不拆）。 */
export function LazyWaitGame(props: WaitGameProps & { fallback?: ReactNode }) {
  const { fallback: _unused, ...rest } = props;
  return <WaitGame {...rest} />;
}

/** 回合进行满这么久才露出入口（毫秒）。 */
export const WAIT_GAME_AFTER_MS = 30_000;

export function WaitGameEntry({ startedAt }: { startedAt?: string | undefined }) {
  const elapsed = useElapsed(startedAt);
  const [open, setOpen] = useState(false);
  if (!readEnabled()) return null;
  if (!open && (elapsed === null || elapsed < WAIT_GAME_AFTER_MS)) return null;
  if (!open)
    return (
      <div className="band-wait-game-entry">
        <span>等待期间可以玩个小游戏解压</span>
        <button type="button" className="band-wait-game-link" onClick={() => setOpen(true)}>
          小游戏
        </button>
      </div>
    );
  return (
    <WaitGame
      variant="card"
      actions={
        <button
          type="button"
          className="band-wait-game-icon"
          aria-label="收起小游戏"
          title="收起"
          onClick={() => setOpen(false)}
        >
          <Icon icon={X} />
        </button>
      }
    />
  );
}
