// @vitest-environment jsdom
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { fitTextarea } from "./fit-textarea";

/** jsdom 不排版：按值的字数假一个 scrollHeight（每 10 个字一行，一行 26），副本也照这个量 */
beforeAll(() => {
  Object.defineProperty(HTMLTextAreaElement.prototype, "scrollHeight", {
    configurable: true,
    get(this: HTMLTextAreaElement) {
      return Math.max(1, Math.ceil(this.value.length / 10)) * 26;
    },
  });
  // jsdom 不排版，clientWidth 恒为 0；这里当它排上了版（宽 300）
  Object.defineProperty(HTMLTextAreaElement.prototype, "clientWidth", {
    configurable: true,
    get: () => 300,
  });
});
afterAll(() => {
  // biome-ignore lint/performance/noDelete: 还原 jsdom 的原型
  delete (HTMLTextAreaElement.prototype as { scrollHeight?: number }).scrollHeight;
  // biome-ignore lint/performance/noDelete: 同上
  delete (HTMLTextAreaElement.prototype as { clientWidth?: number }).clientWidth;
});

function box(value: string, placeholder: string): HTMLTextAreaElement {
  const host = document.createElement("div");
  const el = document.createElement("textarea");
  el.value = value;
  el.placeholder = placeholder;
  host.append(el);
  document.body.append(host);
  return el;
}

describe("fitTextarea（不支持 field-sizing 时的自动长高）", () => {
  it("空着时按提示语的行数定高；正文框自己的值从没被写过，副本量完就撤", () => {
    const el = box("", "想做点什么？比如「给五年级做一个分数的意义的教具」");
    const set = vi.spyOn(el, "value", "set");
    fitTextarea(el);
    expect(el.style.height).toBe("78px");
    expect(el.value).toBe("");
    expect(set).not.toHaveBeenCalled();
    expect(el.parentElement?.querySelectorAll("textarea")).toHaveLength(1);
  });

  it("提示语和宽度没变时不再插副本（不触发 DOM 变动），高照旧", () => {
    const el = box("", "想做点什么？比如「给五年级做一个分数的意义的教具」");
    fitTextarea(el);
    const host = el.parentElement as HTMLElement;
    const append = vi.spyOn(host, "append");
    fitTextarea(el);
    expect(append).not.toHaveBeenCalled();
    expect(el.style.height).toBe("78px");
    el.placeholder = "短";
    fitTextarea(el);
    expect(append).toHaveBeenCalledTimes(1);
  });

  it("还没排上版（宽 0）时不插副本，按自己的高", () => {
    const el = box("", "想做点什么？比如「给五年级做一个分数的意义的教具」");
    Object.defineProperty(el, "clientWidth", { configurable: true, get: () => 0 });
    const append = vi.spyOn(el.parentElement as HTMLElement, "append");
    fitTextarea(el);
    expect(append).not.toHaveBeenCalled();
    expect(el.style.height).toBe("26px");
  });

  it("有内容时按内容定高，不看提示语", () => {
    const el = box("做个教具", "想做点什么？比如「给五年级做一个分数的意义的教具」");
    fitTextarea(el);
    expect(el.style.height).toBe("26px");
  });

  it("最高 240", () => {
    const el = box("字".repeat(200), "");
    fitTextarea(el);
    expect(el.style.height).toBe("240px");
  });
});
