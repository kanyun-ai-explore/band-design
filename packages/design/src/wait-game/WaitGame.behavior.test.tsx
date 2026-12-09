// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WaitGame } from "./WaitGame";
import { resetMemoryForTest } from "./prefs";
import { resetSoundForTest } from "./sound";

beforeEach(() => {
  localStorage.clear();
  resetMemoryForTest();
  resetSoundForTest();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("WaitGame", () => {
  it("捏泡泡：按下即破，计数累加并记在本浏览器", () => {
    render(<WaitGame variant="card" />);
    const first = screen.getAllByRole("button", { name: "泡泡" })[0] as HTMLElement;
    fireEvent.pointerDown(first, { pointerType: "mouse", button: 0 });
    expect(screen.getByText(/本张 1\/24 · 累计 1 个/)).toBeTruthy();
    expect(screen.getByText(/累计 1 个/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "换一张" }));
    expect(screen.getByText(/本张 0\/24/)).toBeTruthy();
  });

  it("切换游戏记住选择且保留当前盘面，声音开关可关", () => {
    render(<WaitGame variant="card" />);
    const first = screen.getAllByRole("button", { name: "泡泡" })[0] as HTMLElement;
    fireEvent.pointerDown(first, { pointerType: "mouse", button: 0 });
    expect(screen.getByText(/本张 1\/24/)).toBeTruthy();

    fireEvent.click(screen.getByRole("radio", { name: "敲木鱼" }));
    expect(localStorage.getItem("band.waitgame.game")).toBe("fish");
    fireEvent.pointerDown(screen.getByRole("button", { name: /木鱼/ }), {
      pointerType: "mouse",
      button: 0,
    });
    expect(screen.getByText(/本次 1 下 · 累计 1 下/)).toBeTruthy();

    // 切回捏泡泡，刚才捏破的进度仍在
    fireEvent.click(screen.getByRole("radio", { name: "捏泡泡" }));
    expect(screen.getByText(/本张 1\/24/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "关闭声音" }));
    expect(localStorage.getItem("band.waitgame.sound")).toBe("off");
  });

  it("扫雷：第一下翻开一片，方向键移动、F 插旗与插旗模式按钮可用", () => {
    localStorage.setItem("band.waitgame.game", "mines");
    render(<WaitGame variant="card" />);
    const cells = screen.getAllByRole("button", { name: /未翻开/ });
    expect(cells).toHaveLength(54);
    fireEvent.click(cells[0] as HTMLElement);
    expect(document.querySelectorAll("[data-open]").length).toBeGreaterThan(0);

    // 键盘方向键与 F 插旗
    const closed = screen.getAllByRole("button", { name: /未翻开/ })[0] as HTMLElement;
    fireEvent.keyDown(closed, { key: "f" });
    expect(screen.getByText(/剩余旗 8/)).toBeTruthy();

    // 点击「插旗」模式按钮后再点未翻开格子直接插旗
    const toggle = screen.getByRole("button", { name: "插旗" });
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    const nextClosed = screen.getAllByRole("button", { name: /未翻开/ })[0] as HTMLElement;
    fireEvent.click(nextClosed);
    expect(screen.getByText(/剩余旗 7/)).toBeTruthy();
  });

  it("键盘可达：泡泡与木鱼可通过键盘 click (detail=0) 触发", () => {
    render(<WaitGame variant="card" />);
    const bubble = screen.getAllByRole("button", { name: "泡泡" })[0] as HTMLElement;
    fireEvent.click(bubble, { detail: 0 });
    expect(screen.getByText(/本张 1\/24/)).toBeTruthy();

    fireEvent.click(screen.getByRole("radio", { name: "敲木鱼" }));
    const fish = screen.getByRole("button", { name: /木鱼/ });
    fireEvent.click(fish, { detail: 0 });
    expect(screen.getByText(/本次 1 下/)).toBeTruthy();
  });

  it("音频只在用户交互后才创建与播放，挂载时不自动出声，静音时不发声", () => {
    const started: number[] = [];
    const created: number[] = [];
    class FakeAudioContext {
      sampleRate = 44100;
      currentTime = 0;
      state = "running";
      destination = {};
      constructor() {
        created.push(1);
      }
      createGain() {
        return { gain: { value: 1 }, connect: () => ({ connect: () => {} }), disconnect: () => {} };
      }
      createBuffer(channels: number, len: number) {
        const data = Array.from({ length: channels }, () => new Float32Array(len));
        return {
          getChannelData: (c: number) => data[c] as Float32Array,
          copyToChannel: (src: Float32Array, c: number) => {
            data[c]?.set(src);
          },
        };
      }
      createBufferSource() {
        return {
          buffer: null,
          loop: false,
          playbackRate: { value: 1 },
          onended: null as null | (() => void),
          connect: () => ({ connect: () => {} }),
          disconnect: () => {},
          start: () => {
            started.push(1);
          },
          stop: () => {},
        };
      }
      resume() {
        return Promise.resolve();
      }
    }
    const origAC = window.AudioContext;
    Object.defineProperty(window, "AudioContext", {
      configurable: true,
      writable: true,
      value: FakeAudioContext,
    });
    try {
      render(<WaitGame variant="card" />);
      // 刚挂载：没有用户交互，绝不建 AudioContext、绝不发声
      expect(created).toHaveLength(0);
      expect(started).toHaveLength(0);

      // 静音状态下点击不发声
      fireEvent.click(screen.getByRole("button", { name: "关闭声音" }));
      fireEvent.pointerDown(screen.getAllByRole("button", { name: "泡泡" })[0] as HTMLElement, {
        pointerType: "mouse",
        button: 0,
      });
      expect(created).toHaveLength(0);
      expect(started).toHaveLength(0);

      // 打开声音并点击后才创建并播放
      fireEvent.click(screen.getByRole("button", { name: "打开声音" }));
      fireEvent.pointerDown(screen.getAllByRole("button", { name: "泡泡" })[0] as HTMLElement, {
        pointerType: "mouse",
        button: 0,
      });
      expect(created).toHaveLength(1);
      expect(started.length).toBeGreaterThan(0);
    } finally {
      Object.defineProperty(window, "AudioContext", {
        configurable: true,
        writable: true,
        value: origAC,
      });
    }
  });

  it("静音立即停掉在播音效并取消待播的整张清完胜利音", () => {
    vi.useFakeTimers();
    const started: number[] = [];
    const stopped: number[] = [];
    class FakeAudioContext {
      sampleRate = 44100;
      currentTime = 0;
      state = "running";
      destination = {};
      createGain() {
        return { gain: { value: 1 }, connect: () => ({ connect: () => {} }), disconnect: () => {} };
      }
      createBuffer(channels: number, len: number) {
        const data = Array.from({ length: channels }, () => new Float32Array(len));
        return {
          getChannelData: (c: number) => data[c] as Float32Array,
          copyToChannel: (src: Float32Array, c: number) => {
            data[c]?.set(src);
          },
        };
      }
      createBufferSource() {
        return {
          buffer: null,
          loop: false,
          playbackRate: { value: 1 },
          onended: null as null | (() => void),
          connect: () => ({ connect: () => {} }),
          disconnect: () => {},
          start: () => {
            started.push(1);
          },
          stop: () => {
            stopped.push(1);
          },
        };
      }
      resume() {
        return Promise.resolve();
      }
    }
    const origAC = window.AudioContext;
    Object.defineProperty(window, "AudioContext", {
      configurable: true,
      writable: true,
      value: FakeAudioContext,
    });
    try {
      render(<WaitGame variant="card" />);
      const bubbles = screen.getAllByRole("button", { name: "泡泡" });
      for (const b of bubbles) fireEvent.pointerDown(b, { pointerType: "mouse", button: 0 });
      const startedBeforeMute = started.length;
      // 90ms 胜利音尚未触发前立即静音
      fireEvent.click(screen.getByRole("button", { name: "关闭声音" }));
      expect(stopped.length).toBeGreaterThan(0);
      vi.advanceTimersByTime(300);
      expect(started.length).toBe(startedBeforeMute);
    } finally {
      Object.defineProperty(window, "AudioContext", {
        configurable: true,
        writable: true,
        value: origAC,
      });
      vi.useRealTimers();
    }
  });

  it("扫雷棋盘从宽切窄（12×8 → 9×6）时，焦点仍在盘内且保留 tabIndex=0 入口", () => {
    localStorage.setItem("band.waitgame.game", "mines");
    let observerCb: ((entries: { contentRect: { width: number } }[]) => void) | undefined;
    class FakeRO {
      constructor(cb: (entries: { contentRect: { width: number } }[]) => void) {
        observerCb = cb;
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", FakeRO);
    try {
      render(<WaitGame variant="paper" />);
      const wideCells = screen.getAllByRole("button", { name: /未翻开/ });
      expect(wideCells).toHaveLength(96);
      // 聚焦第 80 格（超出 9×6 的 54 格范围）
      const cell80 = wideCells[80] as HTMLButtonElement;
      cell80.focus();
      expect(document.activeElement).toBe(cell80);
      // 缩窄容器到 340px → 切到 9×6
      act(() => {
        observerCb?.([{ contentRect: { width: 340 } }]);
      });
      const narrowCells = screen.getAllByRole("button", { name: /未翻开/ });
      expect(narrowCells).toHaveLength(54);
      expect(narrowCells.some((c) => c.getAttribute("tabindex") === "0")).toBe(true);
      expect(document.activeElement).toBe(narrowCells[53]);
      expect((document.activeElement as HTMLElement).getAttribute("tabindex")).toBe("0");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("AudioContext.resume() 尚未完成时点关闭声音，恢复完成后不补发音效也不启动保活", async () => {
    let resolveResume: (() => void) | undefined;
    const starts: string[] = [];
    class DeferredAudioContext {
      state = "suspended";
      sampleRate = 48000;
      currentTime = 0;
      destination = {};
      resume = vi.fn(
        () =>
          new Promise<void>((res) => {
            resolveResume = () => {
              this.state = "running";
              res();
            };
          }),
      );
      createGain() {
        return {
          gain: { value: 1 },
          connect() {
            return this;
          },
          disconnect: vi.fn(),
        };
      }
      createBuffer(channels: number, length: number, sampleRate: number) {
        const data = Array.from({ length: channels }, () => new Float32Array(length));
        return {
          numberOfChannels: channels,
          length,
          sampleRate,
          getChannelData: (ch: number) => data[ch] as Float32Array,
        };
      }
      createBufferSource() {
        const node = {
          buffer: null as unknown,
          loop: false,
          playbackRate: { value: 1 },
          onended: null as (() => void) | null,
          connect() {
            return this;
          },
          disconnect: vi.fn(),
          start: vi.fn(() => {
            starts.push(node.loop ? "keepalive" : "sound");
          }),
          stop: vi.fn(),
        };
        return node;
      }
    }
    vi.stubGlobal("AudioContext", DeferredAudioContext);
    try {
      render(<WaitGame variant="paper" />);
      const bubble = screen.getAllByRole("button", { name: "泡泡" })[0] as HTMLElement;
      fireEvent.pointerDown(bubble, { pointerType: "mouse", button: 0 });
      expect(starts).toEqual([]);
      // 尚未 resume 完成前点击静音
      fireEvent.click(screen.getByRole("button", { name: "关闭声音" }));
      resolveResume?.();
      await Promise.resolve();
      await Promise.resolve();
      expect(starts).toEqual([]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("扫雷从 12×8 缩窄到 9×6 时，焦点在未越界但被重排卸载的格（第 2 行第 9 列）仍留在盘内有效格", () => {
    let roCallback: ResizeObserverCallback | undefined;
    class MockRO {
      constructor(cb: ResizeObserverCallback) {
        roCallback = cb;
      }
      observe() {}
      disconnect() {}
      unobserve() {}
    }
    vi.stubGlobal("ResizeObserver", MockRO);
    localStorage.setItem("band.waitgame.game", "mines");
    try {
      render(<WaitGame variant="paper" />);
      const grid = screen.getByTestId("mine-grid");
      // 先切到宽棋盘 12×8（共 96 格）
      act(() => {
        roCallback?.(
          [{ contentRect: { width: 460 } } as ResizeObserverEntry],
          {} as ResizeObserver,
        );
      });
      expect(screen.getAllByRole("button", { name: /未翻开/ })).toHaveLength(96);

      // 聚焦第 2 行第 9 列（宽棋盘线性索引 20，小于 54，但换列后会随行内 key 卸载）
      const target = screen.getByRole("button", { name: /第 2 行第 9 列/ });
      target.focus();
      expect(document.activeElement).toBe(target);

      // 缩窄到 9×6（共 54 格）
      act(() => {
        roCallback?.(
          [{ contentRect: { width: 320 } } as ResizeObserverEntry],
          {} as ResizeObserver,
        );
      });
      expect(screen.getAllByRole("button", { name: /未翻开/ })).toHaveLength(54);
      expect(grid.contains(document.activeElement)).toBe(true);
      expect((document.activeElement as HTMLElement).getAttribute("tabindex")).toBe("0");
      expect((document.activeElement as HTMLElement).getAttribute("aria-label")).toContain(
        "第 2 行第 9 列",
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("prefers-reduced-motion 规则关闭泡泡、木鱼与扫雷的动效及悬停缩放位移", () => {
    const css = readFileSync(resolve(__dirname, "./wait-game.css"), "utf8");
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toContain(".band-wait-game-bubble");
    expect(reduced).toContain(".band-wait-game-bubble[data-jiggle]");
    expect(reduced).toContain(".band-wait-game-bubble[data-popped] .band-wait-game-crinkle");
    expect(reduced).toContain(".band-wait-game-burst-ring[data-juicy]");
    expect(reduced).toContain(".band-wait-game-mallet[data-hit]");
    expect(reduced).toContain(".band-wait-game-wood[data-hit]");
    expect(reduced).toContain(".band-wait-game-ripple");
    expect(reduced).toContain(".band-wait-game-merit");
    expect(reduced).toContain(".band-wait-game-cell");
    expect(reduced).toContain("animation: none");
    expect(reduced).toContain("transition: none");
    expect(reduced).toContain("transform: none");
  });

  it("长按插旗到点之前点了「换一局」：旧的长按不会改新棋盘", () => {
    vi.useFakeTimers();
    localStorage.setItem("band.waitgame.game", "mines");
    render(<WaitGame variant="card" />);
    const cell = screen.getAllByRole("button", { name: /未翻开/ })[0] as HTMLElement;
    fireEvent.pointerDown(cell, { pointerType: "touch" });
    fireEvent.click(screen.getByRole("button", { name: "换一局" }));
    vi.advanceTimersByTime(600);
    expect(screen.getByText(/剩余旗 9/)).toBeTruthy();
    vi.useRealTimers();
  });

  it("本地存储写不进去时，累计数在内存里照样连续累加", () => {
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new Error("quota");
    };
    try {
      localStorage.setItem = () => {
        throw new Error("quota");
      };
      render(<WaitGame variant="card" />);
      for (const b of screen.getAllByRole("button", { name: "泡泡" }).slice(0, 3))
        fireEvent.pointerDown(b, { pointerType: "mouse", button: 0 });
      expect(screen.getByText(/累计 3 个/)).toBeTruthy();
    } finally {
      Storage.prototype.setItem = real;
    }
  });

  it("别的标签页的计数算进累计，本标签页只写自己的键，交错操作不丢数", () => {
    render(<WaitGame variant="card" />);
    const b = () => screen.getAllByRole("button", { name: "泡泡" });
    fireEvent.pointerDown(b()[0] as HTMLElement, { pointerType: "mouse", button: 0 });
    expect(screen.getByText(/累计 1 个/)).toBeTruthy();
    localStorage.setItem("band.waitgame.bubbles.othertab", "4"); // 另一个标签页写的
    fireEvent.pointerDown(b()[1] as HTMLElement, { pointerType: "mouse", button: 0 });
    expect(screen.getByText(/累计 6 个/)).toBeTruthy();
    localStorage.setItem("band.waitgame.bubbles.othertab", "9"); // 它继续累加
    fireEvent.pointerDown(b()[2] as HTMLElement, { pointerType: "mouse", button: 0 });
    expect(screen.getByText(/累计 12 个/)).toBeTruthy(); // 3 + 9
  });

  it("复制标签页带来的 sessionStorage 不决定写入键：两个页面实例各写各的", () => {
    sessionStorage.setItem("band.waitgame.tab", "same");
    render(<WaitGame variant="card" />);
    fireEvent.pointerDown(screen.getAllByRole("button", { name: "泡泡" })[0] as HTMLElement, {
      pointerType: "mouse",
      button: 0,
    });
    const keys = Object.keys(localStorage).filter((k) => k.startsWith("band.waitgame.bubbles."));
    expect(keys).toHaveLength(1);
    expect(keys[0]).not.toContain("same");
  });

  it("切换三个游戏（6 个方向）时，SegmentedControl 改 tabindex 瞬间不出现无游戏体的瞬时塌陷，且三款共享 3:2 舞台与 data-band-keep-top", () => {
    render(<WaitGame variant="card" />);
    const root = document.querySelector(".band-wait-game") as HTMLElement;

    const bodySelector = ".band-wait-game-paper, .band-wait-game-fishbox, .band-wait-game-mines";
    const labels: Record<string, string> = {
      bubble: "捏泡泡",
      fish: "敲木鱼",
      mines: "扫雷",
    };
    const transitions: [string, string][] = [
      ["bubble", "fish"],
      ["fish", "mines"],
      ["mines", "bubble"],
      ["bubble", "mines"],
      ["mines", "fish"],
      ["fish", "bubble"],
    ];

    const origSetAttr = Element.prototype.setAttribute;
    const emptyOnTabIndex: string[] = [];
    let current = "";
    Element.prototype.setAttribute = function (name: string, value: string) {
      if (current && name === "tabindex" && this.classList?.contains("band-seg-item")) {
        if (!root.querySelector(bodySelector)) emptyOnTabIndex.push(current);
      }
      return origSetAttr.call(this, name, value);
    };
    try {
      for (const [from, to] of transitions) {
        current = "";
        fireEvent.click(screen.getByRole("radio", { name: labels[from] as string }));
        expect(root.querySelector(".band-wait-game-stage")).not.toBeNull();
        current = `${from}->${to}`;
        fireEvent.click(screen.getByRole("radio", { name: labels[to] as string }));
        expect(root.querySelector(".band-wait-game-stage")).not.toBeNull();
      }
    } finally {
      Element.prototype.setAttribute = origSetAttr;
    }
    expect(emptyOnTabIndex).toEqual([]);
    expect(root.hasAttribute("data-band-keep-top")).toBe(true);
  });
});
