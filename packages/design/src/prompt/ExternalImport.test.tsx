import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
// @vitest-environment jsdom
import type { UploadedAttachment } from "../types";
import type { ExternalImportSource } from "./ExternalImport";
import { PromptInput } from "./PromptInput";
import { type Draft, emptyDraft } from "./draft";

afterEach(cleanup);
function Host({
  source,
  send,
}: {
  source: ExternalImportSource | readonly ExternalImportSource[];
  send(d: Draft): void;
}) {
  const [draft, setDraft] = useState(emptyDraft());
  return (
    <PromptInput
      variant="prompt"
      label="需求"
      draft={draft}
      onDraft={setDraft}
      onSubmit={send}
      externalImport={source}
    />
  );
}
function source(connected = true) {
  return {
    label: "docz",
    connected: vi.fn(async () => connected),
    manage: vi.fn(),
    read: vi.fn(
      async (): Promise<UploadedAttachment> => ({
        id: "imported",
        name: "需求.md",
        size: 12,
        mime: "text/markdown",
      }),
    ),
  };
}
async function open() {
  fireEvent.click(screen.getByRole("button", { name: "添加来源" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "从 docz 导入" }));
  expect(await screen.findByText("用你的权限读，项目成员都会看到这份快照")).toBeDefined();
}
describe("外部导入输入框", () => {
  it("读取期间不发送尚未带上快照的消息", async () => {
    const api = source();
    const attachment = await api.read();
    let finish: ((a: UploadedAttachment) => void) | undefined;
    api.read.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const send = vi.fn();
    render(<Host source={api} send={send} />);
    fireEvent.change(screen.getByRole("textbox", { name: "需求" }), {
      target: { value: "请参考附件" },
    });
    await open();
    const docLink = await screen.findByLabelText("文档链接");
    // 链接框使用描边控件。
    expect(docLink.className).toBe("field");
    fireEvent.change(docLink, {
      target: { value: "https://documents.example.test/spaces/a/需求.md" },
    });
    fireEvent.click(screen.getByRole("button", { name: "导入快照" }));
    expect((screen.getByRole("button", { name: "发送" }) as HTMLButtonElement).disabled).toBe(true);
    expect(send).not.toHaveBeenCalled();
    fireEvent.mouseDown(document.body);
    fireEvent.click(screen.getByRole("button", { name: "添加来源" }));
    fireEvent.keyDown(screen.getByRole("textbox", { name: "需求" }), { key: "Escape" });
    expect(screen.getByRole("button", { name: "正在导入…" })).toBeDefined();
    expect((screen.getByRole("button", { name: "发送" }) as HTMLButtonElement).disabled).toBe(true);
    await act(async () => finish?.(attachment));
    expect(screen.getByText("需求.md")).toBeDefined();
    expect((screen.getByRole("button", { name: "发送" }) as HTMLButtonElement).disabled).toBe(
      false,
    );
  });
  it("未连接引导我的连接，不读取远端", async () => {
    const api = source(false);
    render(<Host source={api} send={vi.fn()} />);
    await open();
    expect(await screen.findByText("请先在「我的连接」连上 docz。")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "我的连接" }));
    expect(api.manage).toHaveBeenCalledOnce();
    expect(api.read).not.toHaveBeenCalled();
  });
  it("导入只加快照附件，发送携带附件 id", async () => {
    const api = source();
    const send = vi.fn();
    render(<Host source={api} send={send} />);
    await open();
    fireEvent.change(await screen.findByLabelText("文档链接"), {
      target: { value: "https://documents.example.test/spaces/a/需求.md" },
    });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "导入快照" })));
    expect(screen.getByText("需求.md")).toBeDefined();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "发送" })));
    expect(send.mock.calls[0]?.[0].items).toMatchObject([
      { kind: "file", attachmentId: "imported", state: "done" },
    ]);
    expect(api.read).toHaveBeenCalledOnce();
  });
  // 导入的那份字节已经有了（规格 agent-io §1.2）：导入回 existing，提示同上传
  it("导入回 existing：框上提示「已有同一份」，托盘里是回包的名字；新导入的不提示，并清掉上一条", async () => {
    const api = source();
    const fresh = await api.read();
    api.read
      .mockResolvedValueOnce(fresh)
      .mockResolvedValueOnce({ ...fresh, existing: true })
      .mockResolvedValueOnce({ ...fresh, id: "other", name: "另一篇.md" });
    render(<Host source={api} send={vi.fn()} />);
    for (const n of [1, 2]) {
      await open();
      fireEvent.change(await screen.findByLabelText("文档链接"), {
        target: { value: `https://documents.example.test/spaces/a/需求-${n}.md` },
      });
      await act(async () => fireEvent.click(screen.getByRole("button", { name: "导入快照" })));
      if (n === 1) expect(screen.queryByText(/已有同一份/)).toBeNull();
    }
    expect(screen.getByText("已有同一份：需求.md，发送时用原来那份，不再上传")).toBeDefined();
    await open();
    fireEvent.change(await screen.findByLabelText("文档链接"), {
      target: { value: "https://documents.example.test/spaces/a/另一篇.md" },
    });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "导入快照" })));
    expect(screen.getByText("另一篇.md")).toBeDefined();
    expect(screen.queryByText(/已有同一份/)).toBeNull();
  });
  it("失效提示重新连接，不自动重试", async () => {
    const api = source();
    api.read.mockRejectedValue(new Error("docz 凭据已失效，请到「我的连接」重新连接"));
    render(<Host source={api} send={vi.fn()} />);
    await open();
    fireEvent.change(await screen.findByLabelText("文档链接"), {
      target: { value: "https://documents.example.test/spaces/a/需求.md" },
    });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "导入快照" })));
    expect(await screen.findByText(/docz 凭据已失效/)).toBeDefined();
    expect(api.read).toHaveBeenCalledOnce();
  });
});
