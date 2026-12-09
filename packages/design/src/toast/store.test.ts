/**
 * Toast 的规则（样张 §5）：成功 4 秒自己收、鼠标停上去先不收、错误不自己走、进行中做完在同一条里变、
 * 同时最多三条。组件怎么画见 ToastHost.test.tsx；跟宿主装在一起的样子见 toast.testbed.test.tsx。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  LEAVE_MS,
  MAX_TOASTS,
  OK_MS,
  dismissAllToasts,
  dismissToast,
  pauseToast,
  resumeToast,
  setToastPageHidden,
  syncToastPause,
  toast,
  toastsSnapshot,
} from "./store";

beforeEach(() => {
  vi.useFakeTimers();
  dismissAllToasts();
});

afterEach(() => {
  dismissAllToasts();
  vi.useRealTimers();
});

describe("toast 的时长", () => {
  it("成功 4 秒自己收；鼠标停上去先不收，移开后 2 秒再收", () => {
    const id = toast({ text: "已保存" });
    expect(toastsSnapshot().map((t) => t.text)).toEqual(["已保存"]);

    vi.advanceTimersByTime(OK_MS - 1);
    expect(toastsSnapshot()).toHaveLength(1);

    pauseToast(id);
    vi.advanceTimersByTime(60_000);
    expect(toastsSnapshot()).toHaveLength(1);

    resumeToast(id);
    vi.advanceTimersByTime(LEAVE_MS - 1);
    expect(toastsSnapshot()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(toastsSnapshot()).toHaveLength(0);
  });

  it("错误不自己走，等到动作或关掉", () => {
    toast({ kind: "bad", text: "导出失败", action: { label: "重试", onClick: () => {} } });
    vi.advanceTimersByTime(5 * 60_000);
    expect(toastsSnapshot()).toHaveLength(1);
  });

  it("暂停中原地变成勾不重新计时；离开后再留两秒", () => {
    const id = toast({ kind: "busy", text: "合并中" });
    pauseToast(id, "focus");
    toast({ id, kind: "ok", text: "合并好了" });
    vi.advanceTimersByTime(5 * 60_000);
    expect(toastsSnapshot()).toHaveLength(1);
    resumeToast(id, "focus");
    vi.advanceTimersByTime(LEAVE_MS);
    expect(toastsSnapshot()).toHaveLength(0);
  });

  it("指针与焦点两个来源：走一个还暂停，两个都走才计时", () => {
    const id = toast({ text: "已保存" });
    pauseToast(id, "pointer");
    pauseToast(id, "focus");
    resumeToast(id, "pointer");
    vi.advanceTimersByTime(60_000);
    expect(toastsSnapshot()).toHaveLength(1);
    resumeToast(id, "focus");
    vi.advanceTimersByTime(LEAVE_MS);
    expect(toastsSnapshot()).toHaveLength(0);
  });

  it("行重挂对齐暂停：没暂停的不重置 4 秒计时", () => {
    const id = toast({ text: "已保存" });
    vi.advanceTimersByTime(OK_MS / 2);
    syncToastPause(id, { pointer: false, focus: false });
    vi.advanceTimersByTime(OK_MS / 2 - 1);
    expect(toastsSnapshot()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(toastsSnapshot()).toHaveLength(0);
  });

  it("行重挂对齐暂停：原来暂停、现在没了才按离开再留两秒；还暂停着就不动", () => {
    const paused = toast({ text: "甲" });
    pauseToast(paused, "pointer");
    syncToastPause(paused, { pointer: true, focus: false });
    vi.advanceTimersByTime(60_000);
    expect(toastsSnapshot().some((t) => t.id === paused)).toBe(true);

    syncToastPause(paused, { pointer: false, focus: false });
    vi.advanceTimersByTime(LEAVE_MS);
    expect(toastsSnapshot().some((t) => t.id === paused)).toBe(false);
  });

  it("进行中不自己走；同一个 id 再调一次变成勾，并开始计时", () => {
    const id = toast({ kind: "busy", text: "正在合并三个镜头…" });
    vi.advanceTimersByTime(60_000);
    expect(toastsSnapshot()[0]?.kind).toBe("busy");

    toast({ id, kind: "ok", text: "合并好了", detail: "3 个镜头并成 1 条" });
    expect(toastsSnapshot()).toHaveLength(1);
    expect(toastsSnapshot()[0]).toMatchObject({ kind: "ok", text: "合并好了" });

    vi.advanceTimersByTime(OK_MS);
    expect(toastsSnapshot()).toHaveLength(0);
  });
});

describe("三条上限", () => {
  it("第四条挤掉最早的一条", () => {
    toast({ text: "一" });
    toast({ text: "二" });
    toast({ text: "三" });
    toast({ text: "四" });
    expect(toastsSnapshot().map((t) => t.text)).toEqual(["二", "三", "四"]);
  });

  it("进行中的先留着：挤掉最早的不是进行中的那条", () => {
    toast({ kind: "busy", text: "一" });
    toast({ text: "二" });
    toast({ text: "三" });
    toast({ text: "四" });
    expect(toastsSnapshot().map((t) => t.text)).toEqual(["一", "三", "四"]);
  });

  it("全是进行中时挤掉最早的一条", () => {
    for (const text of ["一", "二", "三", "四"]) toast({ kind: "busy", text });
    expect(toastsSnapshot().map((t) => t.text)).toEqual(["二", "三", "四"]);
    expect(toastsSnapshot()).toHaveLength(MAX_TOASTS);
  });

  it("三条进行中时第四条完成：留下的正是这条完成（先挤后进，不挤掉刚来的）", () => {
    toast({ kind: "busy", text: "一" });
    toast({ kind: "busy", text: "二" });
    toast({ kind: "busy", text: "三" });
    toast({ kind: "ok", text: "导出完成" });
    expect(toastsSnapshot().map((t) => t.text)).toEqual(["二", "三", "导出完成"]);
  });

  it("被挤掉那条的计时器不再误收同 id 的新 toast", () => {
    toast({ id: "save", text: "已保存" });
    toast({ text: "甲" });
    toast({ text: "乙" });
    toast({ text: "丙" }); // 挤掉 "save"
    expect(toastsSnapshot().some((t) => t.id === "save")).toBe(false);
    toast({ id: "save", kind: "busy", text: "重试中…" });
    vi.advanceTimersByTime(OK_MS);
    expect(toastsSnapshot().some((t) => t.id === "save")).toBe(true);
  });
});

describe("收起", () => {
  it("dismissToast 只收那一条，dismissAllToasts 清干净", () => {
    const a = toast({ text: "甲" });
    toast({ text: "乙" });
    dismissToast(a);
    expect(toastsSnapshot().map((t) => t.text)).toEqual(["乙"]);
    dismissAllToasts();
    expect(toastsSnapshot()).toHaveLength(0);
    // 已经收掉的再收一次不报错
    dismissToast(a);
  });

  it("订阅方拿到的是同一份快照，没变时引用不变", () => {
    const before = toastsSnapshot();
    expect(toastsSnapshot()).toBe(before);
    toast({ text: "甲" });
    const after = toastsSnapshot();
    expect(after).not.toBe(before);
    expect(toastsSnapshot()).toBe(after);
  });
});

describe("toast 在页面隐藏时暂停", () => {
  afterEach(() => setToastPageHidden(false));

  it("进行中的在隐藏期间做完变成勾，不在后台悄悄收掉（先有再隐藏）", () => {
    const id = toast({ kind: "busy", text: "导出中" });
    setToastPageHidden(true);
    toast({ id, kind: "ok", text: "已导出" });
    vi.advanceTimersByTime(60_000);
    expect(toastsSnapshot().map((t) => t.text)).toEqual(["已导出"]);
    setToastPageHidden(false);
    vi.advanceTimersByTime(OK_MS);
    expect(toastsSnapshot()).toHaveLength(0);
  });

  it("进行中的在隐藏期间做完变成勾，不在后台悄悄收掉（先隐藏再弹）", () => {
    setToastPageHidden(true);
    const id = toast({ kind: "busy", text: "导出中" });
    toast({ id, kind: "ok", text: "已导出" });
    vi.advanceTimersByTime(60_000);
    expect(toastsSnapshot().map((t) => t.text)).toEqual(["已导出"]);
    setToastPageHidden(false);
    vi.advanceTimersByTime(OK_MS);
    expect(toastsSnapshot()).toHaveLength(0);
  });

  it("隐藏后不收，回来接着走剩下的（不是重新数 4 秒）", () => {
    const id = toast({ text: "已复制" });
    vi.advanceTimersByTime(1000);
    setToastPageHidden(true);
    vi.advanceTimersByTime(10 * 60_000);
    expect(toastsSnapshot().map((t) => t.id)).toEqual([id]);
    setToastPageHidden(false);
    vi.advanceTimersByTime(OK_MS - 1000 - 1);
    expect(toastsSnapshot()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(toastsSnapshot()).toHaveLength(0);
  });

  it("隐藏期间才弹的成功回执也不开始计时，回来后走满 4 秒", () => {
    setToastPageHidden(true);
    toast({ text: "后台完成" });
    vi.advanceTimersByTime(60_000);
    expect(toastsSnapshot()).toHaveLength(1);
    setToastPageHidden(false);
    vi.advanceTimersByTime(OK_MS - 1);
    expect(toastsSnapshot()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(toastsSnapshot()).toHaveLength(0);
  });

  it("隐藏与指针各算各的：页面回来时指针还在就继续停；指针先走、页面后回来按「再留 2 秒」", () => {
    const a = toast({ text: "甲" });
    pauseToast(a, "pointer");
    setToastPageHidden(true);
    setToastPageHidden(false);
    vi.advanceTimersByTime(60_000);
    expect(toastsSnapshot()).toHaveLength(1);
    resumeToast(a, "pointer");
    vi.advanceTimersByTime(LEAVE_MS - 1);
    expect(toastsSnapshot()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(toastsSnapshot()).toHaveLength(0);

    const b = toast({ text: "乙" });
    pauseToast(b, "pointer");
    setToastPageHidden(true);
    resumeToast(b, "pointer");
    vi.advanceTimersByTime(60_000);
    expect(toastsSnapshot()).toHaveLength(1);
    setToastPageHidden(false);
    vi.advanceTimersByTime(LEAVE_MS - 1);
    expect(toastsSnapshot()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(toastsSnapshot()).toHaveLength(0);
  });

  it("行重挂对齐指针 / 焦点时不会把「隐藏」这一份抹掉", () => {
    const id = toast({ text: "已复制" });
    setToastPageHidden(true);
    syncToastPause(id, { pointer: false, focus: false });
    vi.advanceTimersByTime(60_000);
    expect(toastsSnapshot()).toHaveLength(1);
  });

  it("隐藏期间行重挂（容器搬进 / 搬出模态）：回来仍接着走隐藏前剩下的，不被改成 2 秒", () => {
    const id = toast({ text: "已复制" });
    vi.advanceTimersByTime(1000);
    setToastPageHidden(true);
    syncToastPause(id, { pointer: false, focus: false });
    setToastPageHidden(false);
    vi.advanceTimersByTime(OK_MS - 1000 - 1);
    expect(toastsSnapshot()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(toastsSnapshot()).toHaveLength(0);
  });

  it("隐藏时恰好剩 0：回来那一下不立刻收，再留 2 秒", () => {
    toast({ text: "已复制" });
    // 时钟走到该收的那一刻、计时器还没来得及触发时页面被切走
    vi.setSystemTime(Date.now() + OK_MS);
    setToastPageHidden(true);
    setToastPageHidden(false);
    vi.advanceTimersByTime(LEAVE_MS - 1);
    expect(toastsSnapshot()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(toastsSnapshot()).toHaveLength(0);
  });

  it("错误与进行中的条本来就不自己收，隐藏 / 回来不改它", () => {
    toast({ kind: "bad", text: "失败" });
    setToastPageHidden(true);
    setToastPageHidden(false);
    vi.advanceTimersByTime(60_000);
    expect(toastsSnapshot()).toHaveLength(1);
  });
});
