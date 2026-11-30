/**
 * 内容页 md 里写的组件标签 → React 组件。标签名沿用旧 VitePress 站的 Vue 组件名，
 * md 原文两站共用，不改。
 */
import type { ComponentType, ReactNode } from "react";
import { DemoColorsBody } from "./demo-colors";
import { DemoLineupBody } from "./demo-lineup";
import { DemoRehearsalBody } from "./demo-rehearsal";
import { DemoRingBody } from "./demo-ring";
import { DemoTempoBody } from "./demo-tempo";
import { FoundationsWall } from "./foundations-wall";
import { Genres } from "./genres";
import { Instruments } from "./instruments";
import { LayoutMorph } from "./layout-morph";
import { Live } from "./live-demo";
import { Logos } from "./logos";
import { StatusGlyphs } from "./status-glyphs";
import { Tokens } from "./tokens";
import { TypeScale } from "./type-scale";

const DemoColors = (): ReactNode => <Live demo={DemoColorsBody} />;
const DemoRing = (): ReactNode => <Live demo={DemoRingBody} />;
const DemoTempo = (): ReactNode => <Live demo={DemoTempoBody} />;
const DemoLineup = (): ReactNode => <Live demo={DemoLineupBody} />;
const DemoRehearsal = (): ReactNode => <Live demo={DemoRehearsalBody} />;

// biome-ignore lint/suspicious/noExplicitAny: 各组件的 props 不同，md 解析出来的属性按标签名对上
export const EMBEDS: Record<string, ComponentType<any>> = {
  Tokens,
  StatusGlyphs,
  TypeScale,
  Logos,
  Genres,
  Instruments,
  DemoColors,
  DemoRing,
  DemoTempo,
  DemoLineup,
  DemoRehearsal,
  LayoutMorph,
  FoundationsWall,
};

export const EMBED_NAMES = Object.keys(EMBEDS);
