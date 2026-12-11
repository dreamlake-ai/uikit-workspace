import { useState, type ReactNode } from "react";

/** Show host-supplied usage, with an optional breakdown inside the same panel. */
export function ChatUsage({
  summary,
  children,
}: {
  summary: ReactNode;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div
      data-chat-usage=""
      className="min-w-0 px-4 pt-1 text-end font-mono text-[10px] tabular-nums text-uikit-muted"
    >
      {children ? (
        <>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="rounded-sm text-end hover:text-uikit-ink focus-visible:outline-2 focus-visible:outline-current"
          >
            {summary}
          </button>
          {open && (
            <div className="mt-1 max-h-48 overflow-auto text-start font-uikit-ui">
              {children}
            </div>
          )}
        </>
      ) : (
        <span>{summary}</span>
      )}
    </div>
  );
}
