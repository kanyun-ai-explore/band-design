/** 一键复制：成功后按钮字变成「已复制」1.5 秒；剪贴板不可用（非安全上下文）时字不变。 */
import { useState } from "react";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn sm ds-copy"
      onClick={() => {
        navigator.clipboard
          .writeText(text)
          .then(() => {
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          })
          .catch(() => setDone(false));
      }}
    >
      {done ? "已复制" : label}
    </button>
  );
}

/** md 渲染出来的代码块带复制按钮（`button.copy`）：在外层委托一次，复制旁边 pre 的文字。 */
export function onMdCopy(e: React.MouseEvent<HTMLElement>) {
  const btn = (e.target as Element).closest<HTMLButtonElement>("button.copy");
  const code = btn?.parentElement?.querySelector("pre")?.textContent;
  if (!btn || code == null) return;
  navigator.clipboard
    .writeText(code)
    .then(() => {
      btn.classList.add("copied");
      setTimeout(() => btn.classList.remove("copied"), 1500);
    })
    .catch(() => undefined);
}
