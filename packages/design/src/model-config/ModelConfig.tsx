/**
 * ModelConfig：模型配置的两层内容（多模态模型选择 note 第 8 条，界面稿 v3）。
 *
 * - 第一层：「对话」（模型与费用承担、用量）、快速配置、各生成步骤；每行写当前模型、来源与费用、版本，整行可点。
 * - 第二层：一个步骤的可选模型，按来源分组，组头写费用由谁承担；没配凭据的来源给一句说明与「配置网络凭据」。
 *   选中就回第一层（`once` 没有第一层，停在原处等确认）。可勾「同时用于」同用途的其他步骤。
 *
 * 只认 props、受控：第几层由 `page` 定，外壳（{@link ModelConfigPopover} / {@link ModelConfigSheet}）据此画标题与返回。
 * 行为：第二层的单选用 `@ui-sdk/react/radio`（一个 Tab 停点、方向键在可选项之间移动、禁用项跳过）；方向键移动只改选中，
 * 不跳回第一层，点按（`item-press`）才回。样式是 Band Design 的：不画分割线，靠留白与 `--sunk` 区隔。
 */
import { Radio, RadioGroup } from "@ui-sdk/react/radio";
import {
  ArrowRight,
  AudioLines,
  Check,
  ChevronRight,
  Clapperboard,
  Image as ImageIcon,
  type LucideIcon,
  MessageSquare,
  Pin,
} from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Icon } from "../icon";
import {
  type ComposerKey,
  type ComposerModel,
  type ComposerQuota,
  selectedKey,
} from "../prompt/Composer";
import { SegmentedControl } from "../segmented";
import type {
  ModelConfigCapability,
  ModelConfigChatEffort,
  ModelConfigEffortValue,
  ModelConfigOption,
  ModelConfigProps,
  ModelConfigSource,
  ModelConfigStep,
  ModelConfigVersion,
} from "./types";
import "./model-config.css";

/** 思考强度档位的中文显示名（不含「不设置」）。 */
export const MODEL_CONFIG_EFFORT_LABELS: Readonly<
  Record<Exclude<ModelConfigEffortValue, "">, string>
> = {
  low: "低",
  medium: "中",
  high: "高",
  max: "最高",
};

/** 思考强度五档选项（不设置 / 低 / 中 / 高 / 最高）。 */
export const MODEL_CONFIG_EFFORT_OPTIONS: readonly {
  value: ModelConfigEffortValue;
  label: string;
}[] = [
  { value: "", label: "不设置" },
  { value: "low", label: MODEL_CONFIG_EFFORT_LABELS.low },
  { value: "medium", label: MODEL_CONFIG_EFFORT_LABELS.medium },
  { value: "high", label: MODEL_CONFIG_EFFORT_LABELS.high },
  { value: "max", label: MODEL_CONFIG_EFFORT_LABELS.max },
];

function defaultEffortDescription(configName: string | undefined): string {
  const where = configName?.trim()
    ? `保存在你的「${configName.trim()}」配置里`
    : "保存在当前配置里";
  return `调低：回复更快、费用更少，不再反复推敲简单问题；代价是复杂任务可能考虑不周。${where}，所有项目都按它；换成别的模型时按那个模型自己的设置。「不设置」按平台默认。`;
}

/** 用途的界面名与图标（用词表：图像生成 / 视频生成 / 语音合成）。 */
export const MODEL_CONFIG_CAPABILITY: Readonly<
  Record<ModelConfigCapability, { label: string; icon: LucideIcon }>
> = {
  image: { label: "图像生成", icon: ImageIcon },
  video: { label: "视频生成", icon: Clapperboard },
  tts: { label: "语音合成", icon: AudioLines },
};

/** 第二层「对话」的 page 值。 */
export const MODEL_CONFIG_CHAT = "__chat__";

/** 外壳标题：第一层「模型配置」，第二层「分镜图 · 图像生成」「对话」。 */
export function modelConfigTitle(steps: readonly ModelConfigStep[], page: string | null): string {
  if (page === MODEL_CONFIG_CHAT) return "对话";
  const s = steps.find((x) => x.id === page);
  return s ? `${s.name} · ${MODEL_CONFIG_CAPABILITY[s.capability].label}` : "模型配置";
}

/**
 * 实际显示的第二层：`chat`、一个可编辑的步骤 id，或 null（第一层）。`page` 指向锁定的步骤、过时的 id、
 * 只读时的对话等都落回第一层；外壳的标题与「返回」也按它画，与内容一致。
 */
export function modelConfigPage(
  p: Pick<ModelConfigProps, "scope" | "steps" | "page" | "readOnly" | "mediaDisabled" | "chat">,
): string | null {
  if (p.scope === "once") {
    const s = p.steps[0];
    return s && !s.locked ? s.id : null;
  }
  if (!p.page || p.readOnly) return null;
  if (p.page === MODEL_CONFIG_CHAT) return p.chat && !p.chat.disabled ? MODEL_CONFIG_CHAT : null;
  if (p.mediaDisabled) return null;
  const s = p.steps.find((x) => x.id === p.page);
  return s && !s.locked ? s.id : null;
}

/** 这一步当前选中的选项与它所在的来源；选项不在列表里时为 undefined。 */
export function modelConfigCurrent(
  step: Pick<ModelConfigStep, "value" | "sources">,
): { source: ModelConfigSource; option: ModelConfigOption } | undefined {
  for (const source of step.sources) {
    if (source.unconfigured) continue;
    const option = source.options.find((o) => o.value === step.value);
    if (option) return { source, option };
  }
  return undefined;
}

/** 「同时用于」的候选：同用途、未锁定的其他步骤（不看当前值，当前模型下线时也能一起修）。 */
export function modelConfigPeers(
  steps: readonly ModelConfigStep[],
  step: ModelConfigStep,
): ModelConfigStep[] {
  return steps.filter((s) => s.id !== step.id && s.capability === step.capability && !s.locked);
}

/** 勾了「同时用于」时实际一起改的步骤：候选里有同一个且可用的选项的。 */
export function modelConfigSiblings(
  steps: readonly ModelConfigStep[],
  step: ModelConfigStep,
  value: string,
): ModelConfigStep[] {
  return steps.filter(
    (s) =>
      s.id !== step.id &&
      s.capability === step.capability &&
      !s.locked &&
      s.sources.some(
        (src) => !src.unconfigured && src.options.some((o) => o.value === value && !o.unavailable),
      ),
  );
}

function usageText(u: ComposerQuota | undefined): string | undefined {
  if (!u || u.ratio === null) return undefined;
  if (u.used && u.total) return `${u.used} / ${u.total}`;
  return `已用 ${Math.round(u.ratio * 100)}%`;
}

function VersionText({
  version,
  current,
}: { version: ModelConfigVersion | undefined; current?: string | undefined }) {
  const v = version ?? { kind: "latest" as const };
  switch (v.kind) {
    case "updated":
      return (
        <span className="band-mc-ver" data-tone="new">
          已更新至 {v.to}
        </span>
      );
    case "pinned":
      return (
        <span className="band-mc-ver">
          <Icon icon={Pin} />
          固定 {v.id}
        </span>
      );
    case "pin-cleared":
      return (
        <span className="band-mc-ver" data-tone="warn">
          固定的 {v.from} 已下线，改用 {v.to}
        </span>
      );
    default:
      return <span className="band-mc-ver">{current ? `最新版本 ${current}` : "最新版本"}</span>;
  }
}

/** 第一层的一行：用途图标、步骤名、当前模型、来源与费用；整行可点（只读与锁定时是静态行）。 */
function Row({
  icon,
  title,
  tag,
  value,
  bad,
  meta,
  onOpen,
  rowId,
}: {
  rowId: string;
  icon: LucideIcon;
  title: string;
  /** 步骤名后的来源层；`sr` 时读屏在它之前念「，来自」（「分镜图 · 图像生成，来自 项目默认」） */
  tag?: { text: string; muted?: boolean; sr?: boolean } | undefined;
  value: string;
  bad?: boolean | undefined;
  meta: ReactNode;
  onOpen?: (() => void) | undefined;
}) {
  const inner = (
    <>
      <span className="band-mc-cap" aria-hidden="true">
        <Icon icon={icon} />
      </span>
      <span className="band-mc-row-t">
        <span className="band-mc-row-l">
          {title}
          {tag && (
            <>
              {tag.sr && <span className="sr-only">，来自</span>}
              <span className="band-mc-tag" data-muted={tag.muted || undefined}>
                {tag.text}
              </span>
            </>
          )}
        </span>
        <span className="band-mc-row-n" data-bad={bad || undefined}>
          {value}
        </span>
        <span className="band-mc-row-m">{meta}</span>
      </span>
      {onOpen && <Icon icon={ChevronRight} className="band-mc-chev" />}
    </>
  );
  return onOpen ? (
    <button type="button" className="band-mc-row" data-row={rowId} onClick={onOpen}>
      {inner}
    </button>
  ) : (
    <div className="band-mc-row" data-static="">
      {inner}
    </div>
  );
}

function GoButton({ action }: { action: { label: string; onSelect(): void } }) {
  return (
    <button type="button" className="band-mc-go" onClick={action.onSelect}>
      {action.label}
      <Icon icon={ArrowRight} />
    </button>
  );
}

/** 第二层：一个步骤的可选模型，按来源分组。 */
function StepPicker({
  step,
  siblings,
  peers,
  onPick,
  stay,
}: {
  step: ModelConfigStep;
  siblings: (value: string) => ModelConfigStep[];
  peers: ModelConfigStep[];
  onPick(stepIds: readonly string[], value: string, press: boolean): void;
  /** `once`：没有「同时用于」 */
  stay: boolean;
}) {
  const [all, setAll] = useState(false);
  const id = useId();
  const same = stay ? [] : peers;
  // 有候选步骤缺这一步的某个可选模型：提醒一句，选到它时那些步骤不改（具体改哪些按点下去的那个算）
  const usable = step.sources.flatMap((src) =>
    src.unconfigured ? [] : src.options.filter((o) => !o.unavailable),
  );
  const partial = all && usable.some((o) => siblings(o.value).length < same.length);
  const commit = (value: string, press: boolean) => {
    // 方向键移动只改这一步；「同时用于」只在点按（确认）时一起改，免得移动经过的选项把其他步骤也写一遍
    const ids = all && press ? [step.id, ...siblings(value).map((s) => s.id)] : [step.id];
    onPick(ids, value, press);
  };
  return (
    <div className="band-mc-pick">
      <RadioGroup
        className="band-mc-radios"
        aria-label={`${step.name}的模型`}
        value={step.value}
        onValueChange={(next, details) => {
          if (next) commit(next, details.reason === "item-press");
        }}
      >
        {step.sources.map((src, si) => (
          <section key={src.id} className="band-mc-src" aria-labelledby={`${id}-s${si}`}>
            <header className="band-mc-src-h">
              <b id={`${id}-s${si}`}>{src.name}</b>
              <span>{src.unconfigured ? "未配置网络凭据" : `费用：${src.payer}`}</span>
            </header>
            {src.unconfigured ? (
              <div className="band-mc-src-empty">
                <span>{src.unconfigured.text}</span>
                <GoButton action={src.unconfigured.action} />
              </div>
            ) : (
              src.options.map((o, oi) => {
                const off = !!o.unavailable;
                const meta =
                  o.unavailable?.reason ??
                  o.note ??
                  (o.version
                    ? `跟随最新版本 · 当前 ${o.version}`
                    : src.followsLatest
                      ? "跟随最新版本"
                      : undefined);
                return (
                  <div key={o.value} className="band-mc-opt" data-off={off || undefined}>
                    <Radio
                      value={o.value}
                      disabled={off}
                      aria-describedby={`${id}-s${si}o${oi}`}
                      render={(props, state) => (
                        <button
                          {...props}
                          type="button"
                          className="band-mc-opt-b"
                          onClick={(e) => {
                            props.onClick?.(e);
                            // 点（或回车 / 空格）已选中的那项：单选不发变化，这里当确认（回第一层、按「同时用于」一起改）
                            if (state.checked && !off) commit(o.value, true);
                          }}
                        >
                          <span className="band-mc-opt-t">
                            <span className="band-mc-opt-n">{o.name}</span>
                            <span className="band-mc-opt-m" id={`${id}-s${si}o${oi}`}>
                              {meta}
                            </span>
                          </span>
                          {o.price && <span className="band-mc-price">{o.price}</span>}
                          <span className="band-mc-opt-c" aria-hidden="true">
                            {state.checked ? <Icon icon={Check} /> : null}
                          </span>
                        </button>
                      )}
                    />
                    {o.unavailable?.action && <GoButton action={o.unavailable.action} />}
                  </div>
                );
              })
            )}
          </section>
        ))}
      </RadioGroup>
      {same.length > 0 && (
        <label className="choice sm band-mc-all">
          <input
            type="checkbox"
            className="checkbox"
            checked={all}
            onChange={(e) => setAll(e.target.checked)}
          />
          同时用于{same.map((s) => `「${s.name}」`).join("")}
          {partial && <span className="band-mc-all-note">（没有所选模型的步骤不改）</span>}
        </label>
      )}
    </div>
  );
}

/** 对话的第二层：费用承担（key）、对话模型与可选思考强度，数据来自 `ComposerModel` 与 `chatEffort`。 */
function ChatPicker({
  chat,
  chatEffort,
  onDone,
}: {
  chat: ComposerModel;
  chatEffort?: ModelConfigChatEffort | undefined;
  onDone(): void;
}) {
  const id = useId();
  // 整组用不了（功能还没上线）、这把 key 用不了、这把 key 没有能选的模型：都灰掉、写原因（同输入框的模型菜单）
  const keys = chat.groups.flatMap((g) =>
    g.keys.map((k) => ({
      k,
      off:
        g.unavailable ??
        k.unavailable ??
        (k.models.some((m) => !m.unavailable) ? undefined : "这把 key 没有可用的模型"),
    })),
  );
  const key = selectedKey(chat);
  const keyOff = !!keys.find((x) => x.k.id === key?.id)?.off;
  const activeModel = key?.models.find((m) => m.id === chat.value.model);
  // 存在思考强度段时，点选对话模型停留在第二层，便于连续查看或调整该模型的思考强度；未传时保持原有「选完回第一层」交互。
  const stayOnModelPick = !!chatEffort;
  const effortScope = chatEffort
    ? (chatEffort.modelName !== undefined ? chatEffort.modelName : activeModel?.name)?.trim()
    : undefined;
  const effortDesc = chatEffort
    ? chatEffort.description !== undefined
      ? chatEffort.description
      : defaultEffortDescription(chatEffort.configName)
    : undefined;
  const effortDisabled = !!(chat.disabled || chatEffort?.disabled || chatEffort?.busy);
  const effortStatus = !chatEffort
    ? undefined
    : chatEffort.busy
      ? {
          tone: "busy" as const,
          text: typeof chatEffort.busy === "string" ? chatEffort.busy : "正在保存…",
        }
      : chatEffort.error
        ? { tone: "error" as const, text: chatEffort.error }
        : chatEffort.saved
          ? { tone: "saved" as const, text: chatEffort.saved }
          : undefined;
  const pickKey = (k: ComposerKey) => {
    const keep = k.models.some((m) => m.id === chat.value.model && !m.unavailable)
      ? chat.value.model
      : (
          k.models.find((m) => m.isDefault && !m.unavailable) ??
          k.models.find((m) => !m.unavailable)
        )?.id;
    if (keep) chat.onChange({ key: k.id, model: keep });
  };
  return (
    <div className="band-mc-pick">
      <section className="band-mc-src" aria-labelledby={`${id}-k`}>
        <header className="band-mc-src-h">
          <b id={`${id}-k`}>费用承担</b>
        </header>
        <RadioGroup
          className="band-mc-list"
          aria-labelledby={`${id}-k`}
          value={chat.value.key}
          readOnly={chat.locked || chat.disabled}
          onValueChange={(next) => {
            const hit = keys.find((x) => x.k.id === next && !x.off);
            if (hit) pickKey(hit.k);
          }}
        >
          {keys.map(({ k, off }) => {
            const used = usageText(k.usage);
            return (
              <div key={k.id} className="band-mc-opt" data-off={off ? "" : undefined}>
                <Radio
                  value={k.id}
                  disabled={!!off}
                  render={(props, state) => (
                    <button {...props} type="button" className="band-mc-opt-b">
                      <span className="band-mc-opt-t">
                        <span className="band-mc-opt-n">{k.name}</span>
                        <span className="band-mc-opt-m">
                          {off ?? (used ? `${k.from} · 本期已用 ${used}` : k.from)}
                        </span>
                      </span>
                      <span className="band-mc-opt-c" aria-hidden="true">
                        {state.checked ? <Icon icon={Check} /> : null}
                      </span>
                    </button>
                  )}
                />
              </div>
            );
          })}
        </RadioGroup>
      </section>
      {key && key.models.length > 0 && (
        <section className="band-mc-src" aria-labelledby={`${id}-m`}>
          <header className="band-mc-src-h">
            <b id={`${id}-m`}>对话模型</b>
          </header>
          <RadioGroup
            className="band-mc-list"
            aria-labelledby={`${id}-m`}
            value={chat.value.model}
            readOnly={chat.disabled || keyOff}
            onValueChange={(next, details) => {
              if (!next || keyOff) return;
              chat.onChange({ key: key.id, model: next });
              if (details.reason === "item-press" && !stayOnModelPick) onDone();
            }}
          >
            {key.models.map((m) => (
              <div key={m.id} className="band-mc-opt" data-off={m.unavailable ? "" : undefined}>
                <Radio
                  value={m.id}
                  disabled={!!m.unavailable}
                  render={(props, state) => (
                    <button
                      {...props}
                      type="button"
                      className="band-mc-opt-b"
                      onClick={(e) => {
                        props.onClick?.(e);
                        if (state.checked && !keyOff && !stayOnModelPick) onDone();
                      }}
                    >
                      <span className="band-mc-opt-t">
                        <span className="band-mc-opt-n">
                          {m.name}
                          {m.isDefault && (
                            <span className="band-mc-tag" data-muted="">
                              默认
                            </span>
                          )}
                        </span>
                        {m.unavailable && <span className="band-mc-opt-m">{m.unavailable}</span>}
                      </span>
                      {m.rate && <span className="band-mc-price">{m.rate}</span>}
                      <span className="band-mc-opt-c" aria-hidden="true">
                        {state.checked ? <Icon icon={Check} /> : null}
                      </span>
                    </button>
                  )}
                />
              </div>
            ))}
          </RadioGroup>
        </section>
      )}
      {chatEffort && (
        <section className="band-mc-src" aria-labelledby={`${id}-e`}>
          <header className="band-mc-src-h">
            <b id={`${id}-e`}>思考强度</b>
            {effortScope && <span>只对 {effortScope} 生效</span>}
          </header>
          <div className="band-mc-effort">
            <SegmentedControl<ModelConfigEffortValue>
              label="思考强度"
              size="sm"
              value={chatEffort.value}
              disabled={effortDisabled}
              options={MODEL_CONFIG_EFFORT_OPTIONS}
              onChange={(next) => {
                if (!effortDisabled) chatEffort.onChange(next);
              }}
              className="band-mc-effort-seg"
            />
            {effortDesc && <p className="band-mc-effort-desc">{effortDesc}</p>}
            {effortStatus && (
              <p
                className="band-mc-effort-state"
                data-tone={effortStatus.tone}
                role={effortStatus.tone === "error" ? "alert" : "status"}
                aria-live={effortStatus.tone === "error" ? "assertive" : "polite"}
              >
                {effortStatus.text}
              </p>
            )}
          </div>
        </section>
      )}
      {chat.foot && <div className="band-mc-foot">{chat.foot}</div>}
    </div>
  );
}

export function ModelConfig(props: ModelConfigProps) {
  const {
    scope,
    steps,
    onPick,
    chat,
    chatFrom,
    chatReason,
    chatThinking,
    chatEffort,
    preset,
    readOnly,
    mediaDisabled,
    page,
    onPage,
    foot,
    onReset,
    catalogUnavailable,
    actions,
  } = props;
  const once = scope === "once";
  const shown = modelConfigPage(props);
  const open = shown === null ? undefined : steps.find((s) => s.id === shown);
  const catalogNote = catalogUnavailable ? "模型目录暂时无法读取，单价未显示。" : null;
  // 换层时打开它的那个按钮已经卸载：推入第二层把焦点放到选中项（没有就第一个可选项），回到第一层放回打开它的那一行。
  // 不放的话焦点掉到 body，非模态浮层会当成「焦点离开」关掉。首次挂载不动（外壳自己定初始焦点）。
  const root = useRef<HTMLDivElement>(null);
  const prev = useRef(shown);
  useEffect(() => {
    const from = prev.current;
    prev.current = shown;
    if (from === shown || !root.current) return;
    const el = root.current;
    const target =
      shown !== null
        ? (el.querySelector<HTMLElement>(
            '[role="radio"][aria-checked="true"]:not([aria-disabled="true"])',
          ) ??
          el.querySelector<HTMLElement>(
            '[role="radio"]:not([aria-disabled="true"]):not([disabled])',
          ))
        : from !== null
          ? ([...el.querySelectorAll<HTMLElement>("[data-row]")].find(
              (r) => r.dataset.row === from,
            ) ?? null)
          : null;
    target?.focus({ preventScroll: true });
  }, [shown]);

  if (shown === MODEL_CONFIG_CHAT && chat) {
    return (
      <div className="band-mc" data-scope={scope} data-page="2" ref={root}>
        <ChatPicker chat={chat} chatEffort={chatEffort} onDone={() => onPage(null)} />
      </div>
    );
  }

  if (open) {
    return (
      <div className="band-mc" data-scope={scope} data-page="2" ref={root}>
        <StepPicker
          key={open.id}
          step={open}
          stay={once}
          siblings={(value) => modelConfigSiblings(steps, open, value)}
          peers={modelConfigPeers(steps, open)}
          onPick={(ids, value, press) => {
            onPick(ids, value);
            if (!once && press) onPage(null);
          }}
        />
        {(foot || catalogNote) && (
          <div className="band-mc-foot">
            <span>
              {foot}
              {foot && catalogNote ? " " : null}
              {catalogNote}
            </span>
          </div>
        )}
        {actions && <div className="band-mc-acts">{actions}</div>}
      </div>
    );
  }

  const key = chat ? selectedKey(chat) : undefined;
  const chatModel = key?.models.find((m) => m.id === chat?.value.model);
  const keyGroup = chat?.groups.find((g) => g.keys.some((k) => k.id === key?.id));
  const chatWarn = !chat
    ? undefined
    : !key
      ? "原来的 key 已不可用，请编辑"
      : (keyGroup?.unavailable ??
        key.unavailable ??
        (!chatModel ? "这把 key 已不提供这个模型，请编辑" : chatModel.unavailable));
  const used = usageText(key?.usage);
  // 宿主说这一项用不了（服务端 reason）：整行只写原因，不写费用、不写来源层
  const rowWarn = chatReason ?? chatWarn;
  const thinking = chatThinking?.trim();
  const anyEdited = steps.some((s) => s.edited);

  return (
    <div className="band-mc" data-scope={scope} data-page="1" ref={root}>
      {chat && (
        <div className="band-mc-group">
          <Row
            rowId={MODEL_CONFIG_CHAT}
            icon={MessageSquare}
            title="对话"
            // 来源层只在实际算得出、这一行的模型能用时给（1a：pending / blocked / unknown 不猜）
            tag={
              chatFrom && !rowWarn
                ? { text: chatFrom.text, muted: !chatFrom.mine, sr: true }
                : undefined
            }
            value={key ? (chatModel?.name ?? chat.value.model) : "未选择"}
            bad={!!rowWarn}
            meta={
              <>
                {chatReason ? (
                  <span className="band-mc-warn">{chatReason}</span>
                ) : (
                  key && <span>费用：{key.payer ?? key.name}</span>
                )}
                {!chatReason && chatWarn && <span className="band-mc-warn">{chatWarn}</span>}
                {key && !rowWarn && used && key.usage && key.usage.ratio !== null && (
                  <span className="band-mc-meter">
                    <span
                      className="progress thin"
                      role="presentation"
                      style={{ ["--p" as string]: `${Math.round(key.usage.ratio * 100)}%` }}
                    />
                    {used}
                  </span>
                )}
                {key && !rowWarn && thinking && <span>思考强度：{thinking}</span>}
              </>
            }
            onOpen={readOnly || chat.disabled ? undefined : () => onPage(MODEL_CONFIG_CHAT)}
          />
        </div>
      )}
      {preset && !readOnly && !mediaDisabled && steps.length > 1 && (
        <div className="band-mc-preset">
          <span className="band-mc-row-l">快速配置</span>
          <SegmentedControl
            label="快速配置"
            size="sm"
            value={preset.value}
            onChange={(p) => {
              if (p !== "custom") preset.onChange(p);
            }}
            options={[
              { value: "recommended", label: "工坊推荐" },
              { value: "quality", label: "质量优先" },
              { value: "cost", label: "成本优先" },
              { value: "custom", label: "自定义", disabled: preset.value !== "custom" },
            ]}
          />
        </div>
      )}
      {steps.length > 0 && (
        <div className="band-mc-group">
          {chat && <div className="band-mc-group-h">生成步骤</div>}
          {steps.map((s) => {
            const cur = modelConfigCurrent(s);
            const bad = !!s.unavailableReason || !cur || !!cur.option.unavailable;
            // 选中项在未配置凭据的来源里：说未配置，不说下线
            const unconf = cur
              ? undefined
              : s.sources.find(
                  (src) => src.unconfigured && src.options.some((o) => o.value === s.value),
                );
            const unconfOpt = unconf?.options.find((o) => o.value === s.value);
            const cap = MODEL_CONFIG_CAPABILITY[s.capability];
            // 来源层（1a）：锁定仍写「工坊指定」；计划成功时宿主给 from，只读层灰、「你的选择」墨色。
            // 这一行实际用不了（下线、未开通、没选）时不写来源层，也不叫人去猜。`edited` 只留作「恢复为项目默认」。
            const tag = bad
              ? undefined
              : s.locked
                ? { text: "工坊指定", muted: true, sr: true }
                : s.from
                  ? { text: s.from.text, muted: !s.from.mine, sr: true }
                  : undefined;
            return (
              <Row
                key={s.id}
                rowId={s.id}
                icon={cap.icon}
                title={`${s.name} · ${cap.label}${s.running ? " · 进行中" : ""}`}
                tag={tag}
                value={cur?.option.name ?? unconfOpt?.name ?? "未选择"}
                bad={bad}
                meta={
                  s.unavailableReason ? (
                    <span className="band-mc-warn">{s.unavailableReason}</span>
                  ) : cur && !cur.option.unavailable ? (
                    <>
                      <span>
                        {cur.source.name} · {cur.source.payer}
                      </span>
                      {/* 外部服务商的版本由服务商管理：不写版本 */}
                      {cur.option.version && (
                        <VersionText version={s.version} current={cur.option.version} />
                      )}
                    </>
                  ) : (
                    <span className="band-mc-warn">
                      {cur?.option.unavailable?.reason ??
                        (unconf
                          ? `未配置：项目还没有${unconf.name}的网络凭据`
                          : !s.value
                            ? "未选择模型"
                            : s.locked
                              ? "当前模型已下线，请联系工坊管理员"
                              : readOnly
                                ? "当前模型已下线，请联系项目管理员"
                                : "当前模型已下线，请编辑")}
                    </span>
                  )
                }
                onOpen={readOnly || mediaDisabled || s.locked ? undefined : () => onPage(s.id)}
              />
            );
          })}
        </div>
      )}
      {(foot || catalogNote || (onReset && anyEdited && !readOnly && !mediaDisabled)) && (
        <div className="band-mc-foot">
          <span>
            {foot}
            {foot && catalogNote ? " " : null}
            {catalogNote}
          </span>
          {onReset && anyEdited && !readOnly && !mediaDisabled && (
            <button type="button" className="btn sm ghost" onClick={onReset}>
              恢复为项目默认
            </button>
          )}
        </div>
      )}
    </div>
  );
}
