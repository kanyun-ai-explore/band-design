import "./prompt-suggestions.css";

export interface PromptSuggestionItem {
  id: string;
  /** 显示标题或简短建议文案。 */
  label: string;
  /** 可选补充说明（仅 `list` 布局展示）。 */
  description?: string;
  /** 点击后传给发送框的实际提示词；省略时默认取 `label`。 */
  prompt?: string;
  disabled?: boolean;
}

export interface PromptSuggestionsProps {
  items: readonly PromptSuggestionItem[];
  /** `chips` 单行胶囊流（追问场景）；`list` 自适应卡片列（空会话起步场景）。 */
  layout?: "chips" | "list";
  /** 可选引导标题（如「试试这样问」）。 */
  title?: string;
  onSelect: (item: PromptSuggestionItem, prompt: string) => void;
  className?: string;
}

/**
 * PromptSuggestions：推荐指令与后续追问建议。
 * 用于空会话引导或回合结束后的快捷追问；无边框浅底按钮，点选后由宿主填入发送框或直接发送。
 */
export function PromptSuggestions({
  items,
  layout = "chips",
  title,
  onSelect,
  className,
}: PromptSuggestionsProps) {
  if (items.length === 0) return null;

  return (
    <div
      className={`band-psug${className ? ` ${className}` : ""}`}
      data-layout={layout}
    >
      {title && <span className="band-psug-label">{title}</span>}
      <ul className="band-psug-list">
        {items.map((item) => (
          <li key={item.id} className="band-psug-item">
            <button
              type="button"
              className="band-psug-btn"
              disabled={item.disabled}
              onClick={() => onSelect(item, item.prompt ?? item.label)}
            >
              <span className="band-psug-title">{item.label}</span>
              {layout === "list" && item.description && (
                <span className="band-psug-desc">{item.description}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
