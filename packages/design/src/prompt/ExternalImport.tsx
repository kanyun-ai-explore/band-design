import { useEffect, useId, useRef, useState } from "react";
import { failedBecause } from "../errors";
import {
  ExternalDocumentDialog,
  ExternalDocumentLogo,
  ExternalDocumentProgress,
} from "../external-document";
import { SegmentedControl } from "../segmented";
import type { UploadedAttachment } from "../types";
import { ErrorNote } from "../ui";
import {
  ExternalImportBrowse,
  type ExternalImportBrowseSource,
  type ExternalImportLocation,
} from "./ExternalImportBrowse";

export type { ExternalImportBrowseSource } from "./ExternalImportBrowse";

/**
 * 输入框只消费回调，不直接访问连接器或网络。`read` 读成的附件带 `existing` 时（同一份字节已经有了），输入框提示「已有同一份」。
 */
export interface ExternalImportSource<T = UploadedAttachment> {
  label: string;
  connected(): Promise<boolean>;
  read(ref: string, location?: ExternalImportLocation): Promise<T>;
  manage(): void;
  browse?: ExternalImportBrowseSource | undefined;
  logo?: string | undefined;
}

/** 「从 Docz 导入」「从石墨导入」：拉丁名两边留空格，中文名不留。 */
export function importFrom(label: string, rest = "导入"): string {
  return /^[\x20-\x7e]+$/.test(label) ? `从 ${label} ${rest}` : `从${label}${rest}`;
}

export function ExternalImportPanel<T = UploadedAttachment>({
  source,
  onAdd,
  onClose,
  onBusy,
  embedded = false,
  narrow,
  initialRef,
}: {
  source: ExternalImportSource<T>;
  onAdd(attachment: T): void;
  onClose(): void;
  onBusy(busy: boolean): void;
  /**
   * 外层已有抽屉（如资料库选择项目），在抽屉内渲染面板。
   * @default false
   */
  embedded?: boolean;
  /** 宿主的窄屏判定。 */
  narrow?: boolean;
  initialRef?: string | undefined;
}) {
  const id = useId();
  const [connected, setConnected] = useState<boolean | null>(null);
  const [ref, setRef] = useState(initialRef ?? "");
  const [mode, setMode] = useState<"link" | "browse">(source.browse?.only ? "browse" : "link");
  const [picked, setPicked] = useState<{
    ref: string;
    location?: ExternalImportLocation | undefined;
  }>();
  const selected = (mode === "browse" ? (picked?.ref ?? "") : ref).trim();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    source.connected().then(
      (value) => {
        if (live.current) setConnected(value);
      },
      (e: unknown) => {
        if (live.current) setError(failedBecause(e, "重新打开导入"));
      },
    );
    return () => {
      live.current = false;
      onBusy(false);
    };
  }, [source, onBusy]);
  const submit = async () => {
    if (busy || !connected || !selected) return;
    setBusy(true);
    onBusy(true);
    setError("");
    try {
      const attachment =
        mode === "browse" && picked?.location
          ? await source.read(selected, picked.location)
          : await source.read(selected);
      if (live.current) {
        onAdd(attachment);
        onClose();
      }
    } catch (e) {
      if (live.current) setError(failedBecause(e, "检查连接后重新导入"));
    } finally {
      if (live.current) {
        setBusy(false);
        onBusy(false);
      }
    }
  };
  const title = importFrom(source.label);
  const body = (
    <>
      <p>用你的权限读，项目成员都会看到这份快照</p>
      {connected === null && !error && (
        <ExternalDocumentProgress>正在读取连接…</ExternalDocumentProgress>
      )}
      {connected === false && <p>请先在「我的连接」连上 {source.label}。</p>}
      {connected && source.browse && !source.browse.only && (
        <SegmentedControl
          label="导入方式"
          value={mode}
          onChange={(next) => {
            setMode(next);
            setPicked(undefined);
          }}
          options={[
            { value: "browse", label: "浏览" },
            { value: "link", label: "粘贴链接" },
          ]}
        />
      )}
      {connected &&
        (mode === "browse" && source.browse ? (
          <ExternalImportBrowse
            source={source.browse}
            disabled={busy}
            onRef={(ref, location) => setPicked({ ref, location })}
          />
        ) : (
          <>
            <label htmlFor={id}>文档链接</label>
            <input
              id={id}
              className="field"
              type="url"
              value={ref}
              disabled={busy}
              placeholder="粘贴文档链接"
              onChange={(e) => setRef(e.target.value)}
            />
          </>
        ))}
      {error && <ErrorNote>{error}</ErrorNote>}
    </>
  );
  const sheet = narrow === true && !!source.browse && !embedded;
  const actions = (
    <div className="band-plugin-react-prompt-import-actions">
      <button type="button" className="btn" disabled={busy} onClick={source.manage}>
        我的连接
      </button>
      {!sheet && !embedded && (
        <button type="button" className="btn" disabled={busy} onClick={onClose}>
          取消
        </button>
      )}
      {connected && (
        <button
          type="button"
          className="btn primary"
          disabled={busy || !selected}
          onClick={() => void submit()}
        >
          {busy ? <ExternalDocumentProgress>正在导入…</ExternalDocumentProgress> : "导入快照"}
        </button>
      )}
    </div>
  );
  if (sheet)
    return (
      <ExternalDocumentDialog title={title} narrow onClose={onClose} actions={actions}>
        {body}
      </ExternalDocumentDialog>
    );
  return (
    <section className="band-plugin-react-prompt-import" aria-label={title}>
      {!embedded && (
        <strong>
          {source.logo && <ExternalDocumentLogo src={source.logo} />} {title}
        </strong>
      )}
      {body}
      {actions}
    </section>
  );
}
