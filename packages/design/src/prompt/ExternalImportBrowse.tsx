import { useEffect, useState } from "react";
import { errorText, isForbidden } from "../errors";
import {
  type ExternalDirectoryEntry,
  ExternalDocumentProgress,
  ExternalLocationPicker,
} from "../external-document";
import { ErrorNote } from "../ui";

export interface ExternalImportBrowseSource {
  workspaces?(): Promise<{ id: string; name: string }[]>;
  spaces(workspaceId?: string): Promise<{ spaces: { id: string; name: string }[] }>;
  tree(
    spaceId: string,
    directory: string,
    workspaceId?: string,
  ): Promise<{ entries: ExternalDirectoryEntry[] }>;
  ref(spaceId: string, filePath: string): string;
  /** 没有稳定链接的连接器只给浏览。 */
  only?: boolean;
}

export type ExternalImportLocation = { workspaceId: string; spaceId: string };

export function ExternalImportBrowse({
  source,
  disabled,
  onRef,
}: {
  source: ExternalImportBrowseSource;
  disabled: boolean;
  onRef(ref: string, location?: ExternalImportLocation): void;
}) {
  const [workspaces, setWorkspaces] = useState<{ id: string; name: string }[]>();
  const [workspaceId, setWorkspaceId] = useState("");
  const [workspaceError, setWorkspaceError] = useState<string>();
  const [workspaceAttempt, setWorkspaceAttempt] = useState(0);
  const [spaces, setSpaces] = useState<{ id: string; name: string }[]>();
  const [spaceError, setSpaceError] = useState("");
  const [spaceAttempt, setSpaceAttempt] = useState(0);
  const [spaceId, setSpaceId] = useState("");
  const [directory, setDirectory] = useState("");
  const [file, setFile] = useState("");
  const [directoryAttempt, setDirectoryAttempt] = useState(0);
  const [tree, setTree] = useState<{
    workspaceId: string;
    spaceId: string;
    directory: string;
    attempt: number;
    entries?: ExternalDirectoryEntry[];
    error?: string;
    denied?: boolean;
  }>();
  // biome-ignore lint/correctness/useExhaustiveDependencies: 点击重试递增 workspaceAttempt
  useEffect(() => {
    if (!source.workspaces) return;
    let live = true;
    source.workspaces().then(
      (result) => {
        if (live) setWorkspaces(result);
      },
      (error: unknown) => {
        if (live) setWorkspaceError(errorText(error));
      },
    );
    return () => {
      live = false;
    };
  }, [source, workspaceAttempt]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 点击重试递增 spaceAttempt
  useEffect(() => {
    if (source.workspaces && !workspaceId) return;
    let live = true;
    source.spaces(workspaceId || undefined).then(
      (result) => {
        if (live) setSpaces(result.spaces);
      },
      (e: unknown) => {
        if (live) setSpaceError(errorText(e));
      },
    );
    return () => {
      live = false;
    };
  }, [source, workspaceId, spaceAttempt]);
  useEffect(() => {
    if (!spaceId) return;
    let live = true;
    source.tree(spaceId, directory, workspaceId || undefined).then(
      (result) => {
        if (live)
          setTree({
            spaceId,
            workspaceId,
            directory,
            attempt: directoryAttempt,
            entries: result.entries,
          });
      },
      (e: unknown) => {
        if (!live) return;
        const denied = isForbidden(e) || (e as { status?: number } | null)?.status === 404;
        setTree({
          spaceId,
          workspaceId,
          directory,
          attempt: directoryAttempt,
          denied,
          error: denied
            ? "这个目录无法打开。请换一个空间，或找空间管理员确认权限。"
            : `目录没读出来：${errorText(e)}`,
        });
      },
    );
    return () => {
      live = false;
    };
  }, [source, workspaceId, spaceId, directory, directoryAttempt]);
  const active =
    tree?.spaceId === spaceId &&
    tree.workspaceId === workspaceId &&
    tree.directory === directory &&
    tree.attempt === directoryAttempt
      ? tree
      : undefined;
  const selectDirectory = (path: string) => {
    setDirectory(path);
    setFile("");
    onRef("");
  };
  return (
    <>
      {source.workspaces &&
        (workspaceError !== undefined ? (
          <ErrorNote
            retry={() => {
              setWorkspaceError(undefined);
              setWorkspaceAttempt((n) => n + 1);
            }}
          >
            工作区没读出来：{workspaceError}
          </ErrorNote>
        ) : !workspaces ? (
          <ExternalDocumentProgress>正在读取工作区…</ExternalDocumentProgress>
        ) : workspaces.length === 0 ? (
          <p>没有可用的工作区。</p>
        ) : (
          <label className="band-extdoc-field">
            工作区
            <select
              className="field"
              value={workspaceId}
              disabled={disabled}
              onChange={(event) => {
                setWorkspaceId(event.target.value);
                setSpaceId("");
                setSpaces(undefined);
                setSpaceError("");
                selectDirectory("");
              }}
            >
              <option value="">选择工作区</option>
              {workspaces.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        ))}
      {(!source.workspaces || workspaceId) &&
        (spaceError ? (
          <ErrorNote
            retry={() => {
              setSpaceError("");
              setSpaceAttempt((n) => n + 1);
            }}
          >
            空间没读出来：{spaceError}
          </ErrorNote>
        ) : !spaces ? (
          <ExternalDocumentProgress>正在读取空间…</ExternalDocumentProgress>
        ) : spaces.length === 0 ? (
          <p>没有可用的空间。</p>
        ) : (
          <ExternalLocationPicker
            spaces={spaces}
            spaceId={spaceId}
            directory={directory}
            entries={active?.entries}
            disabled={disabled}
            error={active?.error}
            filePath={file}
            onSpace={(space) => {
              setSpaceId(space);
              selectDirectory("");
            }}
            onDirectory={selectDirectory}
            onFile={(path) => {
              setFile(path);
              onRef(source.ref(spaceId, path), workspaceId ? { workspaceId, spaceId } : undefined);
            }}
            onRetry={
              active?.error && !active.denied ? () => setDirectoryAttempt((n) => n + 1) : undefined
            }
          />
        ))}
      {active?.denied && directory && (
        <button type="button" className="btn" onClick={() => selectDirectory("")}>
          回到空间根目录
        </button>
      )}
    </>
  );
}
