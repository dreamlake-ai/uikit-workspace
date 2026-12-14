import { ChatHoverSurface } from "./ChatHoverSurface";
import { cn } from "../../lib/utils";
import { chatItemStyle } from "./chatItemStyles";
import { useId, useState, type ReactNode } from "react";

/** Show host-supplied usage, with an optional breakdown inside the same panel. */
export function ChatUsage({
  summary,
  children,
}: {
  summary: ReactNode;
  children?: ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <ChatHoverSurface>
      <div
        data-chat-usage=""
        className="min-w-0 px-4 pt-1 text-end font-mono text-[10px] tabular-nums text-uikit-muted"
      >
        {children ? (
          <>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={open ? id : undefined}
              onClick={() => setOpen(!open)}
              className={cn(
                chatItemStyle,
                "inline-flex min-h-6 items-center gap-1 px-1 hover:text-uikit-ink aria-expanded:text-uikit-ink pointer-coarse:min-h-9",
              )}
            >
              {summary}
            </button>
            {open && (
              <div
                id={id}
                className="mt-1 max-h-48 overflow-auto text-start font-uikit-ui"
              >
                {children}
              </div>
            )}
          </>
        ) : (
          <span>{summary}</span>
        )}
      </div>
    </ChatHoverSurface>
  );
}
