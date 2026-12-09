/**
 * WaitGame：等回合时的小游戏（捏泡泡、敲木鱼、扫雷），只认 props、不读 ctx、不发请求。
 * `paper` 放在项目页主区的白纸中间（宽不超过 520），`card` 是聊天卡片里的小张。
 * 三款游戏共享精确 3:2 舞台与定高底栏，切换零高度抖动；切走游戏保留当前盘面。
 * 声音由浏览器实时预合成、缺省开、一键关、只在本人按下时创建并响；`prefers-reduced-motion` 时不做压扁、涟漪与飘字动效。
 * 小游戏在回合状态的读屏区外面，不改回合状态的文字与属性；区域名称是「小游戏」。
 */
import { Bomb, Flag, Volume2, VolumeX, X } from "lucide-react";
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Icon } from "../icon";
import { withImeGuard } from "../ime";
import { SegmentedControl } from "../segmented";
import {
  BubbleCrinkle,
  BubbleGlint,
  BubbleOpticalDefs,
  WoodenFishIllustration,
} from "./illustrations";
import {
  type Board,
  GAMES,
  type GameId,
  bubbleGridSize,
  chord,
  flagsLeft,
  mineGridSize,
  mineReveal,
  newBoard,
  reveal,
  toggleFlag,
} from "./model";
import { addCount, readCount, readGame, readSound, writeGame, writeSound } from "./prefs";
import {
  type PopKind,
  type Sfx,
  play,
  playFlag,
  playPop,
  playTileOpen,
  stopAllAudio,
} from "./sound";
import "./wait-game.css";

const P = "band-wait-game";
const WIDE_THRESHOLD_PX = 420;

export interface WaitGameProps {
  /** `paper` 主区白纸中间的一张；`card` 聊天卡片里的小张。 */
  variant?: "paper" | "card";
  /** 顶上一行进度（如「Rondo 正在做第一版 · 第 2 步，共 4 步」）；不给就不画。 */
  headline?: ReactNode;
  /** 右上的额外按钮（收起、不再显示），宿主放。 */
  actions?: ReactNode;
}

interface Ctl {
  sound: boolean;
  sfx: (k: Sfx) => void;
  popSfx: (opts?: { intensity?: number; combo?: number }) => PopKind;
  tileSfx: (count: number) => void;
  flagSfx: (placed: boolean) => void;
}

export function WaitGame({ variant = "paper", headline, actions }: WaitGameProps) {
  const rawId = useId();
  const idPrefix = `wg-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const rootRef = useRef<HTMLElement>(null);
  const [wide, setWide] = useState(variant === "paper");
  const [game, setGame] = useState<GameId>(readGame);
  const [sound, setSound] = useState(readSound);
  const soundRef = useRef(sound);
  soundRef.current = sound;

  // 切游戏保留盘面：按网格规格分别记住泡泡纸与扫雷棋盘，木鱼记住本次敲击数
  const [bubbleSheets, setBubbleSheets] = useState<Record<string, ReadonlySet<number>>>({});
  const [mineBoards, setMineBoards] = useState<Record<string, Board>>({});
  const [fishNow, setFishNow] = useState(0);

  // 按容器实际宽度切换 9×6 / 6×4（泡泡）与 12×8 / 9×6（扫雷），避免手写视口媒体查询字面量
  useEffect(() => {
    if (variant === "card") {
      setWide(false);
      return;
    }
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") {
      setWide(true);
      return;
    }
    const sync = (w: number) => {
      if (w > 0) setWide(w >= WIDE_THRESHOLD_PX);
    };
    sync(el.getBoundingClientRect().width);
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? 0;
      sync(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [variant]);

  // 卸载或静音时停掉全部在播/待播音效与 DAC 静音保活
  useEffect(() => () => stopAllAudio(), []);

  const sfx = useCallback((k: Sfx) => {
    if (soundRef.current) play(k);
  }, []);
  const popSfx = useCallback(
    (opts?: { intensity?: number; combo?: number }): PopKind =>
      soundRef.current ? playPop(opts) : "classic",
    [],
  );
  const tileSfx = useCallback((count: number) => {
    if (soundRef.current) playTileOpen(count);
  }, []);
  const flagSfx = useCallback((placed: boolean) => {
    if (soundRef.current) playFlag(placed);
  }, []);
  const ctl: Ctl = { sound, sfx, popSfx, tileSfx, flagSfx };

  const bSize = bubbleGridSize(wide);
  const bKey = `${bSize.cols}x${bSize.rows}`;
  const popped = bubbleSheets[bKey] ?? EMPTY_SET;
  const setPopped = useCallback(
    (updater: (prev: ReadonlySet<number>) => ReadonlySet<number>) => {
      setBubbleSheets((all) => ({
        ...all,
        [bKey]: updater(all[bKey] ?? EMPTY_SET),
      }));
    },
    [bKey],
  );

  const mSize = mineGridSize(wide);
  const mKey = `${mSize.w}x${mSize.h}`;
  const board = mineBoards[mKey] ?? newBoard(mSize.w, mSize.h, mSize.m);
  const setBoard = useCallback(
    (updater: Board | ((prev: Board) => Board)) => {
      setMineBoards((all) => {
        const cur = all[mKey] ?? newBoard(mSize.w, mSize.h, mSize.m);
        const next = typeof updater === "function" ? updater(cur) : updater;
        return { ...all, [mKey]: next };
      });
    },
    [mKey, mSize.h, mSize.m, mSize.w],
  );

  return (
    <section
      ref={rootRef}
      className={P}
      data-variant={variant}
      data-band-keep-top=""
      aria-label="小游戏"
    >
      {headline && <p className={`${P}-headline`}>{headline}</p>}
      <div className={`${P}-bar`}>
        <SegmentedControl
          label="游戏"
          size="sm"
          value={game}
          options={GAMES.map((g) => ({ value: g.id, label: g.label }))}
          onChange={(g) => {
            setGame(g);
            writeGame(g);
          }}
        />
        <span className={`${P}-spacer`} />
        <button
          type="button"
          className={`${P}-icon`}
          aria-pressed={sound}
          aria-label={sound ? "关闭声音" : "打开声音"}
          title={sound ? "关闭声音" : "打开声音"}
          onClick={() => {
            const next = !sound;
            soundRef.current = next;
            setSound(next);
            writeSound(next);
            if (!next) stopAllAudio();
          }}
        >
          <Icon icon={sound ? Volume2 : VolumeX} />
        </button>
        {actions}
      </div>
      {/* 游戏体收进独立宿主容器：切换游戏时 React 先更新 -bar 的 SegmentedControl tabindex，再在 -body 内原子替换旧/新游戏，
          避免先删旧游戏、再改焦点按钮 tabindex 触发同步排版把外层贴底滚动容器夹高，让游戏滚到输入框下方。 */}
      <div className={`${P}-body`}>
        {game === "bubble" && (
          <Bubbles
            cols={bSize.cols}
            rows={bSize.rows}
            popped={popped}
            setPopped={setPopped}
            idPrefix={idPrefix}
            ctl={ctl}
          />
        )}
        {game === "fish" && (
          <Fish now={fishNow} setNow={setFishNow} idPrefix={idPrefix} ctl={ctl} />
        )}
        {game === "mines" && (
          <Mines
            board={board}
            setBoard={setBoard}
            fresh={() => newBoard(mSize.w, mSize.h, mSize.m)}
            ctl={ctl}
          />
        )}
      </div>
    </section>
  );
}

const EMPTY_SET: ReadonlySet<number> = new Set();

/* ───────── 1. 捏泡泡 ───────── */

interface BurstFx {
  id: number;
  idx: number;
  juicy: boolean;
  sparks: { sx: number; sy: number }[];
}

function Bubbles({
  cols,
  rows,
  popped,
  setPopped,
  idPrefix,
  ctl,
}: {
  cols: number;
  rows: number;
  popped: ReadonlySet<number>;
  setPopped: (updater: (prev: ReadonlySet<number>) => ReadonlySet<number>) => void;
  idPrefix: string;
  ctl: Ctl;
}) {
  const total = cols * rows;
  const [sum, setSum] = useState(() => readCount("bubbles"));
  const [bursts, setBursts] = useState<BurstFx[]>([]);
  const [jiggles, setJiggles] = useState<ReadonlyMap<number, number>>(new Map());
  const wrapRef = useRef<HTMLDivElement>(null);
  const draggingPointer = useRef<number | null>(null);
  const lastPopTime = useRef(0);
  const comboRef = useRef(0);
  const seqRef = useRef(0);
  const timers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const poppedRef = useRef(popped);
  poppedRef.current = popped;

  const later = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  }, []);

  useEffect(
    () => () => {
      for (const t of timers.current) clearTimeout(t);
      timers.current.clear();
    },
    [],
  );

  const pop = useCallback(
    (i: number, isSwipe = false) => {
      if (poppedRef.current.has(i)) return;
      const nextSet = new Set(poppedRef.current);
      nextSet.add(i);
      poppedRef.current = nextSet;
      setPopped(() => nextSet);
      setSum(addCount("bubbles"));

      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      comboRef.current = now - lastPopTime.current < 280 ? comboRef.current + 1 : 0;
      lastPopTime.current = now;

      const kind = ctl.popSfx({ intensity: isSwipe ? 0.9 : 1, combo: comboRef.current });
      const fxId = ++seqRef.current;
      const sparkCount = kind === "juicy" ? 5 : kind === "plush" ? 2 : 3;
      const sparks = Array.from({ length: sparkCount }, (_, s) => {
        const ang = (Math.PI * 2 * s) / sparkCount + (Math.random() - 0.5) * 0.6;
        const dist = (kind === "juicy" ? 22 : 16) + Math.random() * 8;
        return {
          sx: Math.round(Math.cos(ang) * dist),
          sy: Math.round(Math.sin(ang) * dist),
        };
      });
      setBursts((prev) => [
        ...prev.slice(-10),
        { id: fxId, idx: i, juicy: kind === "juicy" || kind === "double", sparks },
      ]);
      later(() => setBursts((prev) => prev.filter((b) => b.id !== fxId)), 300);

      // 邻近未破泡泡随整张塑料膜微微起伏
      const x = i % cols;
      const y = Math.floor(i / cols);
      const dirs: [number, number][] = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      const hitNeighbors: number[] = [];
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
        const ni = ny * cols + nx;
        if (!nextSet.has(ni)) hitNeighbors.push(ni);
      }
      if (hitNeighbors.length > 0) {
        setJiggles((prev) => {
          const next = new Map(prev);
          for (const ni of hitNeighbors) next.set(ni, fxId);
          return next;
        });
        later(() => {
          setJiggles((prev) => {
            const next = new Map(prev);
            for (const ni of hitNeighbors) if (next.get(ni) === fxId) next.delete(ni);
            return next;
          });
        }, 200);
      }

      if (nextSet.size >= total) {
        later(() => ctl.sfx("win"), 90);
      }
    },
    [cols, ctl, later, rows, setPopped, total],
  );

  const endDrag = () => {
    draggingPointer.current = null;
  };

  const done = popped.size >= total;

  return (
    <>
      <div className={`${P}-stage`}>
        <div
          ref={wrapRef}
          className={`${P}-paper`}
          data-testid="bubble-sheet"
          data-cleared={done || undefined}
          onPointerDown={(e: PointerEvent) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            draggingPointer.current = e.pointerId;
          }}
          onPointerMove={(e: PointerEvent) => {
            if (draggingPointer.current !== e.pointerId) return;
            if (e.pointerType === "mouse" && e.buttons !== 1) {
              draggingPointer.current = null;
              return;
            }
            if (typeof document.elementFromPoint !== "function") return;
            const hit = document.elementFromPoint(e.clientX, e.clientY);
            const btn = hit?.closest?.(`.${P}-bubble`) as HTMLElement | null;
            if (btn && wrapRef.current?.contains(btn)) {
              const raw = btn.dataset.i;
              if (raw !== undefined) pop(Number(raw), true);
            }
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
        >
          <BubbleOpticalDefs prefix={idPrefix} />
          <div
            className={`${P}-bubble-grid`}
            style={{
              gridTemplateColumns: `repeat(${cols}, 1fr)`,
              gridTemplateRows: `repeat(${rows}, 1fr)`,
            }}
          >
            {Array.from({ length: total }, (_, i) => {
              const isPopped = popped.has(i);
              const rot = (i * 47) % 360;
              const fx = bursts.find((b) => b.idx === i);
              const jiggle = jiggles.has(i);
              return (
                <button
                  // biome-ignore lint/suspicious/noArrayIndexKey: 泡泡的位置就是身份
                  key={i}
                  type="button"
                  className={`${P}-bubble`}
                  data-i={i}
                  data-popped={isPopped || undefined}
                  data-jiggle={jiggle || undefined}
                  style={{ "--rot": `${rot}deg` } as CSSProperties}
                  aria-label={isPopped ? "已破的泡泡" : "泡泡"}
                  aria-disabled={isPopped || undefined}
                  onPointerDown={(e: PointerEvent) => {
                    if (e.pointerType === "mouse" && e.button !== 0) return;
                    draggingPointer.current = e.pointerId;
                    pop(i, false);
                  }}
                  onPointerEnter={(e: PointerEvent) => {
                    if (e.buttons === 1) pop(i, true);
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) pop(i, false);
                  }}
                >
                  <BubbleGlint prefix={idPrefix} />
                  <BubbleCrinkle variant={i} />
                  {fx && (
                    <>
                      <span
                        className={`${P}-burst-ring`}
                        data-juicy={fx.juicy || undefined}
                        aria-hidden="true"
                      />
                      {fx.sparks.map((sp, s) => (
                        <span
                          key={`${fx.id}-${s}`}
                          className={`${P}-spark`}
                          style={
                            {
                              "--sx": `${sp.sx}px`,
                              "--sy": `${sp.sy}px`,
                            } as CSSProperties
                          }
                          aria-hidden="true"
                        />
                      ))}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className={`${P}-foot`}>
        <span>
          本张 {popped.size}/{total} · 累计 {sum} 个
        </span>
        <button
          type="button"
          className={`${P}-link`}
          onClick={() => setPopped(() => new Set())}
          data-emph={done || undefined}
        >
          换一张
        </button>
      </div>
    </>
  );
}

/* ───────── 2. 敲木鱼 ───────── */

interface FloatItem {
  id: number;
  mx: number;
}

function Fish({
  now,
  setNow,
  idPrefix,
  ctl,
}: {
  now: number;
  setNow: (updater: number | ((prev: number) => number)) => void;
  idPrefix: string;
  ctl: Ctl;
}) {
  const [sum, setSum] = useState(() => readCount("merit"));
  const [hit, setHit] = useState(0);
  const [floats, setFloats] = useState<FloatItem[]>([]);
  const [ripples, setRipples] = useState<number[]>([]);
  const seq = useRef(0);
  const timers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  const later = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  }, []);

  useEffect(
    () => () => {
      for (const t of timers.current) clearTimeout(t);
      timers.current.clear();
    },
    [],
  );

  const knock = useCallback(() => {
    setNow((n) => n + 1);
    setSum(addCount("merit"));
    setHit((h) => h + 1);
    const id = ++seq.current;
    const mx = Math.round((Math.random() - 0.5) * 44);
    setFloats((prev) => [...prev.slice(-11), { id, mx }]);
    setRipples((prev) => [...prev.slice(-5), id]);
    later(() => setFloats((prev) => prev.filter((f) => f.id !== id)), 780);
    later(() => setRipples((prev) => prev.filter((r) => r !== id)), 600);
    ctl.sfx("knock");
  }, [ctl, later, setNow]);

  return (
    <>
      <div className={`${P}-stage`}>
        <div
          className={`${P}-fishbox`}
          onPointerDown={(e: PointerEvent) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            knock();
          }}
        >
          <button
            type="button"
            className={`${P}-fish`}
            aria-label="木鱼，按下即敲"
            onClick={(e) => {
              if (e.detail === 0) knock();
            }}
          >
            <WoodenFishIllustration prefix={idPrefix} hit={hit} />
          </button>
          {ripples.map((id) => (
            <span key={id} className={`${P}-ripple`} aria-hidden="true" />
          ))}
          {floats.map((f) => (
            <span
              key={f.id}
              className={`${P}-merit`}
              style={{ "--mx": `calc(-50% + ${f.mx}px)` } as CSSProperties}
              aria-hidden="true"
            >
              功德 +1
            </span>
          ))}
          <span className={`${P}-fish-hint`} aria-hidden="true">
            点击或按空格敲击
          </span>
        </div>
      </div>
      <div className={`${P}-foot`}>
        <span>
          本次 {now} 下 · 累计 {sum} 下
        </span>
        <button type="button" className={`${P}-link`} onClick={() => setNow(0)}>
          重新计数
        </button>
      </div>
    </>
  );
}

/* ───────── 3. 扫雷 ───────── */

function Mines({
  board,
  setBoard,
  fresh,
  ctl,
}: {
  board: Board;
  setBoard: (updater: Board | ((prev: Board) => Board)) => void;
  fresh: () => Board;
  ctl: Ctl;
}) {
  const [wins, setWins] = useState(() => readCount("mines"));
  const [flagMode, setFlagMode] = useState(false);
  const [justOpened, setJustOpened] = useState<{ set: ReadonlySet<number>; origin: number }>({
    set: EMPTY_SET,
    origin: -1,
  });
  const [focus, setFocus] = useState(0);
  const safeFocus = focus < board.cells.length ? focus : 0;
  const tableRef = useRef<HTMLTableElement>(null);
  const gridHadFocus = useRef(false);
  const prevDims = useRef({ w: board.w, h: board.h });
  const focusRef = useRef(focus);
  focusRef.current = focus;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const press = useRef<{ t: ReturnType<typeof setTimeout>; fired: boolean } | undefined>(undefined);
  const rng = Math.random;

  // 棋盘在宽/窄档位（12×8 ↔ 9×6）切换时，行内键会重排导致旧按钮被卸载：
  // 无论线性索引是否越界，把原坐标夹进新尺寸并把盘内焦点恢复到对应有效格。
  useLayoutEffect(() => {
    const prev = prevDims.current;
    if (prev.w === board.w && prev.h === board.h) return;
    prevDims.current = { w: board.w, h: board.h };
    const cur = focusRef.current;
    const nextX = Math.min(cur % prev.w, board.w - 1);
    const nextY = Math.min(Math.floor(cur / prev.w), board.h - 1);
    const next = nextY * board.w + nextX;
    setFocus(next);
    if (gridHadFocus.current) {
      refs.current[next]?.focus();
    }
  }, [board.w, board.h]);

  const apply = (next: Board, opened: number[], origin: number) => {
    setBoard(next);
    setJustOpened({ set: new Set(opened), origin });
    if (next.state === "lost") ctl.sfx("boom");
    else if (next.state === "won" && board.state === "playing") {
      ctl.sfx("win");
      setWins(addCount("mines"));
    } else if (opened.length > 0) ctl.tileSfx(opened.length);
  };

  const flag = (i: number) => {
    let toggled: boolean | undefined;
    setBoard((prev) => {
      const c = prev.cells[i];
      if (prev.state !== "playing" || !c || c.open) return prev;
      toggled = !c.flag;
      return toggleFlag(prev, i);
    });
    setJustOpened({ set: EMPTY_SET, origin: -1 });
    if (toggled !== undefined) ctl.flagSfx(toggled);
  };

  const open = (i: number) => {
    const c = board.cells[i];
    // 本局已经结束（赢或触雷）：再点不翻格、不响、不记胜局，要点「换一局」
    if (!c || board.state !== "playing") return;
    if (flagMode && !c.open) {
      flag(i);
      return;
    }
    const r = c.open ? chord(board, i, rng) : reveal(board, i, rng);
    apply(r.board, r.opened, i);
  };

  const cancelPress = () => {
    if (press.current) clearTimeout(press.current.t);
    press.current = undefined;
  };

  // 离开（换游戏、卸载）时取消还没到点的长按，旧操作不改新状态
  useEffect(
    () => () => {
      if (press.current) clearTimeout(press.current.t);
    },
    [],
  );

  const lostOrder = board.state === "lost" ? mineReveal(board) : [];
  const ox = justOpened.origin >= 0 ? justOpened.origin % board.w : 0;
  const oy = justOpened.origin >= 0 ? Math.floor(justOpened.origin / board.w) : 0;

  const move = (i: number, e: KeyboardEvent) => {
    const x = i % board.w;
    const y = Math.floor(i / board.w);
    const to: Record<string, number> = {
      ArrowLeft: x > 0 ? i - 1 : i,
      ArrowRight: x < board.w - 1 ? i + 1 : i,
      ArrowUp: y > 0 ? i - board.w : i,
      ArrowDown: y < board.h - 1 ? i + board.w : i,
    };
    if (e.key in to) {
      e.preventDefault();
      const n = to[e.key] as number;
      setFocus(n);
      refs.current[n]?.focus();
    } else if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      flag(i);
    }
  };

  const status =
    board.state === "lost"
      ? "触雷，本局结束"
      : board.state === "won"
        ? "全部排除"
        : `剩余旗 ${flagsLeft(board)}`;

  return (
    <>
      <div className={`${P}-stage`}>
        <div className={`${P}-mines-tray`}>
          <table
            ref={tableRef}
            className={`${P}-mines`}
            aria-label="扫雷"
            data-testid="mine-grid"
            style={{ "--w": board.w, "--h": board.h } as CSSProperties}
            onFocus={() => {
              gridHadFocus.current = true;
            }}
            onBlur={(e) => {
              // 节点因棋盘换尺寸刚被卸载时 target 不在文档内，不误清 gridHadFocus
              if (!e.target.isConnected) return;
              if (!tableRef.current?.contains(e.relatedTarget as Node | null)) {
                gridHadFocus.current = false;
              }
            }}
          >
            <tbody>
              {Array.from({ length: board.h }, (_, y) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: 行号就是身份
                <tr key={y}>
                  {board.cells.slice(y * board.w, (y + 1) * board.w).map((c, x) => {
                    const i = y * board.w + x;
                    const showMine = board.state === "lost" && c.mine;
                    const wrongFlag = board.state === "lost" && c.flag && !c.mine;
                    const shown = c.open || showMine;
                    const isJustOpen = justOpened.set.has(i);
                    const label = wrongFlag
                      ? "插错的旗"
                      : c.flag && !showMine
                        ? "旗"
                        : shown
                          ? c.mine
                            ? "雷"
                            : c.n > 0
                              ? `${c.n}`
                              : "空"
                          : "未翻开";
                    const mineStep = lostOrder.indexOf(i);
                    const openSteps = isJustOpen
                      ? Math.min(Math.round(Math.hypot(x - ox, y - oy) * 0.5), 6)
                      : 0;
                    const delayStyle =
                      isJustOpen && openSteps > 0
                        ? ({
                            animationDelay: `calc(var(--sixtyfourth) * ${openSteps})`,
                          } as CSSProperties)
                        : mineStep >= 0
                          ? ({
                              animationDelay: `calc(var(--sixtyfourth) * ${Math.min(mineStep + 1, 10)})`,
                            } as CSSProperties)
                          : undefined;

                    return (
                      <td key={i}>
                        <button
                          ref={(el) => {
                            refs.current[i] = el;
                          }}
                          type="button"
                          className={`${P}-cell`}
                          tabIndex={i === safeFocus ? 0 : -1}
                          aria-label={`第 ${y + 1} 行第 ${x + 1} 列，${label}`}
                          data-open={c.open || undefined}
                          data-flag={(c.flag && !showMine && !wrongFlag) || undefined}
                          data-wrong-flag={wrongFlag || undefined}
                          data-just-open={isJustOpen || undefined}
                          data-mine={showMine ? (i === board.boom ? "boom" : "mine") : undefined}
                          data-n={c.open && !c.mine && c.n > 0 ? c.n : undefined}
                          style={delayStyle}
                          onFocus={() => setFocus(i)}
                          onKeyDown={withImeGuard((e: KeyboardEvent) => move(i, e))}
                          onClick={() => {
                            if (press.current?.fired) {
                              press.current = undefined;
                              return;
                            }
                            open(i);
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            flag(i);
                          }}
                          onPointerDown={(e) => {
                            if (e.pointerType === "mouse") return;
                            cancelPress();
                            press.current = {
                              fired: false,
                              t: setTimeout(() => {
                                if (press.current) press.current.fired = true;
                                flag(i);
                              }, 420),
                            };
                          }}
                          onPointerUp={() => {
                            if (press.current) clearTimeout(press.current.t);
                          }}
                          onPointerCancel={() => press.current && clearTimeout(press.current.t)}
                        >
                          {wrongFlag ? (
                            <Icon icon={X} />
                          ) : c.flag && !showMine ? (
                            <Icon icon={Flag} />
                          ) : showMine ? (
                            <Icon icon={Bomb} />
                          ) : c.open && c.n > 0 ? (
                            c.n
                          ) : null}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className={`${P}-foot`}>
        <span className={`${P}-status`} data-state={board.state}>
          {status} · 已排除 {wins} 局
        </span>
        <div className={`${P}-foot-actions`}>
          <button
            type="button"
            className={`${P}-flag-toggle`}
            aria-pressed={flagMode}
            title="切换点击插旗（桌面也可右键或按 F）"
            onClick={() => setFlagMode((m) => !m)}
          >
            <Icon icon={Flag} />
            <span>{flagMode ? "插旗中" : "插旗"}</span>
          </button>
          <button
            type="button"
            className={`${P}-link`}
            data-emph={board.state !== "playing" || undefined}
            onClick={() => {
              cancelPress();
              setFlagMode(false);
              setJustOpened({ set: EMPTY_SET, origin: -1 });
              setBoard(fresh());
            }}
          >
            换一局
          </button>
        </div>
      </div>
    </>
  );
}
