/**
 * 声音由 Web Audio 离线预合成并常驻立体声 PCM 缓冲：
 * - 不用外部音频素材；第一次由用户交互触发播放时才创建 AudioContext，绝不自动出声。
 * - 泡泡：4 类真实随机物理原型（classic / juicy / plush / double），柔和暖低通，不尖锐发涩。
 * - 木鱼：335Hz 空腔基频 + 750/794Hz 耦合木壳模态 + 软槌落点 + 1550Hz 暖低通，真实哑光实木质感。
 * - 硬件静音门保活：点击后以 -70 dBFS（16-bit 下约 10 LSB、人耳不可闻但非零）抖动维持 DAC 唤醒 30 秒，
 *   首次唤醒补 55ms 前置缓冲，解决 macOS / USB-C 有线耳机首击与停顿后吞音；静音、切标签或卸载即停。
 */

export type Sfx = "pop" | "pop-soft" | "knock" | "tick" | "flag" | "boom" | "win";
export type PopKind = "classic" | "juicy" | "plush" | "double";

interface Banks {
  pop: { kind: PopKind; buf: AudioBuffer }[];
  knock: AudioBuffer[];
  tick: AudioBuffer[];
  flagOn: AudioBuffer;
  flagOff: AudioBuffer;
  boom: AudioBuffer;
  win: AudioBuffer;
}

let ctx: AudioContext | undefined;
let master: GainNode | undefined;
let banks: Banks | undefined;
let ditherBuf: AudioBuffer | undefined;
let keepAlive: AudioBufferSourceNode | undefined;
let keepAliveActive = false;
let keepAliveStartedAt = 0;
let idleTimer: ReturnType<typeof setTimeout> | undefined;
let visibilityBound = false;
const activeNodes = new Set<{ src: AudioBufferSourceNode; g: GainNode }>();
const pendingTimers = new Set<ReturnType<typeof setTimeout>>();
/** 每次 `stopAllAudio()` 递增，作废尚未 resolve 的 `AudioContext.resume()` 或延迟播放回调。 */
let playEpoch = 0;

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function normalizeSamples(out: Float32Array, targetPeak = 0.92): Float32Array {
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    const a = Math.abs(out[i] ?? 0);
    if (a > peak) peak = a;
  }
  if (peak > 0) {
    const s = targetPeak / peak;
    for (let i = 0; i < out.length; i++) out[i] = (out[i] ?? 0) * s;
  }
  return out;
}

function biquadBP(input: Float32Array, sr: number, fc: number, q: number): Float32Array {
  const out = new Float32Array(input.length);
  const w0 = (2 * Math.PI * fc) / sr;
  const alpha = Math.sin(w0) / (2 * q);
  const cosw = Math.cos(w0);
  const b0 = alpha;
  const b2 = -alpha;
  const a0 = 1 + alpha;
  const a1 = -2 * cosw;
  const a2 = 1 - alpha;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x0 = input[i] ?? 0;
    const y0 = (b0 * x0 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    out[i] = y0;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
  }
  return out;
}

function biquadLP(input: Float32Array, sr: number, fc: number, q = Math.SQRT1_2): Float32Array {
  const out = new Float32Array(input.length);
  const w0 = (2 * Math.PI * fc) / sr;
  const alpha = Math.sin(w0) / (2 * q);
  const cosw = Math.cos(w0);
  const b0 = (1 - cosw) / 2;
  const b1 = 1 - cosw;
  const b2 = (1 - cosw) / 2;
  const a0 = 1 + alpha;
  const a1 = -2 * cosw;
  const a2 = 1 - alpha;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x0 = input[i] ?? 0;
    const y0 = (b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    out[i] = y0;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
  }
  return out;
}

function synthPopSamples(sr: number, kind: PopKind): Float32Array {
  const dur = kind === "double" ? 0.085 : 0.056;
  const len = Math.max(1, Math.floor(sr * dur));
  const rawSnap = new Float32Array(len);
  const out = new Float32Array(len);

  const addBurst = (
    startSec: number,
    scale: number,
    fBody: number,
    fSnap: number,
    decayBody: number,
    decaySnap: number,
  ) => {
    for (let i = 0; i < len; i++) {
      const dt = i / sr - startSec;
      if (dt < 0) continue;
      const w = Math.random() * 2 - 1;
      const atk = Math.min(1, dt / 0.0009);
      rawSnap[i] = (rawSnap[i] ?? 0) + w * atk * Math.exp(-dt / decaySnap) * scale;
      const fInst = fBody * (0.76 + 0.36 * Math.exp(-dt / 0.0045));
      const body =
        Math.sin(2 * Math.PI * fInst * dt) * Math.min(1, dt / 0.0012) * Math.exp(-dt / decayBody);
      const sub =
        Math.sin(2 * Math.PI * (fBody * 0.54) * dt) *
        Math.min(1, dt / 0.0016) *
        Math.exp(-dt / (decayBody * 1.25));
      out[i] = (out[i] ?? 0) + (body * 0.92 + sub * 0.36) * scale;
    }
    return fSnap;
  };

  let snapFc = 1350;
  let lpCut = 2600;
  if (kind === "juicy") {
    snapFc = addBurst(0.001, 1.15, rand(340, 430), rand(1450, 1850), 0.0062, 0.0036);
    lpCut = 3100;
  } else if (kind === "plush") {
    snapFc = addBurst(0.001, 0.95, rand(215, 285), rand(880, 1180), 0.0085, 0.0052);
    lpCut = 1850;
  } else if (kind === "double") {
    addBurst(0.001, 0.48, rand(250, 310), 950, 0.005, 0.0035);
    snapFc = addBurst(0.024, 1.05, rand(320, 410), rand(1350, 1750), 0.0065, 0.0038);
    lpCut = 2750;
  } else {
    snapFc = addBurst(0.001, 1.0, rand(275, 360), rand(1120, 1520), 0.0068, 0.0042);
    lpCut = 2450;
  }

  const shapedSnap = biquadBP(rawSnap, sr, snapFc, 0.85);
  for (let i = 0; i < len; i++) {
    out[i] = (out[i] ?? 0) + (shapedSnap[i] ?? 0) * 1.45;
  }
  const warm = biquadLP(out, sr, lpCut, 0.72);
  for (let i = 0; i < len; i++) {
    const fade = i > len - 48 ? (len - i) / 48 : 1;
    warm[i] = Math.tanh((warm[i] ?? 0) * 1.2) * fade;
  }
  const targetPeak = kind === "juicy" ? 0.95 : kind === "plush" ? 0.78 : 0.88;
  return normalizeSamples(warm, targetPeak);
}

function synthKnockSamples(sr: number, seed: number): Float32Array {
  const len = Math.max(1, Math.floor(sr * 0.24));
  const rawMallet = new Float32Array(len);
  const out = new Float32Array(len);
  const spread = (seed - 1.5) * 0.014;
  const fCavity = 335 * (1 + spread);
  const fWoodA = 750 * (1 + spread * 1.15);
  const fWoodB = fWoodA * 1.058;
  const fTap = 1320 * (1 + spread);

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    rawMallet[i] = (Math.random() * 2 - 1) * Math.exp(-t / 0.0032);
  }
  const malletThud = biquadBP(rawMallet, sr, 690, 1.3);

  let phCav = 0;
  let phA = 0;
  let phB = 0;
  let phTap = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const impactBend = 1 + 0.045 * Math.exp(-t / 0.004);
    phCav += (2 * Math.PI * fCavity * impactBend) / sr;
    phA += (2 * Math.PI * fWoodA * impactBend) / sr;
    phB += (2 * Math.PI * fWoodB * impactBend) / sr;
    phTap += (2 * Math.PI * fTap) / sr;

    const atk = Math.min(1, t / 0.0022);
    const cavity = Math.sin(phCav) * atk * Math.exp(-t / 0.052) * 0.72;
    const woodShell =
      (Math.sin(phA) * 0.62 + Math.sin(phB) * 0.38) * atk * Math.exp(-t / 0.03) * 0.92;
    const woodEdge = Math.sin(phTap) * atk * Math.exp(-t / 0.0085) * 0.24;
    out[i] = cavity + woodShell + woodEdge + (malletThud[i] ?? 0) * 1.35;
  }
  const woody = biquadLP(out, sr, 1550, 0.75);
  for (let i = 0; i < len; i++) {
    const tailFade = i > len - 96 ? (len - i) / 96 : 1;
    woody[i] = Math.tanh((woody[i] ?? 0) * 1.15) * tailFade;
  }
  return normalizeSamples(woody, 0.9);
}

function synthTickSamples(sr: number, seed: number): Float32Array {
  const len = Math.max(1, Math.floor(sr * 0.045));
  const raw = new Float32Array(len);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) raw[i] = (Math.random() * 2 - 1) * Math.exp(-(i / sr) / 0.0025);
  const clack = biquadBP(raw, sr, 1900 + seed * 180, 1.4);
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const thock = Math.sin(2 * Math.PI * (340 + seed * 35) * t) * Math.exp(-t / 0.006) * 0.55;
    out[i] = Math.tanh(thock + (clack[i] ?? 0) * 1.8);
  }
  return normalizeSamples(out, 0.72);
}

function synthFlagSamples(sr: number, placed: boolean): Float32Array {
  const len = Math.max(1, Math.floor(sr * 0.065));
  const out = new Float32Array(len);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const f = placed
      ? 680 + 280 * (1 - Math.exp(-t / 0.018))
      : 520 - 130 * (1 - Math.exp(-t / 0.018));
    ph += (2 * Math.PI * f) / sr;
    out[i] = Math.sin(ph) * Math.min(1, t / 0.002) * Math.exp(-t / 0.02);
  }
  return normalizeSamples(out, 0.65);
}

function synthBoomSamples(sr: number): Float32Array {
  const len = Math.max(1, Math.floor(sr * 0.34));
  const out = new Float32Array(len);
  let ph = 0;
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const w = Math.random() * 2 - 1;
    ph += (2 * Math.PI * (40 + 95 * Math.exp(-t / 0.08))) / sr;
    lp += 0.06 * (w - lp);
    out[i] = Math.tanh(
      (Math.sin(ph) * Math.exp(-t / 0.11) * 0.8 + lp * Math.exp(-t / 0.08) * 1.4) * 1.2,
    );
  }
  return normalizeSamples(out, 0.9);
}

function synthWinSamples(sr: number): Float32Array {
  const len = Math.max(1, Math.floor(sr * 0.5));
  const out = new Float32Array(len);
  const notes = [
    { f: 523.25, at: 0 },
    { f: 659.25, at: 0.08 },
    { f: 783.99, at: 0.16 },
  ];
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let v = 0;
    for (const n of notes) {
      if (t >= n.at) {
        const dt = t - n.at;
        v += Math.sin(2 * Math.PI * n.f * dt) * Math.min(1, dt / 0.004) * Math.exp(-dt / 0.11);
      }
    }
    out[i] = v * 0.5;
  }
  return normalizeSamples(out, 0.78);
}

function toAudioBuf(c: AudioContext, samples: Float32Array): AudioBuffer {
  const buf = c.createBuffer(2, samples.length, c.sampleRate);
  if (typeof buf.copyToChannel === "function") {
    buf.copyToChannel(samples as Float32Array<ArrayBuffer>, 0);
    buf.copyToChannel(samples as Float32Array<ArrayBuffer>, 1);
  } else {
    buf.getChannelData(0).set(samples);
    buf.getChannelData(1).set(samples);
  }
  return buf;
}

function ensure(): AudioContext | undefined {
  if (typeof window === "undefined") return undefined;
  const C =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!C) return undefined;
  if (!ctx) {
    try {
      ctx = new C({ latencyHint: "interactive" });
      master = ctx.createGain();
      master.gain.value = 0.92;
      master.connect(ctx.destination);
      const sr = ctx.sampleRate || 44100;
      const popKinds: PopKind[] = [
        "classic",
        "classic",
        "classic",
        "classic",
        "classic",
        "classic",
        "juicy",
        "juicy",
        "juicy",
        "plush",
        "plush",
        "double",
      ];
      banks = {
        pop: popKinds.map((kind) => ({
          kind,
          buf: toAudioBuf(ctx as AudioContext, synthPopSamples(sr, kind)),
        })),
        knock: Array.from({ length: 4 }, (_, k) =>
          toAudioBuf(ctx as AudioContext, synthKnockSamples(sr, k)),
        ),
        tick: Array.from({ length: 4 }, (_, k) =>
          toAudioBuf(ctx as AudioContext, synthTickSamples(sr, k)),
        ),
        flagOn: toAudioBuf(ctx, synthFlagSamples(sr, true)),
        flagOff: toAudioBuf(ctx, synthFlagSamples(sr, false)),
        boom: toAudioBuf(ctx, synthBoomSamples(sr)),
        win: toAudioBuf(ctx, synthWinSamples(sr)),
      };
      if (!visibilityBound && typeof document !== "undefined") {
        visibilityBound = true;
        document.addEventListener("visibilitychange", () => {
          if (document.hidden) stopKeepAlive();
        });
      }
    } catch {
      ctx = undefined;
      master = undefined;
      banks = undefined;
      return undefined;
    }
  }
  return ctx;
}

function startKeepAlive(c: AudioContext): void {
  if (typeof document !== "undefined" && document.hidden) return;
  if (idleTimer !== undefined) clearTimeout(idleTimer);
  idleTimer = setTimeout(stopKeepAlive, 30_000);
  if (keepAliveActive) return;
  try {
    if (!ditherBuf) {
      const len = Math.max(1, Math.floor(c.sampleRate || 44100));
      ditherBuf = c.createBuffer(2, len, c.sampleRate || 44100);
      const l = ditherBuf.getChannelData(0);
      const r = ditherBuf.getChannelData(1);
      for (let i = 0; i < len; i++) {
        const s = (Math.random() * 2 - 1) * 0.00032;
        l[i] = s;
        r[i] = -s;
      }
    }
    const src = c.createBufferSource();
    src.buffer = ditherBuf;
    src.loop = true;
    src.connect(c.destination);
    src.start(0);
    keepAlive = src;
    keepAliveActive = true;
    keepAliveStartedAt = typeof performance !== "undefined" ? performance.now() : Date.now();
  } catch {
    /* 浏览器不支持或测试桩缺少部分接口时忽略保活 */
  }
}

export function stopKeepAlive(): void {
  if (idleTimer !== undefined) clearTimeout(idleTimer);
  idleTimer = undefined;
  if (!keepAliveActive || !keepAlive) return;
  try {
    keepAlive.stop();
    keepAlive.disconnect();
  } catch {
    /* 已停止 */
  }
  keepAlive = undefined;
  keepAliveActive = false;
  keepAliveStartedAt = 0;
}

export function stopAllAudio(): void {
  playEpoch += 1;
  for (const t of pendingTimers) clearTimeout(t);
  pendingTimers.clear();
  for (const entry of activeNodes) {
    try {
      entry.src.onended = null;
      entry.src.stop();
      entry.src.disconnect();
      entry.g.disconnect();
    } catch {
      /* 已停止 */
    }
  }
  activeNodes.clear();
  stopKeepAlive();
}

function playBuffer(buf: AudioBuffer, rate = 1, gainVal = 1, delayMs = 0): void {
  const c = ensure();
  if (!c || !master) return;
  const epoch = playEpoch;
  const fire = () => {
    if (epoch !== playEpoch) return;
    try {
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const wasAwake = keepAliveActive && now - keepAliveStartedAt >= 90;
      startKeepAlive(c);
      const startAt = wasAwake ? 0 : c.currentTime + 0.055;
      const src = c.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const g = c.createGain();
      g.gain.value = gainVal;
      src.connect(g).connect(master as GainNode);
      const entry = { src, g };
      activeNodes.add(entry);
      src.onended = () => {
        activeNodes.delete(entry);
        try {
          src.disconnect();
          g.disconnect();
        } catch {
          /* 已断开 */
        }
      };
      src.start(startAt);
    } catch {
      /* 忽略环境异常 */
    }
  };

  const trigger = () => {
    if (epoch !== playEpoch) return;
    if (c.state === "running") {
      fire();
    } else if (typeof c.resume === "function") {
      void c
        .resume()
        .then(fire)
        .catch(() => {});
    } else {
      fire();
    }
  };
  if (delayMs > 0) {
    const t = setTimeout(() => {
      pendingTimers.delete(t);
      trigger();
    }, delayMs);
    pendingTimers.add(t);
  } else trigger();
}

export function playPop(opts?: { intensity?: number; combo?: number }): PopKind {
  const c = ensure();
  if (!c || !banks) return "classic";
  const idx = Math.floor(Math.random() * banks.pop.length);
  const item = banks.pop[idx];
  if (!item) return "classic";
  const intensity = opts?.intensity ?? 1;
  const comboLift = Math.min((opts?.combo ?? 0) * 0.015, 0.14);
  const rate = rand(0.92, 1.09) + comboLift;
  playBuffer(item.buf, rate, 0.96 * intensity);
  vibrate(item.kind === "juicy" ? 12 : 7);
  return item.kind;
}

export function playTileOpen(count = 1): void {
  const c = ensure();
  if (!c || !banks) return;
  const taps = Math.min(Math.max(1, count), 4);
  for (let i = 0; i < taps; i++) {
    const buf = banks.tick[i % banks.tick.length];
    if (buf) playBuffer(buf, rand(0.96, 1.04), 0.85 / (1 + i * 0.22), i * 26);
  }
}

export function playFlag(placed: boolean): void {
  const c = ensure();
  if (!c || !banks) return;
  playBuffer(placed ? banks.flagOn : banks.flagOff, 1, 0.85);
}

export function play(kind: Sfx): void {
  const c = ensure();
  if (!c || !banks) return;
  switch (kind) {
    case "pop":
      playPop({ intensity: 1 });
      break;
    case "pop-soft":
      playPop({ intensity: 0.72 });
      break;
    case "knock": {
      const buf = banks.knock[Math.floor(Math.random() * banks.knock.length)];
      if (buf) playBuffer(buf, rand(0.98, 1.02), 0.95);
      vibrate(10);
      break;
    }
    case "tick":
      playTileOpen(1);
      break;
    case "flag":
      playFlag(true);
      break;
    case "boom":
      playBuffer(banks.boom, 1, 0.95);
      break;
    case "win":
      playBuffer(banks.win, 1, 0.9);
      break;
  }
}

export function vibrate(ms = 8): void {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* 不支持就算了 */
  }
}

/** 仅测试用：重置缓存的音频上下文。 */
export function resetSoundForTest(): void {
  stopAllAudio();
  ctx = undefined;
  master = undefined;
  banks = undefined;
  ditherBuf = undefined;
}
