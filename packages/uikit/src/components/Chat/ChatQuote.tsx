import { ChatHoverSurface } from "./ChatHoverSurface";
import { FileText, X } from "lucide-react";
import type { ComponentProps, MouseEvent } from "react";
import { chatItemStyle } from "./chatItemStyles";
import { cn } from "../../lib/utils";

export interface ChatQuoteProps extends Omit<ComponentProps<"span">, "title"> {
  title: string;
  /** One-based, inclusive lines within the source revision kept by the host. */
  lines?: readonly [number, number] | null;
  onOpen?: () => void;
  onRemove?: () => void;
  readOnly?: boolean;
}

function lineLabel(lines: ChatQuoteProps["lines"]) {
  if (!lines) return;
  const [first, last] = lines;
  if (
    !Number.isSafeInteger(first) ||
    !Number.isSafeInteger(last) ||
    first < 1 ||
    last < first
  )
    return;
  return first === last ? `L${first}` : `L${first}–${last}`;
}

function preserveDraftFocus(event: MouseEvent<HTMLButtonElement>) {
  event.preventDefault();
}

/** A composer reference to selected source lines. The host owns navigation and the draft. */
export function ChatQuote({
  title,
  lines,
  onOpen,
  onRemove,
  readOnly = false,
  className,
  ...props
}: ChatQuoteProps) {
  const range = lineLabel(lines);
  const content = (
    <>
      <FileText size={12} aria-hidden="true" className="shrink-0" />
      <span className="truncate">{title}</span>
      {range && (
        <span className="shrink-0 font-uikit-mono text-uikit-muted">
          {range}
        </span>
      )}
    </>
  );
  const row = "inline-flex min-w-0 items-center gap-1.5 px-2 py-1";
  return (
    <ChatHoverSurface>
      <span
        data-chat-quote=""
        data-agent-quote=""
        className={cn(
          "inline-flex max-w-full items-center rounded-md bg-uikit-ink-5 align-middle text-uikit-11 text-uikit-ink",
          className,
        )}
        {...props}
      >
        {onOpen && !readOnly ? (
          <button
            type="button"
            title="Back to these lines"
            aria-label={`Back to these lines in ${title}${range ? ", " + range : ""}`}
            className={cn(row, chatItemStyle, "pointer-coarse:min-h-9")}
            onMouseDown={preserveDraftFocus}
            onClick={onOpen}
          >
            {content}
          </button>
        ) : (
          <span className={row}>{content}</span>
        )}
        {onRemove && !readOnly && (
          <button
            type="button"
            aria-label="Remove quote"
            title="Remove quote"
            onMouseDown={preserveDraftFocus}
            onClick={onRemove}
            className={cn(
              "inline-grid size-6 shrink-0 place-items-center rounded-md text-uikit-muted hover:text-uikit-ink pointer-coarse:size-9",
              chatItemStyle,
            )}
          >
            <X size={11} aria-hidden="true" />
          </button>
        )}
      </span>
    </ChatHoverSurface>
  );
}
