import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

/**
 * 设置导航头里的面包屑：导航栏 216 宽、自己 overflow: auto；头部是它的网格子项，min-width 缺省是 auto，
 * 会按长项目名撑到 481 宽，项目名按钮上的省略号永远轮不到，名字被导航栏硬切、导航栏还能横着滚。
 * jsdom 不排版，这里钉样式规则本身。
 */
const css = readFileSync(new URL("./settings.css", import.meta.url), "utf8");
const block = (selector: string) => {
  const at = css.indexOf(`\n${selector} {`);
  expect(at, selector).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf("}", at));
};

it("导航头和面包屑能收窄到导航栏宽，长项目名走省略号", () => {
  expect(block(".band-sf-head")).toMatch(/min-width:\s*0/);
  expect(block(".band-sf-crumb")).toMatch(/min-width:\s*0/);
});

it("字段行提示里的链接看得出是链接（.field-note 在 Band Design 里没有 a 的规则）", () => {
  expect(css).toMatch(
    /\.band-sf-fld \.field-note a,[\s\S]*?color: var\(--accent-text\);\s*text-decoration: underline;/,
  );
});

it("行的元信息与表单里的长串（模型名、端点）窄屏照样折行：规则随组件在包里，不留在设置页私有样式", () => {
  expect(block(".band-sf-row-m > span")).toMatch(/min-width:\s*0;\s*overflow-wrap: anywhere/);
  expect(block(".band-sf-form code")).toMatch(/overflow-wrap: anywhere/);
});

it("行尾的下拉不把操作列撑满整行，确认小框浮起不进行内排版（选用表换模型时标题列被挤成一字一行）", () => {
  // 操作列是 grid 的 auto 列：.field 缺省 width: 100%、长选项按内容算宽，再加 340 宽的 .pop，标题列被挤到 0
  // （Chromium 实测：改前标题列 0 宽、行高 1055；改后 351 宽、行高 74）
  expect(block(".band-sf-row > .band-sf-acts > .field")).toMatch(/width:\s*auto/);
  expect(block(".band-sf-row > .band-sf-acts > .field")).toMatch(/max-width:/);
  expect(block(".band-sf-row > .band-sf-acts > .pop")).toMatch(/position:\s*absolute/);
  expect(block(".band-sf-row > .band-sf-acts > .pop")).toMatch(/right:\s*0/);
  expect(block(".band-sf-row > .band-sf-acts")).toMatch(/position:\s*relative/);
});

it("选项块是里面 sr-only 单选框的定位祖先（窄屏触屏点档位不误关抽屉）", () => {
  expect(block(".band-sf-blk")).toMatch(/position:\s*relative/);
});
