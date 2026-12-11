import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/utils";

export function ChatTranscript({
  label = "Conversation",
  children,
  className,
  ...props
}: ComponentProps<"div"> & { label?: string }) {
  return (
    <div
      role="log"
      aria-live="off"
      aria-label={label}
      className={cn(
        "min-w-0 text-uikit-ink [overflow-wrap:anywhere]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface ChatMessageProps extends Omit<
  ComponentProps<"article">,
  "role"
> {
  role: "user" | "assistant" | "system" | "tool";
  label?: string;
}
export function ChatMessage({
  role,
  label,
  children,
  className,
  ...props
}: ChatMessageProps) {
  return (
    <article
      aria-label={label ?? role}
      data-chat-role={role}
      className={cn("min-w-0 [overflow-wrap:anywhere]", className)}
      {...props}
    >
      {label && (
        <div className="mb-1 text-uikit-12 font-medium text-uikit-muted">
          {label}
        </div>
      )}
      {children}
    </article>
  );
}

export function ChatComposer({
  children,
  readOnly = false,
  placeholder = "Saved conversation · read only",
  className,
}: {
  children?: ReactNode;
  readOnly?: boolean;
  placeholder?: string;
  className?: string;
}) {
  return (
    <fieldset
      disabled={readOnly || !children}
      aria-label={
        readOnly || !children ? "Read-only composer" : "Message composer"
      }
      className={cn("m-0 min-w-0 border-0 p-0", className)}
    >
      {children ? (
        readOnly ? (
          <div inert>{children}</div>
        ) : (
          children
        )
      ) : (
        <textarea
          aria-label={placeholder}
          placeholder={placeholder}
          value=""
          readOnly
          disabled
          rows={1}
          className="block min-h-10 w-full resize-none rounded-md border border-uikit-faint bg-uikit-bg px-3 py-2 font-uikit-ui text-uikit-13 text-uikit-muted"
        />
      )}
    </fieldset>
  );
}
